// Puts a project into another style. What names the style is one file and the package, so that is all
// that changes. Everything else here says what somebody has to look at afterwards.
import { existsSync, rmSync } from "node:fs";
import { join, relative, resolve } from "node:path";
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
import { accentIn, brandSheet, coloursOf, type Pair, tooClose, valuesSetIn } from "./brand.ts";
import { type Change, read, sizeOf, write, writeChange } from "./changes.ts";
import { colourFrom } from "./colour.ts";
import type { Given, Run } from "./commands.ts";
import { install, kept, managerOf, view } from "./packages.ts";
import { ownFolder, writeTrouble } from "./pictures.ts";
import {
  filesNamingAStyle,
  filesOf,
  installed,
  openProject,
  type Project,
  shortName,
  styleFrom,
  versionOf,
  wanted,
  withStyle,
  wornStyle,
} from "./project.ts";
import { percent } from "./report.ts";
import { columns, count, exitCode, Stop } from "./result.ts";
import { type Specification, specificationFor } from "./specification.ts";
import {
  type Ask,
  manifestOf,
  modes,
  openAsks,
  propertyOf,
  type StyleManifest,
  writeAsks,
} from "./style-manifest.ts";

/** The version of the new style that belongs to the one of the old. */
async function rangeFor(project: Project, from: string, to: string): Promise<string> {
  const { range = "" } = wanted(project, from) ?? {};
  // Both from this repository, or both from the same workspace: one version for all.
  const scope = (name: string) => name.split("/")[0];
  if (/^(file|link|portal|https?|git)/.test(range)) {
    const other = range.replaceAll(`style-${shortName(from)}`, `style-${shortName(to)}`);
    if (other !== range && existsSync(resolve(project.root, other.replace(/^\w+:/, ""))))
      return other;
    throw new Stop(`package.json has ${from} from ${range}, and I cannot tell where ${to} is.
Install it, change the file that names the style, and call livery check`);
  }
  if (scope(from) === scope(to)) return range;
  return `^${await view(project, managerOf(project.root), to, "version")}`;
}

/** package.json with one package in the place of another. */
function withPackage(text: string, from: string, to: string, range: string): string {
  const line = new RegExp(`"${from.replaceAll("/", "\\/")}"(\\s*:\\s*)"[^"]*"`);
  return text.replace(line, (_, colon: string) => `"${to}"${colon}"${range}"`);
}

/** What the accent of the project does on the new style. */
interface Brand {
  readonly file: string;
  /** The accent, when `livery init` has made the sheet from it, and it would be another one now. */
  readonly accent?: string;
  /** Roles that the style lets a project change, and that the sheet leaves as they are. */
  readonly unset: readonly string[];
  readonly tooClose: readonly Pair[];
}

function brandOn(root: string, manifest: StyleManifest, spec: Specification): readonly Brand[] {
  return filesOf(root, /\.css$/).flatMap((file) => {
    const css = read(root, file);
    if (!/livery\.brand/.test(css)) return [];
    const set = valuesSetIn(css);
    const roles = Object.keys(spec.tokens).filter((role) => propertyOf(role) in set.dark);
    if (roles.length === 0) return [];
    const pairs = modes.flatMap((mode) => {
      const values = { ...coloursOf(manifest, spec, mode) };
      for (const role of roles) {
        const colour = colourFrom(set[mode][propertyOf(role)] ?? "");
        if (colour) values[role] = colour;
      }
      return tooClose(values, roles, spec, mode);
    });
    const accent = accentIn(css);
    const isOther = accent && manifest.brand && brandSheet(accent, manifest, spec) !== css;
    const unset = (manifest.brand?.roles ?? []).filter((role) => !roles.includes(role));
    return [{ file, ...(isOther && { accent }), unset, tooClose: pairs }];
  });
}

/** Places that know something of the old style: its own properties, its marks, its package. */
function leftoversOf(root: string, style: string): readonly string[] {
  const name = shortName(style);
  const own = new RegExp(`--${name}-|data-${name}\\b|livery-style-${name}\\b`);
  return filesOf(root, /\.(css|scss|less|html|[cm]?[jt]sx?|json|yaml)$/).flatMap((file) => {
    if (/(^|\/)(package\.json|package-lock\.json|pnpm-lock\.yaml)$/.test(file)) return [];
    const lines = read(root, file).split("\n");
    return lines.flatMap((line, at) => (own.test(line) ? [`${file}:${at + 1}`] : []));
  });
}

/** What the new one asks and the old one did not, and what it asks in other words. */
export function asksSince(before: readonly Ask[] = [], after: readonly Ask[] = []) {
  const old = new Map(before.map((ask) => [ask.id, ask]));
  return {
    fresh: after.filter(({ id }) => !old.has(id)),
    other: after.filter((ask) => old.has(ask.id) && old.get(ask.id)?.what !== ask.what),
  };
}

export const run: Run = async ({ words, options, folder, tell }: Given) => {
  const [given, more] = words;
  if (!given || more) throw new Stop("name one style: livery switch nacre", exitCode.usage);
  const project = openProject(folder);
  const { root } = project;
  const naming = filesNamingAStyle(root);
  const from = wornStyle(project, naming);
  const to = styleFrom(given);
  const [old, now] = [shortName(from), shortName(to)];
  if (from === to) {
    const output = `The project wears ${old} already.\n`;
    return { code: exitCode.ok, output, data: { from, to, files: [] } };
  }
  const dry = options["dry-run"] === true;
  const manager = managerOf(root);

  const changes: Change[] = naming.map(({ file }) => {
    const before = read(root, file);
    return { file, before, after: withStyle(before, from, to), what: `names ${now}` };
  });
  const manifestText = read(root, "package.json");
  // A project that has both can go back and forth without a registry.
  if (wanted(project, from) && !wanted(project, to)) {
    const range = await rangeFor(project, from, to);
    const after = withPackage(manifestText, from, to, range);
    changes.push({ file: "package.json", before: manifestText, after, what: `${to}, ${range}` });
  }
  if (dry) {
    const output = `${changes.map((change) => `${writeChange(change)}\n`).join("")}Nothing was changed.\n`;
    return { code: exitCode.ok, output, data: { from, to, written: false, files: sizes(changes) } };
  }

  const report = options.out
    ? resolve(folder, String(options.out))
    : ownFolder(root, `switch-${old}-${now}`);
  if (!installed(root, to) && !options["no-install"] && /^[\^~\d]/.test(rangeOf(changes, to))) {
    // Before minutes are spent on pictures for a name that is misspelt.
    await view(project, manager, to, "version").catch((error) => {
      throw error instanceof Stop ? new Stop(`${error.message}\n\n${unchanged}`) : error;
    });
  }
  const oldManifest = installed(root, from) ? manifestOf(root, from) : undefined;
  const oldTitle = oldManifest?.title ?? old;
  const oldVersion = versionOf(root, from);
  const checkedBefore = findingsIn(project);
  const pictures = options["no-shot"] !== true;
  const without: Side = { why: "--no-shot" };
  const before = pictures ? await picturesIn(project, join(report, "before"), { tell }) : without;

  const files = kept([...changes.map(({ file }) => join(root, file)), manager.lock]);
  write(root, changes);
  const needsInstall = !installed(root, to) || !wanted(project, to);
  if (needsInstall && !options["no-install"]) {
    try {
      tell(`${manager.name}: ${to}`);
      await install(project, manager, [to]);
      if (!installed(root, to)) throw new Stop(`${manager.name} did not install ${to}`);
    } catch (error) {
      files.restore();
      throw error instanceof Stop ? new Stop(`${error.message}\n\n${unchanged}`) : error;
    }
  }

  const isThere = installed(root, to) !== undefined;
  const manifest = isThere ? manifestOf(root, to) : undefined;
  const newTitle = manifest?.title ?? now;
  const checked = findingsIn(project);
  const fresh = newFindings(checkedBefore, checked);
  const after =
    before.shots && isThere
      ? await picturesIn(project, join(report, "after"), { now: before.shots.now, tell })
      : before.shots
        ? { why: `${to} is not installed yet` }
        : before;
  const trouble = before.shots && after.shots ? newTrouble(before.shots, after.shots) : [];
  const asks = asksSince(oldManifest?.asks, manifest?.asks);
  const said = read(root, naming[0]?.file ?? "package.json");
  const brands = manifest ? brandOn(root, manifest, specificationFor(root)) : [];
  const open = openAsks(asks.fresh, said, brands.length > 0);
  const left = leftoversOf(root, from);
  const close = brands.flatMap(({ tooClose }) => tooClose);

  const brandNotes = brands.flatMap(({ file, accent, unset, tooClose }) => [
    ...tooClose.map(
      ({ mode, role, against, min, is }) =>
        `${file}, ${mode}: ${role} on ${against} has a contrast of ${is.toFixed(1)} and needs ${min}.`,
    ),
    ...(accent
      ? [
          `${file} has the values for ${oldTitle}. \`livery init --accent '${accent}'\` makes them anew for ${newTitle}.`,
        ]
      : unset.length > 0
        ? [`${file} does not set ${unset.join(", ")}, which belong to the accent of ${newTitle}.`]
        : []),
  ]);
  const notes = [
    ...(naming.length > 1
      ? [`${naming.length} files name the style. One should, and the others take it from there.`]
      : []),
    ...brandNotes,
    ...left.map((place) => `${place} still knows something of ${oldTitle}.`),
    ...(isThere ? [] : [`Install ${to} with ${manager.name}: package.json has it.`]),
  ];
  const title = `${oldTitle} to ${newTitle}`;
  const checkSays =
    checked.length === 0
      ? "nothing found"
      : `${count(checked.length, "problem")}, ${fresh.length === 0 ? "none of them new" : `${fresh.length} new`}`;
  const data = {
    from: { style: from, version: oldVersion },
    to: { style: to, version: versionOf(root, to) },
    written: true,
    files: sizes(changes),
    lock: manager.lock && relative(root, manager.lock),
    check: { before: checkedBefore.length, after: checked.length, new: fresh },
    asks: { new: asks.fresh, other: asks.other },
    notes,
    pictures: after.shots ? { folder: report, problems: troubleIn(trouble) } : { why: after.why },
  };
  const compared = await writeReports(
    root,
    report,
    {
      title,
      names: [oldTitle, newTitle],
      facts: [
        [
          "Files",
          writeSizes(changes)
            .map(([file, size]) => `${file} (${size})`)
            .join(", "),
        ],
        ["livery check", checkSays],
        ["Pictures", after.shots ? `${after.shots.shots.length}` : `none: ${after.why}`],
      ],
      sections: [
        [
          `What ${newTitle} asks and ${oldTitle} did not`,
          open.map(({ what, why }) => `${what} ${why}`),
        ],
        ["To look at", notes],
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

  const written = [
    `${title}\n${columns([...writeSizes(changes)])}`,
    open.length > 0 && `${newTitle} asks of a project what ${oldTitle} did not\n${writeAsks(open)}`,
    notes.length > 0 && `To look at\n${notes.map((note) => `  ${note}\n`).join("")}`,
    troubleIn(trouble).length > 0 && `New on the pages\n${writeTrouble(trouble)}`,
    `livery check: ${checkSays}\n${
      after.shots
        ? `${count(compared.length, "picture")} before and after. On average ${percent(average(compared.map(({ differs }) => differs)))} of a picture is different\n`
        : `No pictures: ${after.why}\n`
    }Report: ${relative(folder, join(report, "report.html"))}\n`,
  ];
  const isClean = troubleIn(trouble).length === 0 && close.length === 0 && fresh.length === 0;
  return {
    code: isClean ? exitCode.ok : exitCode.found,
    output: written.filter(Boolean).join("\n"),
    data: { ...data, report: join(report, "report.html") },
  };
};

const unchanged = "Nothing was changed.";

/** What package.json will ask for. */
const rangeOf = (changes: readonly Change[], name: string): string => {
  const text = changes.find(({ file }) => file === "package.json")?.after;
  return (text && wanted({ manifest: JSON.parse(text) }, name)?.range) || "";
};

const average = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const sizes = (changes: readonly Change[]) =>
  changes.map((change) => ({ file: change.file, ...sizeOf(change) }));
