import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, posix, resolve } from "node:path";
import { type Files, sha256, unpack } from "./archive.ts";
import { installs, legacyOf, releaseOf, settle, toolHere } from "./bring.ts";
import { checkFiles } from "./check.ts";
import { content, isBuilt } from "./content.ts";
import { anyOf, declared, type Finding, find, type Source, sources } from "./files.ts";
import { newerTool } from "./newer.ts";
import { type Lock, paths, readLock, self, sourceOf, write } from "./project.ts";
import { count, list, UserError } from "./say.ts";
import { filesOf, isCopied, isDev, type Store } from "./store.ts";
import { manifestIn, sectionsOf, styleAt, textIn } from "./styles.ts";

export interface UpdateOptions {
  /** Such as `1.3.0`. Without it: the newest. */
  version?: string | undefined;
  /** The style as it was when it was copied: a folder, an archive, or a commit of this project. */
  base?: string | undefined;
  /** The new version from a folder or an archive in place of the site. */
  with?: string | undefined;
}

export type How =
  /** The project had not touched it: it is as in the new version. */
  | "changed"
  | "added"
  | "removed"
  /** The project has edited it, and the new version has not. */
  | "kept"
  /** Both have, in different places. */
  | "merged"
  /** Both have, in the same place. */
  | "conflict"
  /** The project had deleted it. */
  | "left out"
  /** The new version has it no more, and the project has edited it. */
  | "orphan"
  | "same";

export interface Updated {
  path: string;
  how: How;
  /** In how many places both have changed the same lines. */
  places?: number;
  /** Files that need this one, although the project had deleted it. */
  neededBy?: string[];
}

/** The files of a style from a folder or from an archive. */
function filesAt(root: string, place: string): Files {
  const at = resolve(root, place);
  if (!existsSync(at)) throw new UserError(`${place} does not exist.`);
  const files = statSync(at).isDirectory() ? filesOf(at) : unpack(readFileSync(at));
  if (!files.has("style.json"))
    throw new UserError(`${place} holds no style: it has no style.json.`);
  return files;
}

const git = (root: string, ...words: string[]) =>
  execFileSync("git", words, {
    cwd: root,
    maxBuffer: 2 ** 28,
    stdio: ["ignore", "pipe", "ignore"],
  });

/** The folder of the style as a commit of this project has it. */
function filesIn(root: string, commit: string, path: string): Files | undefined {
  try {
    const say = (what: string) => git(root, "rev-parse", what).toString("utf8").trim();
    // From a folder below, Git would look for that folder in the tree once more.
    const top = join(root, say("--show-cdup"));
    const tree = `${commit}:${say("--show-prefix")}${path}`;
    const tar = git(top, "archive", "--format=tar.gz", tree);
    const files = unpack(tar);
    return files.has("style.json") ? files : undefined;
  } catch {
    return undefined;
  }
}

export interface Ancestor {
  files: Files;
  /** Said in the report, because everything rests on it. */
  from: string;
}

/** The commit that brought this version of the style into the project. */
function broughtBy(root: string, path: string, version: string): string | undefined {
  try {
    const all = git(root, "log", "--format=%H", "--", `${path}/style.json`)
      .toString("utf8")
      .trim()
      .split("\n")
      .filter(Boolean);
    let found: string | undefined;
    // From the newest back, as long as the version is the one that is there now.
    for (const commit of all) {
      const files = filesIn(root, commit, path);
      if (!files || manifestIn(files).version !== version) break;
      found = commit;
    }
    return found;
  } catch {
    return undefined;
  }
}

/** The style as it was copied: from where it came, or from the commit in which it was brought in. */
async function ancestorOf(
  root: string,
  { style, path, version, sha256: hash, files: hashes }: Lock,
  store: Store,
  base: string | undefined,
): Promise<Ancestor> {
  if (base) {
    if (existsSync(resolve(root, base))) return { files: filesAt(root, base), from: base };
    const files = filesIn(root, base, path);
    if (!files)
      throw new UserError(`${base} is no folder, no archive and no commit that has ${path}.`);
    return { files, from: `commit ${base.slice(0, 10)}` };
  }
  const isWhole = (files: Files) =>
    Object.entries(hashes).every(([one, wanted]) => {
      const data = files.get(one);
      return data !== undefined && sha256(data) === wanted;
    });
  let why = "";
  try {
    const files = await store.files(style, version, hash || undefined);
    // Without a lock file nobody knows whether this is the version that was copied, bit for bit.
    if (Object.keys(hashes).length > 0 && isWhole(files))
      return { files, from: `${store.origin} (${style} ${version})` };
  } catch (error) {
    why = (error as Error).message;
  }
  const commit = broughtBy(root, path, version.replace(/-dev$/, ""));
  const files = commit && filesIn(root, commit, path);
  if (commit && files && isWhole(files)) {
    const said = git(root, "log", "-1", "--format=%s", commit).toString("utf8").trim();
    return { files, from: `commit ${commit.slice(0, 10)} of this project ("${said}")` };
  }
  throw new UserError(
    `The style as it was copied, ${style} ${version}, could not be found, and without it nobody can tell what the project has changed. ${why} Name it: ${self} update --base <commit, folder or archive>. Nothing was changed.`,
  );
}

const isText = (data: Buffer) => !data.subarray(0, 8000).includes(0);

/** Brings two changes of one file together, or says in how many places both changed the same lines. */
function merged(ours: Buffer, base: Buffer, theirs: Buffer): Buffer | number {
  if (![ours, base, theirs].every(isText)) return 1;
  const folder = mkdtempSync(join(tmpdir(), "livery-"));
  try {
    const names = ["ours", "base", "theirs"].map((one) => join(folder, one));
    for (const [at, data] of [ours, base, theirs].entries()) writeFileSync(names[at] ?? "", data);
    const { status, stdout, error } = spawnSync("git", ["merge-file", "-p", "-q", ...names], {
      maxBuffer: 2 ** 26,
    });
    if (error) throw new UserError("Files are brought together with Git, and it is not installed.");
    return status === 0 ? stdout : (status ?? 1);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** What has to be done with every file. Nothing is written here. */
export function mergeOf(ours: Files, base: Files, theirs: Files): (Updated & { data?: Buffer })[] {
  const isSame = (one: Buffer | undefined, other: Buffer | undefined) =>
    one !== undefined && other !== undefined && one.equals(other);
  const all = [...new Set([...ours.keys(), ...base.keys(), ...theirs.keys()])].sort();
  return all.filter(isCopied).flatMap((path): (Updated & { data?: Buffer })[] => {
    const [own, old, now] = [ours.get(path), base.get(path), theirs.get(path)];
    if (!own) {
      if (!now) return [];
      return [old ? { path, how: "left out" } : { path, how: "added", data: now }];
    }
    if (!now) {
      // A file that only the project has is none of the style.
      if (!old) return [];
      return [{ path, how: isSame(own, old) ? "removed" : "orphan" }];
    }
    if (isSame(own, now)) return [{ path, how: "same" }];
    if (isSame(own, old)) return [{ path, how: "changed", data: now }];
    if (isSame(old, now)) return [{ path, how: "kept" }];
    // The description of the style belongs to its version. Every command reads it.
    if (path === "style.json") return [{ path, how: "changed", data: now }];
    const both = old ? merged(own, old, now) : 1;
    return [
      typeof both === "number"
        ? { path, how: "conflict", data: now, places: both }
        : { path, how: "merged", data: both },
    ];
  });
}

/** The files of the style that take something from this one. */
function needing(path: string, files: Files): string[] {
  const wanted = path.replace(/\.\w+$/, "");
  return [...files].flatMap(([one, data]) => {
    if (!/\.(tsx?|css)$/.test(one)) return [];
    const from = [...data.toString("utf8").matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)];
    const isNeeded = from.some(([, to = ""]) => {
      const at = posix.join(posix.dirname(one), to);
      return at === path || at === wanted;
    });
    return isNeeded ? [one] : [];
  });
}

export interface Change {
  version: string;
  kind: "structure" | "look" | "new" | "correction";
  what: string;
}

/**
 * What CHANGES.md says about the versions after one. The line above a list says what its entries are:
 * "Structure", "Look", "New parts" or "Corrected". See cli/README.md.
 */
export function changesSince(markdown: string, version: string): Change[] {
  const wanted = version.replace(/-dev$/, "");
  const found: Change[] = [];
  for (const { title, text } of sectionsOf(markdown)) {
    const own = /^\d+\.\d+\.\d+/.exec(title)?.[0];
    if (!own) continue;
    if (own === wanted) break;
    let kind: Change["kind"] = "new";
    for (const line of text.split("\n")) {
      const entry = /^- (.+)$/.exec(line)?.[1];
      if (!entry) {
        if (/^correct/i.test(line)) kind = "correction";
        else if (/^(structure|to change|changed)/i.test(line)) kind = "structure";
        else if (/^look/i.test(line)) kind = "look";
        else if (/^new/i.test(line)) kind = "new";
        continue;
      }
      const isLook =
        kind === "new" &&
        /\b(looks?|colou?rs?|tones?|pixels|on a phone a|with the count zero)\b/i.test(entry);
      found.push({ version: own, kind: isLook ? "look" : kind, what: entry });
    }
  }
  return found;
}

const classesIn = (files: Source[]) =>
  new Set(
    files
      .filter((one) => one.path.endsWith(".css"))
      .flatMap(({ text }) =>
        [
          ...text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.([a-z][\w-]*)(?=[\s.:,{>+~[)])/gi),
        ].map((one) => one[1] ?? ""),
      ),
  );
const asSources = (files: Files): Source[] =>
  [...files]
    .filter(([path]) => isCopied(path) && /\.(css|tsx?)$/.test(path))
    .map(([path, data]) => ({ path, text: data.toString("utf8") }));

/** Names of classes and values that the old version had and the new one has not, where the project still has them. */
function leftOver(root: string, folders: string[], old: Files, now: Files): Finding[] {
  const [before, after] = [asSources(old), asSources(now)];
  const [values, names] = [declared(after), classesIn(after)];
  const gone = [
    ...[...declared(before)].filter((one) => !values.has(one)),
    ...[...classesIn(before)].filter((one) => !names.has(one) && one.includes("-")),
  ];
  if (gone.length === 0) return [];
  const pattern = new RegExp(`(?<![\\w-])(?:${anyOf(gone).source})(?![\\w-])`);
  return find(sources(root, folders), pattern, (match) => match[0]);
}

/**
 * Lets the newest command do the update in the place of the one of the project, when there is a newer one, and gives
 * back how it ended. It runs beside the project and puts itself into it as every command does that was downloaded, so
 * when the update cannot be made, nothing has changed. A command that runs from elsewhere was chosen by somebody.
 */
export async function byNewest(
  root: string,
  store: Store,
  words: string[],
): Promise<number | undefined> {
  const own = join(root, paths.tool);
  if (!isBuilt || !existsSync(own) || realpathSync(own) !== realpathSync(toolHere()))
    return undefined;
  const release = newerTool(await store.index());
  if (!release) return undefined;
  const folder = mkdtempSync(join(tmpdir(), "livery-"));
  try {
    const file = join(folder, "livery.mjs");
    writeFileSync(file, await store.tool(release));
    return (
      spawnSync(process.execPath, [file, ...words], { cwd: root, stdio: "inherit" }).status ?? 2
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const firstOf = (text: string) => text.replace(/`/g, "").split(/(?<=\.)\s/)[0] ?? text;

/** Takes a newer version of the style over and keeps what the project has changed in its copy. */
export async function update(
  root: string,
  store: Store,
  { version, base, with: given }: UpdateOptions,
): Promise<{ words: string; code: number; data: unknown }> {
  const known = readLock(root);
  const legacy = known ? undefined : legacyOf(root);
  if (!known && !legacy)
    throw new UserError(
      `There is no style in this project to update. Bring one in: livery use <style>.`,
    );
  const path = known?.path ?? legacy?.path ?? "";
  if (!existsSync(join(root, path, "style.json")))
    throw new UserError(`${path} has no style.json, so nobody can tell which style it is.`);
  const { manifest } = styleAt(join(root, path));
  const lock: Lock = known ?? {
    livery: content.version,
    origin: store.origin,
    style: manifest.id,
    version: manifest.version,
    spec: manifest.spec,
    sha256: "",
    path,
    source: sourceOf(root),
    replaces: [],
    files: {},
  };

  const ours = filesOf(join(root, path));
  const waiting = [...ours.keys()].filter((one) => one.endsWith(".new"));
  if (waiting.length > 0)
    throw new UserError(
      `The last update is not finished. Bring what these files have into the ones beside them, and remove them: ${list(waiting.map((one) => `${path}/${one}`))}.`,
    );
  const isGit = spawnSync("git", ["rev-parse", "--git-dir"], { cwd: root }).status === 0;
  if (
    isGit &&
    git(root, "status", "--porcelain", "--", path, paths.lock).toString("utf8").trim() !== ""
  )
    throw new UserError(
      `There are changes in ${path} that are not committed. Commit first, so that you can see what the update does, and take it back.`,
    );

  const own = join(root, paths.tool);
  const isReplaced = !existsSync(own) || !readFileSync(own).equals(readFileSync(toolHere()));
  const replaced =
    "The livery command of this project and its three skills were replaced. Read the skill that you work with again.";
  let theirs: Files;
  let release: { version: string; sha256: string; spec: number };
  if (given) {
    theirs = filesAt(root, given);
    const next = manifestIn(theirs);
    if (next.id !== lock.style)
      throw new UserError(`${given} is ${next.name}, and this project has ${manifest.name}.`);
    release = { version: next.version, sha256: "", spec: next.spec };
  } else {
    const found = await releaseOf(store, `${lock.style}${version ? `@${version}` : ""}`);
    release = found;
    const isNewest = lock.version === found.version && lock.sha256 === found.sha256;
    if (isNewest && !isReplaced)
      return {
        words: `${manifest.name} ${lock.version} is the newest version there is. Nothing was changed.`,
        code: 0,
        data: { command: false, files: [] },
      };
    theirs = await store.files(lock.style, found.version, found.sha256 || undefined);
    if (isNewest) {
      settle(root, { ...lock, livery: content.version }, theirs);
      return {
        words: `${manifest.name} ${lock.version} is the newest version there is, and ${path} was not changed. ${replaced}`,
        code: 0,
        data: { command: true, files: [] },
      };
    }
  }
  const ancestor = await ancestorOf(root, lock, store, base);
  const files = mergeOf(ours, ancestor.files, theirs);

  const now = new Map(
    files.flatMap((one): [string, Buffer][] => {
      const data = one.how === "conflict" ? ours.get(one.path) : (one.data ?? ours.get(one.path));
      return data && one.how !== "removed" ? [[one.path, data]] : [];
    }),
  );
  for (const one of files) {
    if (one.how !== "left out") continue;
    const by = needing(one.path, now);
    if (by.length > 0) one.neededBy = by;
  }
  for (const { path: one, how, data, neededBy } of files) {
    const at = `${path}/${one}`;
    if (how === "removed") rmSync(join(root, at));
    else if (how === "conflict" && data) write(root, `${at}.new`, data);
    else if (neededBy) write(root, `${at}.new`, theirs.get(one) ?? "");
    else if (data) write(root, at, data);
  }
  const copied = [...theirs].filter(([one]) => isCopied(one));
  const next: Lock = {
    ...lock,
    livery: content.version,
    version: release.version,
    spec: release.spec,
    sha256: release.sha256,
    files: Object.fromEntries(copied.map(([one, data]) => [one, sha256(data)])),
  };
  settle(root, next, theirs);

  const after = manifestIn(theirs);
  const conflicts = files.filter((one) => one.how === "conflict");
  const needed = files.filter((one) => one.neededBy);
  const left = leftOver(root, lock.source, ancestor.files, theirs).filter(
    (one) => !(conflicts.length > 0 && one.path.endsWith(".new")),
  );
  const changes = changesSince(textIn(theirs, "CHANGES.md"), lock.version);
  const checks = checkFiles(root, next);
  const many = (how: How) => files.filter((one) => one.how === how);
  const named = (how: How, words: string) => {
    const all = many(how);
    if (all.length === 0) return [];
    const isLong = how === "changed" || how === "added" || how === "removed";
    const names = all.map((one) => one.path);
    const shown =
      isLong && names.length > 6
        ? `${names.slice(0, 5).join(", ")} and ${names.length - 5} more`
        : names.join(", ");
    return [`  ${String(all.length).padStart(3)} ${words}: ${shown}`];
  };
  const entries = (kind: Change["kind"], title: string, most: number) => {
    const all = changes.filter((one) => one.kind === kind);
    if (all.length === 0) return [];
    return [
      `  ${title}: ${all.length}`,
      ...all.slice(0, most).map((one) => `    ${firstOf(one.what)}`),
      ...(all.length > most ? [`    and ${all.length - most} more`] : []),
    ];
  };
  const install = installs(root, theirs);
  const add = [...install.later, ...install.now];
  const isTyped = existsSync(join(root, "tsconfig.json"));
  const words = [
    `${after.name} ${release.version} is in ${path}, where ${lock.version} was. What the project has changed in its copy is measured against ${ancestor.from}.`,
    ...(isReplaced ? [replaced] : []),
    ...named("changed", "taken over, the project had not touched them"),
    ...named("added", "new"),
    ...named("removed", "gone, the new version has them no more"),
    ...named("kept", "kept as the project has them, the new version has not touched them"),
    ...named("merged", "brought together from both"),
    ...named("conflict", "in conflict, and left as the project has them"),
    ...named("left out", "not there, because the project had deleted them"),
    ...named("orphan", "edited by the project, and gone from the new version. They were kept"),
    ...(conflicts.length > 0
      ? [
          "",
          "In each of these the project and the style have changed the same lines. The new one stands beside it. Bring its changes over, keep what the project needed, and remove the file with .new:",
          ...conflicts.map((one) => `  ${path}/${one.path}  (${count(one.places ?? 1, "place")})`),
        ]
      : []),
    ...(needed.length > 0
      ? [
          "",
          "The project had deleted these, and files of the new version need them. Each is there with .new at its end. Give it its name back, or correct what needs it:",
          ...needed.map((one) => `  ${path}/${one.path}, for ${one.neededBy?.join(", ")}`),
        ]
      : []),
    ...(changes.length > 0
      ? [
          "",
          `What ${path}/CHANGES.md says about it:`,
          ...entries("structure", "To change in the pages", 12),
          ...entries("look", "Looks different. Tell the person", 8),
          ...entries(
            "correction",
            "Corrected. Something that the project worked around may not be needed any more",
            12,
          ),
          ...entries("new", "New parts, for which nothing has to be done", 4),
        ]
      : []),
    ...(left.length > 0
      ? [
          "",
          `${count(left.length, "place")} still ${left.length === 1 ? "has" : "have"} the name of a class or of a value that the new version does not have:`,
          ...left.slice(0, 12).map((one) => `  ${one.path}:${one.line}  ${one.words}`),
          ...(left.length > 12 ? [`  and ${left.length - 12} more`] : []),
        ]
      : []),
    ...(add.length > 0
      ? ["", "Install what it is built on now:", ...add.map((one) => `  ${one}`)]
      : []),
    ...(isDev(release.version)
      ? [
          "",
          `${release.version} was made from a branch and changes. Take a released one when there is one.`,
        ]
      : []),
    ...(legacy
      ? [
          "",
          `This project has ${paths.lock} now. Nothing reads livery.json any more, so remove it.`,
        ]
      : []),
    "",
    ...(checks.length > 0
      ? [
          `${self} check --files finds ${count(checks.length, "place")} in the source: ${[...new Set(checks.map((one) => one.rule))].join(", ")}.`,
        ]
      : []),
    `Next: ${conflicts.length + needed.length > 0 ? "the files with .new, then " : ""}${isTyped ? "the type check and " : ""}the tests of the project, then ${self} check and ${self} look. git diff ${path} shows everything that was changed there.`,
  ].join("\n");
  return {
    words,
    code: conflicts.length + needed.length + left.length > 0 ? 1 : 0,
    data: {
      from: lock.version,
      to: release.version,
      base: ancestor.from,
      command: isReplaced,
      files: files.map(({ data: _, ...one }) => one),
      changes,
      left,
    },
  };
}
