import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { sources } from "./files.ts";
import { type StyleHere, stylesOf } from "./plan.ts";
import { paths, readLock, self } from "./project.ts";
import { count, list, UserError } from "./say.ts";
import { partsUsed } from "./uses.ts";

/** Which interface was recorded, so that nobody takes the record of a new one for that of the old one. */
export interface Which {
  /** Such as "Ledger 1.2.0", or "the interface that the project had". */
  name: string;
  /** The style that was copied into the project at that time, and how many of the opened pages were drawn with it. */
  beside?: { name: string; pages: number; of: number };
  /** The commit at which the source stood, and how many files had changed since. */
  commit?: string;
  changed?: number;
}

/** Of these prefixes of classes, those that something in the page has. It is sent into the page. */
export const drawnWith = (prefixes: string[]) =>
  prefixes.filter((one) => document.querySelector(`[class^="${one}"], [class*=" ${one}"]`));

const git = (root: string, ...words: string[]) => {
  const { status, stdout } = spawnSync("git", words, {
    cwd: root,
    encoding: "utf8",
    timeout: 20_000,
  });
  return status === 0 ? stdout.trim() : undefined;
};

/** The style that the project is changing to, and the one that it comes from when that was a style of Livery too. */
export function change(root: string): { to?: StyleHere; from?: StyleHere } {
  const { current, beside } = stylesOf(root);
  const old = readLock(root)?.old;
  // Without a folder of an old style, the one that is there is the one to which the pages change, or have changed.
  const from = current && current.path === old ? current : undefined;
  const to = beside ?? (from ? undefined : current);
  return { ...(to && { to }), ...(from && { from }) };
}

const nameOf = ({ manifest }: StyleHere) => `${manifest.name} ${manifest.version}`;
export const ownInterface = "the interface that the project had";

export interface Drawn {
  address: string;
  /** Prefixes of the classes that were found on it. */
  drawn: string[];
}

/** Which interface these pages belong to. */
export function whichOf(root: string, pages: Drawn[]): Which {
  const { to, from } = change(root);
  const many = (one: StyleHere | undefined) =>
    one ? pages.filter(({ drawn }) => drawn.includes(one.manifest.prefix)).length : 0;
  const [now, before] = [many(to), many(from)];
  const name =
    from && before > 0
      ? nameOf(from)
      : to && now > 0 && now === pages.length
        ? nameOf(to)
        : ownInterface;
  const commit = git(root, "rev-parse", "--short", "HEAD");
  const { source, folders } = stylesOf(root);
  const own = [...source, ...folders.map((one) => `:(exclude)${one}`)];
  const changed = git(root, "status", "--porcelain", "--", ...own)
    ?.split("\n")
    .filter(Boolean);
  return {
    name,
    ...(to &&
      nameOf(to) !== name && { beside: { name: nameOf(to), pages: now, of: pages.length } }),
    ...(commit && { commit }),
    ...(changed && changed.length > 0 && { changed: changed.length }),
  };
}

/** "the interface that the project had (commit d0a0146; Docket 2.0.0 was copied in and drew none of its pages)" */
export function whichText({ name, beside, commit, changed }: Which): string {
  const more = [
    ...(commit
      ? [`commit ${commit}${changed ? ` and ${count(changed, "changed file")}` : ""}`]
      : []),
    ...(beside
      ? [
          `${beside.name} was copied in and drew ${beside.pages === 0 ? "none" : beside.pages} of the ${count(beside.of, "page")}`,
        ]
      : []),
  ];
  return more.length > 0 ? `${name} (${more.join("; ")})` : name;
}

/** Files of the project that take something from the style to which it changes. */
export function begunIn(root: string): string[] {
  const { to } = change(root);
  if (!to) return [];
  const { source, folders } = stylesOf(root);
  return [...new Set(partsUsed(sources(root, source, folders), to).map((one) => one.path))].sort();
}

/** The commit in which the style was copied into the project. No page had changed there. */
const copiedAt = (root: string) =>
  git(root, "log", "--diff-filter=A", "--format=%h", "-1", "--", paths.lock) ||
  git(root, "log", "--format=%h", "-1", "--", paths.lock);

/** How to get to the old interface when the pages of the project are changing already. */
const wayBack = (root: string): string[] => {
  const commit = copiedAt(root);
  return [
    "Make it of the old interface, beside this folder:",
    `  git worktree add ../before ${commit ?? "<the last commit before a page was changed>"}`,
    "  There: install and start the application as this project does, at another address",
    `  Here: ${self} record --url <that address>`,
  ];
};

/**
 * Refuses a record of pages of which some are the new ones already. It would say what these do now, and nobody could
 * find what they have lost.
 */
export function mustBeOld(root: string, pages: Drawn[], hasRecord: boolean) {
  const { to, from } = change(root);
  if (!to) return;
  const now = pages.filter(({ drawn }) => drawn.includes(to.manifest.prefix));
  if (now.length === 0 || (now.length === pages.length && !hasRecord && !from)) return;
  const some = now.slice(0, 5).map((one) => one.address);
  throw new UserError(
    [
      `No record was made, because the change of style has begun: ${now.length} of ${count(pages.length, "page")} ${now.length === 1 ? "is" : "are"} drawn with ${nameOf(to)} already (${list(some)}${now.length > some.length ? ` and ${now.length - some.length} more` : ""}). A record of these would say what the new interface does, and nobody could find what they have lost.`,
      ...(hasRecord ? ["The record that is there was not touched."] : []),
      "",
      ...wayBack(root),
      "",
      `When the pages as they are now are what you want to compare with later: ${self} record --begun${hasRecord ? " --again" : ""}`,
    ].join("\n"),
  );
}

/** Said before the work begins, when the source is changing already and the application may be the old one still. */
export function begunText(root: string): string | undefined {
  const files = begunIn(root);
  const { to } = change(root);
  const lock = readLock(root);
  if (!to || files.length === 0 || !lock || lock.new) return undefined;
  return `${count(files.length, "file")} of the source ${files.length === 1 ? "takes" : "take"} parts from ${nameOf(to)} already (${list(files.slice(0, 3))}${files.length > 3 ? ` and ${files.length - 3} more` : ""}). The record is only worth something when the application that is opened is still the old one.`;
}

/** Said beside the help for a recipe, while an interface is replaced and nothing has written down what it does. */
export function unrecorded(root: string): string | undefined {
  const lock = readLock(root);
  // Only a project that had an interface before has something that can be lost.
  if (!lock || lock.new || existsSync(join(root, paths.record, "record.json"))) return undefined;
  const isOldThere = lock.old !== undefined && existsSync(join(root, lock.old));
  if (!isOldThere && begunIn(root).length > 0) return undefined;
  return `This project has an interface, and there is no record of what it does. Make it before you change a page, and wait until it says that the record is locked: ${self} record`;
}
