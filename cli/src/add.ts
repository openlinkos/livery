import { cpSync, existsSync, writeFileSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";
import { readJson } from "./files.ts";
import { styleNamed } from "./styles.ts";

export interface ProjectRecord {
  style: string;
  version: string;
  spec: number;
  /** The folder of the style in the project. */
  path: string;
  /** The folders in which the project keeps its interface. */
  source: string[];
  /** Texts that only the old style has: import paths, class prefixes, names of values. */
  replaces: string[];
}

export const recordFile = "livery.json";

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
  const left = new Set(["node_modules", "example", "package.json", "AUDIT.md", "audit"]);
  cpSync(folder, target, {
    recursive: true,
    filter: (from) => !(left.has(basename(from)) && resolve(from, "..") === resolve(folder)),
  });

  const old = existsSync(join(root, recordFile))
    ? readJson<ProjectRecord>(join(root, recordFile))
    : undefined;
  const record: ProjectRecord = {
    style: manifest.id,
    version: manifest.version,
    spec: manifest.spec,
    path,
    source: old?.source ?? [path.includes("/") ? (path.split("/")[0] ?? ".") : "."],
    replaces:
      old && old.style !== manifest.id
        ? [`${basename(old.path)}/`, `${old.style}-`]
        : (old?.replaces ?? []),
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
    `5. livery read use says how to go on in a new project, livery read replace in one that has a style already.`,
  ].join("\n");
}
