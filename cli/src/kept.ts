import { existsSync, readdirSync, readFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import { type Affected, affectedBy, type Seen } from "./affected.ts";
import { sha256 } from "./archive.ts";
import { content } from "./content.ts";
import { readJson, sources } from "./files.ts";
import { type Gathered, type GatherWishes, gather } from "./gather.ts";
import { stylesOf } from "./plan.ts";
import type { As } from "./progress.ts";
import { paths, self, write } from "./project.ts";
import { count, list, someOf, UserError } from "./say.ts";
import { Trace } from "./trace.ts";

/**
 * What was gathered of an application is kept, because it takes minutes. When some files have changed since, a
 * comparison opens only the pages again on which something of these files runs, and says which it did not open. A
 * check does the same with what it has found.
 */

/**
 * How many states are opened when nobody says how many. A console with 136 pages has about 650, and opening them takes
 * three of the ten minutes. What is not opened is not compared, and somebody has to go through that by hand.
 */
const enough = 3000;

interface Kept<Found> {
  /** Of everything but the source: the version, the address, the record. */
  base: string;
  /** The source as it was. */
  files: Record<string, string>;
  /** What decides how the source is built, each file as one word: one of them can hold a password. */
  beside: Record<string, string>;
  /** Files whose text is the same in a build as in the source. When it is another one, the build is an old one. */
  alike: string[];
  seen: Seen;
  /** When each kind of page was opened last, and the source at that time as one word. */
  looked: Record<string, { on: string; key: string }>;
  /** Kinds of pages on which a change can be noticed, and that were not opened since. */
  waiting: string[];
  /** What the data did not have, of the records that the interface before names. */
  data?: DataThen;
  gathered: Found;
}

/** What tells the data of one run from that of another. */
export interface DataThen {
  missing: string[];
  isOther: boolean;
}

/**
 * Whether other data was put behind the application between two runs. What a page has shown then is that of the other
 * data. A record that has gone by itself is no sign of it, because new ones take the place of old ones in many lists.
 */
const isOtherThan = (one: DataThen, other: DataThen) =>
  one.isOther !== other.isOther || one.missing.some((it) => !other.missing.includes(it));

/** The source of now, and which of its files ran on which kind of page. */
export interface Ran {
  files: Record<string, string>;
  ran: Seen["ran"];
}

/** Which kinds of pages were opened by this run. */
export interface Run {
  /** Opened by this run. */
  opened: string[];
  /** The files that have changed since the run before, with the kinds of pages on which they have an effect. */
  files: Affected["files"];
  /** Why everything was opened, when some of it was known. */
  all?: string;
  /** Not opened by this run, and the source has changed since they were. */
  over: string[];
  /** Those of them on which a changed file has an effect. Somebody has named other pages. */
  waiting: string[];
  /** When the first of all that was not opened now was opened. */
  since?: string;
}

/** Files beside the source that change every page. */
const isOfAll =
  /^(package(-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|index\.html|[jt]sconfig.*\.json|\.env.*|(vite|next|nuxt|astro|svelte|tailwind|postcss|babel|webpack|rsbuild|rspack|unocss|uno)\.config\.\w+)$/;

const filesOf = (root: string, folders: string[]): Record<string, string> =>
  Object.fromEntries(sources(root, folders, [], /\.json$/).map(({ path, text }) => [path, text]));
const besideOf = (root: string): Record<string, string> =>
  Object.fromEntries(
    readdirSync(root)
      .filter((one) => isOfAll.test(one))
      .map((one) => [one, sha256(readFileSync(join(root, one)))]),
  );

const keyOf = (value: unknown) => sha256(Buffer.from(JSON.stringify(value)));

/** Where the source has another effect than in the run before. */
function affectedSince(
  kept: Kept<unknown>,
  { files, beside }: Pick<Kept<unknown>, "files" | "beside">,
  shapes: string[],
): Affected {
  const affected = affectedBy(kept.files, files, kept.seen);
  const changed = Object.keys({ ...kept.beside, ...beside }).filter(
    (one) => kept.beside[one] !== beside[one],
  );
  if (changed.length === 0) return affected;
  return {
    shapes,
    files: affected.files,
    all: `${list(changed)} ${changed.length > 1 ? "have" : "has"} changed`,
  };
}

/** The kinds of pages of an application. */
export const kindsOf = (gathered: Gathered) =>
  [...new Set(gathered.places.filter((one) => one.kind === "page").map((one) => one.shape))].sort();

/** What was seen of the pages that stay, and of those that were opened again. */
function together(old: Seen, now: Seen, again: Set<string>): Seen {
  const merged = (kind: "ran" | "classes") => {
    const all = Object.fromEntries(Object.entries(old[kind]).filter(([one]) => !again.has(one)));
    // A page that stays was opened again when somebody asked whether it shows what another one has lost.
    for (const [shape, some] of Object.entries(now[kind]))
      all[shape] = [...new Set([...(all[shape] ?? []), ...some])].sort();
    return all;
  };
  const blind = now.blind ?? old.blind;
  return {
    loaded: [...new Set([...old.loaded, ...now.loaded])].sort(),
    ran: merged("ran"),
    classes: merged("classes"),
    unsure: [...new Set([...old.unsure.filter((one) => !again.has(one)), ...now.unsure])].sort(),
    ...(blind && { blind }),
  };
}

export interface KeepWishes {
  url?: string | undefined;
  /** Opens everything, also what is known. */
  again?: boolean | undefined;
  most?: number | undefined;
  /** Kinds of pages, or addresses of pages, that are opened again. The others are not, whatever has changed. */
  only?: string[] | undefined;
}

/** Said before the first page is opened, because it decides how long all of it takes. */
const beginning = (again: string[] | undefined, kinds: string[], all: string | undefined) => {
  const some = kinds.filter((one) => again?.includes(one));
  return again
    ? `${some.length} of ${count(kinds.length, "kind of page is", "kinds of pages are")} opened again${some.length > 0 ? `: ${list(some.slice(0, 8))}${some.length > 8 ? ` and ${some.length - 8} more` : ""}` : ""}.`
    : `Every page is opened again${all ? `, because ${all}` : ""}.`;
};

/**
 * The line at which something stands now that stood at this one before. What comes before a change and after it stays
 * as it was, and within it the nearest line with the same words is taken.
 */
export function lineNow(before: string, now: string, line: number): number {
  const [old, own] = [before.split("\n"), now.split("\n")];
  const least = Math.min(old.length, own.length);
  let first = 0;
  while (first < least && old[first] === own[first]) first++;
  if (line <= first) return line;
  let last = 0;
  while (last < least - first && old.at(-1 - last) === own.at(-1 - last)) last++;
  if (line > old.length - last) return line + own.length - old.length;
  const far = (one: number) => Math.abs(one - line);
  const [near] = own
    .flatMap((one, at) => (one === old[line - 1] ? [at + 1] : []))
    .sort((one, other) => far(one) - far(other));
  return near ?? Math.min(line, own.length);
}

/** Which commands keep what they have seen, and what a run of each is called. */
const runs = { record: "record", compare: "comparison", check: "check" };
type Command = keyof typeof runs;

/** What a command gathers on the pages, as far as it has to be known here. */
interface Ways<Found> {
  command: Command;
  /** The name under which it is kept. */
  as: string;
  /** The folders with the source. */
  source: string[];
  /** Everything but the source on which it depends. */
  base: unknown;
  /** Whether it is followed which file runs where. Without that it is of use only while no file has changed. */
  isFollowed: boolean;
  /** The kinds of pages that were opened, and that of each address. */
  kindsOf: (found: Found) => string[];
  shapesOf: (found: Found) => Record<string, string>;
  /** Addresses of pages that could not be looked at. A page can have been too slow, so it is tried once more. */
  lateOf: (found: Found) => string[];
  /** Why everything has to be opened, whatever the source says. */
  whyAll?: (found: Found) => string | undefined;
  /** The same with the lines of now, when files have changed. */
  moved?: (found: Found, lineOf: (path: string, line: number) => number) => Found;
  /** Opens the pages. `isOfNow` ends the work when the application was built before the source has changed. */
  open: (how: {
    /** What the run before has found, also when nothing of it is of use any more. */
    last?: Found;
    earlier?: { gathered: Found; shapes: string[]; ran: Seen["ran"] };
    trace?: Trace;
    isOfNow: () => void;
  }) => Promise<Found>;
}

/** Opens as many pages as have to be opened after what has changed, and keeps what was found for the next run. */
export async function openedHere<Found>(
  root: string,
  { again, only = [], data }: Pick<KeepWishes, "again" | "only"> & { data?: DataThen | undefined },
  ways: Ways<Found>,
): Promise<{ gathered: Found; run: Run; source: Ran }> {
  const { command, kindsOf } = ways;
  const files = filesOf(root, ways.source);
  const beside = besideOf(root);
  const base = keyOf(ways.base);
  const key = keyOf([files, beside]);
  const path = `${paths.cache}/${ways.as}.json`;
  const last = existsSync(join(root, path)) ? readJson<Kept<Found>>(join(root, path)) : undefined;
  // Without a source nobody can tell whether something has changed.
  const hasSource = Object.keys(files).length > 0;
  const kept = !again && hasSource && last?.base === base ? last : undefined;
  if (only.length > 0 && !kept)
    throw new UserError(
      `Only named pages can be compared again when all of them were compared once with this record, at the same address and with the same ${paths.project}. First: ${self} ${command}`,
    );
  /** The pages with their state: which were opened now, and which the source has left behind. */
  const runOf = (
    { gathered, looked, waiting }: Pick<Kept<Found>, "gathered" | "looked" | "waiting">,
    now: string[],
    changed: Pick<Run, "files" | "all">,
  ): Run => {
    const kinds = kindsOf(gathered);
    const stay = kinds.filter((one) => !now.includes(one));
    const [since] = stay.flatMap((one) => looked[one]?.on ?? []).sort();
    return {
      ...changed,
      opened: kinds.filter((one) => now.includes(one)),
      over: stay.filter((one) => looked[one]?.key !== key),
      waiting: waiting.filter((one) => kinds.includes(one)),
      ...(since && { since }),
    };
  };
  const keep = (one: Kept<Found>) => {
    // Whoever is stopped while writing leaves the earlier one as it is.
    write(root, `${path}.part`, JSON.stringify(one));
    renameSync(join(root, `${path}.part`), join(root, path));
  };

  let affected: Affected | undefined;
  let earlier: { gathered: Found; shapes: string[] } | undefined;
  let waiting: string[] = [];
  if (kept && ways.isFollowed) {
    const shapes = ways.shapesOf(kept.gathered);
    const everywhere = [...new Set(Object.values(shapes))];
    affected = affectedSince(kept, { files, beside }, everywhere);
    const why = ways.whyAll?.(kept.gathered);
    if (why) affected = { ...affected, shapes: everywhere, all: why };
    if (data && kept.data && isOtherThan(kept.data, data)) {
      if (only.length > 0)
        throw new UserError(
          `Other data is behind the application than the last time, so all pages have to be compared before single ones are. First: ${self} ${command}`,
        );
      affected = {
        ...affected,
        shapes: everywhere,
        all: "other data is behind the application than the last time",
      };
    }
    const gathered =
      affected.files.length > 0 && ways.moved
        ? ways.moved(kept.gathered, (path, line) => {
            const [before, now] = [kept.files[path], files[path]];
            return before === undefined || now === undefined || before === now
              ? line
              : lineNow(before, now, line);
          })
        : kept.gathered;
    const late = ways
      .lateOf(gathered)
      .map((one) => shapes[one] ?? shapes[one.split("?")[0] ?? "/"] ?? one);
    const wanted = [...new Set([...affected.shapes, ...kept.waiting])];
    const named = only.map((one) => {
      const shape = Object.values(shapes).includes(one)
        ? one
        : shapes[one.replace(/\/$/, "") || "/"];
      if (!shape)
        throw new UserError(
          `${one} is none of the pages that were compared. They are: ${kindsOf(gathered).join(", ")}`,
        );
      return shape;
    });
    const now = named.length > 0 ? named : [...new Set([...wanted, ...late])];
    waiting = wanted.filter((one) => !now.includes(one)).sort();
    const isAll = why !== undefined || kindsOf(gathered).every((one) => now.includes(one));
    if (now.length === 0 && why === undefined) {
      const same: Kept<Found> = { ...kept, files, beside, waiting, gathered };
      if (affected.files.length > 0) keep(same);
      return {
        gathered,
        run: runOf(same, [], { files: affected.files }),
        source: { files, ran: kept.seen.ran },
      };
    }
    if (!isAll) earlier = { gathered, shapes: now };
  } else if (kept && keyOf([kept.files, kept.beside]) === key)
    return {
      gathered: kept.gathered,
      run: runOf(kept, [], { files: [] }),
      source: { files, ran: kept.seen.ran },
    };

  const trace = ways.isFollowed ? new Trace(Object.keys(files)) : undefined;
  /** Nobody wants to wait for a result about pages that are those of before the last change. */
  let compared = 0;
  const isOfNow = () => {
    // It is asked after every page, and only a script that was not known yet can say something else.
    if (!trace || trace.built.size === compared) return;
    compared = trace.built.size;
    const old = (last?.alike ?? []).filter(
      (one) => trace.built.has(one) && trace.built.get(one) !== files[one],
    );
    if (old.length > 0)
      throw new UserError(
        `The application was built from another state of the source: ${list(old.slice(0, 5))} ${old.length > 1 ? "are" : "is"} not in it as ${old.length > 1 ? "they stand" : "it stands"} there now${old.length > 5 ? `, and ${old.length - 5} more` : ""}. Build it again, then: ${self} ${command}`,
      );
  };
  if (kept) console.error(beginning(earlier?.shapes, kindsOf(kept.gathered), affected?.all));
  const gathered = await ways.open({
    ...(last && { last: last.gathered }),
    ...(earlier && kept && { earlier: { ...earlier, ran: kept.seen.ran } }),
    ...(trace && { trace }),
    isOfNow,
  });
  const shapes = ways.shapesOf(gathered);
  const seen = trace?.seen(
    (address) => shapes[address] ?? shapes[address.split("?")[0] ?? "/"] ?? address,
  ) ?? { loaded: [], ran: {}, classes: {}, unsure: [] };
  const kinds = kindsOf(gathered);
  const redone = new Set(earlier?.shapes ?? kinds);
  // A page can have come that was not there before.
  const fresh = kinds.filter((one) => redone.has(one) || !kept?.looked[one] || !earlier);
  const on = new Date().toISOString();
  const alike = [...(trace?.built ?? [])].flatMap(([one, text]) =>
    text === files[one] ? [one] : [],
  );
  const now: Kept<Found> = {
    base,
    files,
    beside,
    alike: [...new Set([...(earlier && kept ? kept.alike : []), ...alike])],
    seen: earlier && kept ? together(kept.seen, seen, redone) : seen,
    looked: {
      ...(earlier && kept?.looked),
      ...Object.fromEntries(fresh.map((one) => [one, { on, key }])),
    },
    waiting,
    ...(data && { data }),
    gathered,
  };
  keep(now);
  return {
    gathered,
    run: runOf(now, fresh, {
      files: affected?.files ?? [],
      ...(affected?.all && { all: affected.all }),
    }),
    source: { files, ran: now.seen.ran },
  };
}

/** What a command gathers for the record and beside it. */
export async function gatheredHere(
  root: string,
  { url, again, most = enough, only }: KeepWishes,
  as: As,
  {
    opened,
    work,
    data,
    without = [],
    answers,
    ...more
  }: Pick<
    GatherWishes,
    "first" | "sent" | "shown" | "forms" | "prefixes" | "opened" | "work" | "answers"
  > & {
    data?: DataThen | undefined;
    /** Pages in `first` that are not opened, because the data has their record no more. */
    without?: string[];
  } = {},
): Promise<{ gathered: Gathered; run: Run; source: Ran }> {
  const { folders, source } = stylesOf(root);
  const project = existsSync(join(root, paths.project))
    ? readFileSync(join(root, paths.project), "utf8")
    : "";
  return openedHere<Gathered>(
    root,
    { again, only, data },
    {
      command: as === "after" ? "compare" : "record",
      as,
      source,
      base: [
        content.version,
        // What is gathered has another form since then, so what was kept before that is of no use.
        "where a form leads that is sent, and which numbers are said at some amounts only, are known",
        project,
        url ?? "",
        most,
        more,
        // Pages that were given the lists of the record show something else than those that were not.
        answers?.kept.map((one) => sha256(Buffer.from(one.text))) ?? [],
      ],
      isFollowed: as === "after",
      kindsOf,
      shapesOf: ({ shapes }) => shapes,
      lateOf: ({ notLooked, facts }) =>
        [...notLooked, ...facts.notLooked].flatMap(({ on }) => on ?? []),
      open: async ({ earlier, trace, isOfNow }) => {
        if (earlier) work?.isShort();
        return gather(root, {
          url,
          source,
          style: folders,
          most,
          pictures: `${paths.out}/${as}`,
          ...more,
          ...(more.first && {
            first: Object.fromEntries(
              Object.entries(more.first).filter(([one]) => !without.includes(one)),
            ),
          }),
          opened: (pages) => {
            isOfNow();
            opened?.(pages);
          },
          ...(work && { work }),
          ...(answers && { answers }),
          ...(trace && { trace }),
          ...(earlier && { earlier }),
        });
      },
    },
  );
}

/** "2026-12-29 06:41", on the clock of whoever reads it. */
const timeText = (on: string) => {
  const one = new Date(on);
  const two = (number: number) => String(number).padStart(2, "0");
  return `${one.getFullYear()}-${two(one.getMonth() + 1)}-${two(one.getDate())} ${two(one.getHours())}:${two(one.getMinutes())}`;
};

/** Which pages were opened now and which were not, so that nobody takes an earlier result for one of now. */
export function runText(
  { opened, files, all, over, waiting, since, kinds }: Run & { kinds: number },
  command: Command,
) {
  const kindsText = (many: number) => count(many, "kind of page", "kinds of pages");
  const changed = files.map(
    ({ path, shapes }) =>
      `  ${path}: ${shapes.length > 0 ? someOf(shapes) : "nothing of it runs on a page that was opened"}`,
  );
  if (!since && all) return [`Every page was opened again, because ${all}.`];
  if (!since)
    return files.length > 0
      ? [
          `Every page was opened again. What has changed has an effect on each: ${someOf(files.map((one) => one.path))}.`,
        ]
      : [];
  const stay = kinds - opened.length;
  return [
    ...(opened.length > 0
      ? [`Opened now: ${opened.length} of ${kindsText(kinds)}: ${someOf(opened)}.`]
      : [
          `No page was opened now.${files.length === 0 ? " No file has changed since they were opened." : ""}`,
        ]),
    ...(changed.length > 0
      ? [
          `Changed since the ${runs[command]} before, with the pages on which it has an effect:`,
          ...changed.slice(0, 10),
          ...(changed.length > 10 ? [`  and ${changed.length - 10} more files`] : []),
        ]
      : []),
    `Not opened now: ${kindsText(stay)}. What is said of them was seen at ${timeText(since)}${stay > 1 ? " or later" : ""}${over.length > 0 ? `, and the source has changed since for ${over.length === stay ? "all" : over.length} of them` : ""}.`,
    ...(waiting.length > 0
      ? [
          `Of these a changed file has an effect on ${someOf(waiting)}. They are out of date: ${self} ${command}`,
        ]
      : []),
  ];
}
