// Moves a project to newer versions of Livery and of its style. What a release has renamed is written
// anew in the code. What nobody but the project can decide is listed with its places.
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { type Applied, apply, type Open, type Step } from "./apply.ts";
import {
  findingsIn,
  newFindings,
  newTrouble,
  picturesIn,
  type Side,
  troubleIn,
  writeReports,
  writeSizes,
} from "./before-after.ts";
import { type Change, read, sizeOf, write, writeChange } from "./changes.ts";
import type { Given, Run } from "./commands.ts";
import { declaredIn, withoutTwins } from "./declared.ts";
import { fetchPackage, install, kept, managerOf, view } from "./packages.ts";
import { ownFolder, writeTrouble } from "./pictures.ts";
import {
  above,
  filesNamingAStyle,
  installed,
  isStyle,
  livery,
  openProject,
  type Project,
  packagesOf,
  readJson,
  shortName,
  versionOf,
  wanted,
} from "./project.ts";
import { columns, count, exitCode, Stop } from "./result.ts";
import { type Ask, manifestOf, openAsks, writeAsks } from "./style-manifest.ts";
import { asksSince } from "./switch.ts";
import { readFromRegistry } from "./tarball.ts";
import { type Names, undeclared } from "./undeclared.ts";
import {
  compareVersions,
  isVersion,
  type Release,
  rangeWith,
  releasesBetween,
} from "./versions.ts";

/** The names of the specification that this project has installed. */
function namesIn(root: string): Names | undefined {
  const ours = installed(root, livery);
  // Not every package manager puts it beside the package that needs it.
  const folder = ours && installed(realpathSync(ours), specification);
  const file = folder && join(folder, "dist/spec.json");
  return file && existsSync(file) ? readJson(file) : undefined;
}

interface Moved {
  readonly name: string;
  readonly from: string;
  readonly to: string;
}

const specification = `${livery}-spec`;
const isOurs = (name: string) => name === livery || name.startsWith(`${livery}-`);

/** Livery and the styles of this project, with the version that they have and the one they get. */
async function movesOf(project: Project, to: string | undefined): Promise<readonly Moved[]> {
  const { root } = project;
  const names = packagesOf(project).filter((name) => isOurs(name) || isStyle(name));
  if (names.length === 0)
    throw new Stop("this project does not have Livery. `livery init` adds it");
  const manager = managerOf(root);
  return Promise.all(
    names.map(async (name) => {
      const from = versionOf(root, name);
      if (!from)
        throw new Stop(`${name} is not installed. Install the packages of the project first`);
      // The packages of Livery have one version together. A style of somebody else has its own.
      const asked = to && isOurs(name) ? to : undefined;
      const version =
        asked && isVersion(asked)
          ? asked
          : await view(project, manager, asked ? `${name}@${asked}` : name, "version");
      if (compareVersions(version, from) < 0 && asked)
        throw new Stop(`${name} is at ${from}, and ${version} is older`, exitCode.usage);
      return { name, from, to: compareVersions(version, from) > 0 ? version : from };
    }),
  );
}

/** package.json, and the catalog of a workspace of pnpm, with the new versions. */
function manifestChanges(project: Project, moves: readonly Moved[]) {
  const { root } = project;
  const changed = new Map<string, Change>();
  const notes: string[] = [];
  const replace = (file: string, name: string, from: string, to: string, quoted: boolean) => {
    const before = changed.get(file)?.before ?? readFileSync(join(root, file), "utf8");
    const text = changed.get(file)?.after ?? before;
    const plain = name.replaceAll("/", "\\/");
    const pattern = quoted
      ? new RegExp(`("${plain}"\\s*:\\s*")${from.replace(/[.^*]/g, "\\$&")}"`)
      : new RegExp(`(["']?${plain}["']?:\\s*["']?)${from.replace(/[.^*]/g, "\\$&")}`);
    const after = text.replace(pattern, (_, start: string) => `${start}${to}${quoted ? '"' : ""}`);
    changed.set(file, { file, before, after, what: "asks for the new versions" });
  };
  for (const { name, to } of moves) {
    const { range = "" } = wanted(project, name) ?? {};
    const next = rangeWith(range, to);
    if (next) {
      replace("package.json", name, range, next, true);
      continue;
    }
    const workspace = range.startsWith("catalog:") && above(root, "pnpm-workspace.yaml");
    const file = workspace && relative(root, join(workspace, "pnpm-workspace.yaml"));
    const plain = name.replaceAll("/", "\\/");
    const known =
      file &&
      new RegExp(`["']?${plain}["']?:\\s*["']?([^\\s"']+)`).exec(
        readFileSync(join(root, file), "utf8"),
      )?.[1];
    const inCatalog = known && rangeWith(known, to);
    if (file && known && inCatalog) replace(file, name, known, inCatalog, false);
    else notes.push(`${name} comes from ${range}, so its version is up to you.`);
  }
  return { changes: [...changed.values()].filter(({ before, after }) => before !== after), notes };
}

interface Said {
  readonly steps: readonly Step[];
  /** The changelogs, one release after the other. */
  readonly text: string;
}

/** What the changelogs say, each release once: its packages have much of it in common. */
function whatIsSaid(logs: readonly { name: string; releases: readonly Release[] }[]): Said {
  const versions = [
    ...new Set(logs.flatMap(({ releases }) => releases.map(({ version }) => version))),
  ].sort(compareVersions);
  const steps: Step[] = [];
  const text: string[] = [];
  for (const version of versions) {
    const parts = logs.flatMap(({ name, releases }) =>
      releases.filter((one) => one.version === version).map((one) => ({ name, text: one.text })),
    );
    const entries = parts.flatMap(({ name, text }) => declaredIn(text, `${name} ${version}`));
    steps.push({ version, entries: withoutTwins(entries) });
    const known = new Set<string>();
    const said = parts.filter(({ text }) => text !== "" && !known.has(text) && known.add(text));
    text.push(
      `# ${version}\n\n${said.map(({ name, text }) => `## ${name}\n\n${text}\n`).join("\n")}`,
    );
  }
  return { steps, text: text.join("\n") };
}

/** With a last step for what is gone without a word. */
function withGone(
  { steps, text }: Said,
  version: string,
  old: Names | undefined,
  now: Names | undefined,
): Said {
  if (!old || !now) return { steps, text };
  const entries = undeclared(
    old,
    now,
    steps.flatMap(({ entries }) => entries),
  );
  return { steps: [...steps, { version, entries }], text };
}

const writeOpen = (open: readonly Open[]) =>
  open
    .map(({ what, how, places }) => {
      const list = places.map(
        ({ file, line, why }) => `    ${file}:${line}${why ? ` ${why}` : ""}\n`,
      );
      return `  ${what ? `${what}: ` : ""}${how}\n${list.join("")}`;
    })
    .join("");
const writeApplied = (applied: readonly Applied[]) =>
  columns(applied.map(({ what, to, places }) => [what, to, count(places, "place")]));

export const run: Run = async ({ words, options, folder, tell }: Given) => {
  if (words[0]) throw new Stop(`"${words[0]}" is too much. The version is --to`, exitCode.usage);
  const project = openProject(folder);
  const { root } = project;
  const since = options.from as string | undefined;
  if (since && !isVersion(since)) throw new Stop(`"${since}" is no version`, exitCode.usage);
  const dry = options["dry-run"] === true;
  const manager = managerOf(root);
  const moves = await movesOf(project, options.to as string | undefined);
  const newer = moves.filter(({ from, to }) => compareVersions(to, from) > 0);
  if (newer.length === 0 && !since) {
    const versions = moves.map(({ name, from }) => [name, from]);
    const output = `Everything has the newest version already.\n${columns(versions)}`;
    return { code: exitCode.ok, output, data: { packages: moves, files: [], open: [] } };
  }

  // Whatever is read of the old versions is read now: installing takes them away.
  const styles = moves.filter(({ name }) => isStyle(name)).map(({ name }) => name);
  const asksOf = () =>
    new Map<string, readonly Ask[]>(
      styles.map((name) => [name, (installed(root, name) && manifestOf(root, name).asks) || []]),
    );
  const asksBefore = asksOf();
  const main = moves.find(({ name }) => name === livery) ?? (moves[0] as Moved);
  // With --from, the older specification is not here any more.
  const namesBefore = since ? undefined : namesIn(root);
  const checkedBefore = findingsIn(project);
  const { changes: versions, notes } = manifestChanges(project, newer);
  const startOf = ({ from }: Moved) => (since && compareVersions(since, from) < 0 ? since : from);

  if (dry) {
    const logs = await Promise.all(
      moves.map(async (move) => {
        const [log = ""] = await readFromRegistry(
          (into) => fetchPackage(project, move.name, move.to, into),
          ["CHANGELOG.md"],
        );
        return { name: move.name, releases: releasesBetween(log, startOf(move), move.to) };
      }),
    );
    const [names] = namesBefore
      ? await readFromRegistry(
          (into) => fetchPackage(project, specification, main.to, into),
          ["dist/spec.json"],
        )
      : [];
    const said = withGone(whatIsSaid(logs), main.to, namesBefore, names && JSON.parse(names));
    const { changes, applied, open } = apply(root, said.steps);
    const all = [...versions, ...changes];
    const output = [
      `${columns(moves.map(({ name, from, to }) => [name, startOf({ name, from, to }), to]))}`,
      ...all.map(writeChange),
      open.length > 0 && `To decide\n${writeOpen(open)}`,
      "Nothing was changed.\n",
    ];
    return {
      code: open.length > 0 ? exitCode.found : exitCode.ok,
      output: output.filter(Boolean).join("\n"),
      data: { packages: moves, written: false, files: sizes(all), applied, open, notes },
    };
  }

  const report = options.out
    ? resolve(folder, String(options.out))
    : ownFolder(root, `upgrade-${startOf(main)}-${main.to}`);
  const without: Side = { why: "--no-shot" };
  const before =
    newer.length === 0
      ? { why: "the packages were there already" }
      : options["no-shot"]
        ? without
        : await picturesIn(project, join(report, "before"), { tell });

  const files = kept([...versions.map(({ file }) => join(root, file)), manager.lock]);
  let outcome: ReturnType<typeof apply>;
  let said: Said;
  try {
    write(root, versions);
    if (versions.length > 0) {
      tell(`${manager.name}: ${newer.map(({ name, to }) => `${name}@${to}`).join(", ")}`);
      await install(
        project,
        manager,
        newer.map(({ name }) => name),
      );
    }
    const logs = moves.map((move) => {
      const at = installed(root, move.name);
      const log = at && join(at, "CHANGELOG.md");
      const text = log && existsSync(log) ? readFileSync(log, "utf8") : "";
      return { name: move.name, releases: releasesBetween(text, startOf(move), move.to) };
    });
    said = withGone(whatIsSaid(logs), main.to, namesBefore, namesIn(root));
    outcome = apply(root, said.steps);
  } catch (error) {
    files.restore();
    if (versions.length > 0) await install(project, manager, []).catch(() => {});
    if (error instanceof Stop) throw new Stop(`${error.message}\n\nNothing was changed.`);
    throw error;
  }
  const { changes, applied, open } = outcome;
  write(root, changes);

  const checked = findingsIn(project);
  const fresh = newFindings(checkedBefore, checked);
  const after = before.shots
    ? await picturesIn(project, join(report, "after"), { now: before.shots.now, tell })
    : before;
  const trouble = before.shots && after.shots ? newTrouble(before.shots, after.shots) : [];
  const asksAfter = asksOf();
  const appearance = filesNamingAStyle(root)[0]?.file;
  const code = appearance ? read(root, appearance) : "";
  const asks = styles.flatMap((name) => {
    const { fresh, other } = asksSince(asksBefore.get(name), asksAfter.get(name));
    return openAsks([...fresh, ...other], code, false).map((ask) => ({ ...ask, style: name }));
  });

  const all = [...versions, ...changes];
  const title = `${startOf(main)} to ${main.to}`;
  const checkSays =
    checked.length === 0
      ? "nothing found"
      : `${count(checked.length, "problem")}, ${fresh.length === 0 ? "none of them new" : `${fresh.length} new`}`;
  const data = {
    packages: moves,
    written: true,
    files: sizes(all),
    applied,
    open,
    asks,
    notes,
    check: { before: checkedBefore.length, after: checked.length, new: fresh },
    pictures: after.shots ? { folder: report, problems: troubleIn(trouble) } : { why: after.why },
  };
  mkdirSync(report, { recursive: true });
  writeFileSync(join(report, "changes.md"), said.text);
  const compared = await writeReports(
    root,
    report,
    {
      title,
      names: [startOf(main), main.to],
      facts: [
        ["Packages", moves.map(({ name, to }) => `${name} ${to}`).join(", ")],
        [
          "Files",
          writeSizes(all)
            .map(([file, size]) => `${file} (${size})`)
            .join(", ") || "none",
        ],
        ["livery check", checkSays],
        ["Pictures", after.shots ? `${after.shots.shots.length}` : `none: ${after.why}`],
      ],
      sections: [
        [
          "To decide",
          open.map(({ what, how, places }) => {
            const where = places.map(({ file, line }) => `\`${file}:${line}\``).join(", ");
            return `${what ? `${what}: ` : ""}${how} ${where}`;
          }),
        ],
        [
          "Renamed",
          applied.map(({ what, to, places }) => `${what} is ${to}, ${count(places, "place")}`),
        ],
        ["What the style asks now", asks.map(({ what, why }) => `${what} ${why}`)],
        [
          "New on the pages",
          troubleIn(trouble).map(({ page, kind, what }) => `${page}, ${kind}: ${what}`),
        ],
      ],
    },
    after.shots !== undefined,
    data,
  );
  if (!after.shots) rmSync(join(report, "before"), { recursive: true, force: true });
  const different = compared.filter(({ differs }) => differs > 0).length;

  const output = [
    columns(moves.map(({ name, from, to }) => [name, startOf({ name, from, to }), to])),
    all.length > 0 && `Changed\n${columns([...writeSizes(all)])}`,
    applied.length > 0 && `Renamed\n${writeApplied(applied)}`,
    open.length > 0 && `To decide\n${writeOpen(open)}`,
    asks.length > 0 &&
      asks
        .map(({ style }) => style)
        .filter((style, at, all) => all.indexOf(style) === at)
        .map(
          (style) =>
            `${shortName(style)} asks of a project now\n${writeAsks(asks.filter((ask) => ask.style === style))}`,
        )
        .join("\n"),
    notes.length > 0 && `To look at\n${notes.map((note) => `  ${note}\n`).join("")}`,
    troubleIn(trouble).length > 0 && `New on the pages\n${writeTrouble(trouble)}`,
    `livery check: ${checkSays}\n${
      after.shots
        ? `${count(compared.length, "picture")} before and after, ${different} of them different\n`
        : `No pictures: ${after.why}\n`
    }What has changed: ${relative(folder, join(report, "changes.md"))}
Report: ${relative(folder, join(report, "report.html"))}
Check the types of the project too: they find what your own components pass on.\n`,
  ];
  const isClean = open.length === 0 && fresh.length === 0 && troubleIn(trouble).length === 0;
  return {
    code: isClean ? exitCode.ok : exitCode.found,
    output: output.filter(Boolean).join("\n"),
    data: { ...data, report: join(report, "report.html"), changes: join(report, "changes.md") },
  };
};

const sizes = (changes: readonly Change[]) =>
  changes.map((change) => ({ file: change.file, ...sizeOf(change) }));
