import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";
import { declared, find, readJson, sources } from "./files.ts";
import { type Manifest, officialStyles, type Style, styleAt, styleNamed } from "./styles.ts";

export interface ProjectRecord {
  style: string;
  version: string;
  spec: number;
  /** The folder of the style in the project. */
  path: string;
  /** The folders in which the project keeps its interface. */
  source: string[];
  /** Texts that only the old style has: import paths, class prefixes, names of values, packages. */
  replaces: string[];
  /** The folder of the old style. It is there until the last page has changed. */
  old?: string;
}

export const recordFile = "livery.json";
/** What stays with the original and is not copied into a project. */
const left = new Set(["node_modules", "example", "package.json", "AUDIT.md", "audit"]);
const isLeft = (folder: string, path: string) =>
  left.has(basename(path)) && resolve(path, "..") === resolve(folder);

const packagesOf = ({ folder }: Style) => {
  const path = join(folder, "package.json");
  if (!existsSync(path)) return [];
  const needed = readJson<Record<string, Record<string, string> | undefined>>(path);
  return Object.keys({ ...needed.dependencies, ...needed.devDependencies });
};

/** What only the old style has, and what both have, so that nothing of it is left or taken for the other. */
function parted(old: ProjectRecord, folder: string, manifest: Manifest, root: string) {
  const place = join(root, old.path);
  const there = existsSync(join(place, "style.json"));
  const prefix = there ? styleAt(place).manifest.prefix : `${old.style}-`;
  const [oldValues, newValues] = [
    declared(sources(root, [old.path])),
    declared(sources(folder, ["."], ["example", "node_modules"])),
  ];
  // The copy in a project does not say which packages it is built on. The original does.
  const original = officialStyles().find((one) => one.manifest.id === old.style);
  const kept = new Set(packagesOf({ folder, manifest }));
  return {
    only: [
      `${basename(old.path)}/`,
      prefix,
      ...[...oldValues].filter((one) => !newValues.has(one)).sort(),
      ...(original ? packagesOf(original) : [])
        .filter((one) => !kept.has(one) && !one.startsWith("@openlinkos/"))
        .map((one) => `"${one}"`),
    ],
    both: [...oldValues].filter((one) => newValues.has(one)).sort(),
  };
}

/** Copies a style into a project, writes down which one it is, and says what comes next. */
export function add(name: string, to: string | undefined, root: string): string {
  const { folder, manifest } = styleNamed(name);
  const path = (to ?? (existsSync(join(root, "src")) ? `src/${manifest.id}` : manifest.id))
    .split(sep)
    .join("/");
  const target = resolve(root, path);
  if (relative(root, target).startsWith("..")) throw new Error(`${path} lies outside the project.`);
  if (existsSync(target))
    throw new Error(`${path} exists. Remove it first, or name another folder with --to.`);
  cpSync(folder, target, { recursive: true, filter: (from) => !isLeft(folder, from) });

  const old = existsSync(join(root, recordFile))
    ? readJson<ProjectRecord>(join(root, recordFile))
    : undefined;
  const change = old && old.style !== manifest.id ? parted(old, folder, manifest, root) : undefined;
  const record: ProjectRecord = {
    style: manifest.id,
    version: manifest.version,
    spec: manifest.spec,
    path,
    source: old?.source ?? [path.includes("/") ? (path.split("/")[0] ?? ".") : "."],
    replaces: change?.only ?? old?.replaces ?? [],
    ...(change ? { old: old?.path } : {}),
  };
  writeFileSync(join(root, recordFile), `${JSON.stringify(record, null, 2)}\n`);

  const needed = readJson<Record<string, Record<string, string> | undefined>>(
    join(folder, "package.json"),
  );
  const named = (kind: string) =>
    Object.entries(needed[kind] ?? {}).filter(([one]) => !one.startsWith("@openlinkos/"));
  const listed = (packages: [string, string][]) =>
    packages.map(([one, version]) => `${one}@${version}`).join(" ");
  const react = named("peerDependencies").map(([one, version]) => `${one} ${version}`);
  const uses = change
    ? find(sources(root, record.source, [path, old?.path ?? path]), /var\((--[\w-]+)/, (match) =>
        change.both.includes(match[1] ?? "") ? (match[1] ?? "") : null,
      )
    : [];
  const again = change
    ? [
        "",
        `It takes the place of ${old?.style}, which is still in ${old?.path}. ${recordFile} lists under "replaces" what only the old style has: ${change.only.length} texts that livery check looks for.`,
        `${change.both.length} names of values are in both styles, and a name can have another job in the new one:`,
        `   ${change.both.join(" ")}`,
        ...(uses.length > 0
          ? [
              "The project uses them in files of its own. No check can tell which style is meant, so look at each place:",
              ...uses.map((one) => `   ${one.path}:${one.line}  ${one.words}`),
            ]
          : []),
      ]
    : [];
  return [
    `${manifest.name} ${manifest.version} is in ${path}, and ${recordFile} says so.`,
    "",
    `1. Install what its components are built on. It needs ${react.join(" and ")}.`,
    `   ${listed(named("dependencies"))}`,
    "   In a TypeScript project also, for development:",
    `   ${listed(named("devDependencies").filter(([one]) => one.startsWith("@types/")))}`,
    `2. Import ${path}/${manifest.css} once, where the application starts.`,
    `3. Read ${path}/RULES.md, and ${path}/RATIONALE.md for the reasons.`,
    `4. Whole pages, from the data to the frame, are in the example application of the style. It stays where it is:`,
    `   ${join(folder, "example")}`,
    ...(existsSync(join(folder, "example/pictures"))
      ? ["   Pictures of its pages are in the folder pictures there."]
      : []),
    `5. livery read use says how to go on in a new project, livery read replace in one that has a style already.`,
    ...again,
  ].join("\n");
}

export interface Changed {
  path: string;
  how: "added" | "removed" | "changed";
}

/** The files of a style that a project has changed in its copy, and what is different in them. */
export function changes(root: string): { said: string; files: Changed[] } {
  const record = readJson<ProjectRecord>(join(root, recordFile));
  const original = officialStyles().find((one) => one.manifest.id === record.style);
  if (!original)
    throw new Error(`${record.style} is not an official style, so there is no original here.`);
  const { folder, manifest } = original;
  if (manifest.version !== record.version)
    throw new Error(
      `The project has ${record.style} ${record.version}, and this command comes with ${manifest.version}. Compare with the command of that version.`,
    );
  const filesOf = (place: string, copied: boolean) =>
    new Set(
      readdirSync(place, { recursive: true, encoding: "utf8" })
        .filter((path) => {
          const top = path.split(sep)[0] ?? "";
          return (copied || !left.has(top)) && statSync(join(place, path)).isFile();
        })
        .map((path) => path.split(sep).join("/")),
    );
  const copy = join(root, record.path);
  const [before, now] = [filesOf(folder, false), filesOf(copy, true)];
  const files = [...new Set([...before, ...now])].sort().flatMap((path): Changed[] => {
    if (!now.has(path)) return [{ path, how: "removed" }];
    if (!before.has(path)) return [{ path, how: "added" }];
    return readFileSync(join(folder, path)).equals(readFileSync(join(copy, path)))
      ? []
      : [{ path, how: "changed" }];
  });
  const lines = files
    .filter((one) => one.how === "changed")
    .map(({ path }) => {
      const { stdout } = spawnSync(
        "git",
        ["diff", "--no-index", "--no-color", "-U1", join(folder, path), join(copy, path)],
        { encoding: "utf8" },
      );
      const from = stdout.indexOf("\n@@");
      return `${record.path}/${path}\n${from < 0 ? "  (git shows the lines when it is installed)" : stdout.slice(from + 1).trimEnd()}`;
    });
  return {
    files,
    said:
      files.length === 0
        ? `${record.path} is as ${manifest.name} ${manifest.version} was copied.`
        : [
            `${files.length} files are different from ${manifest.name} ${manifest.version}:`,
            ...files.map((one) => `  ${one.how.padEnd(8)}${one.path}`),
            "",
            ...lines,
          ].join("\n"),
  };
}
