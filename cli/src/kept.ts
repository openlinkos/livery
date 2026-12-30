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
import { count, list, UserError } from "./say.ts";
import { Trace } from "./trace.ts";

/**
 * What was gathered of an application is kept, because it takes minutes. When some files have changed since, a
 * comparison opens only the pages again on which something of these files runs, and says which it did not open.
 */

/**
 * How many states are opened when nobody says how many. A console with 136 pages has about 650, and opening them takes
 * three of the ten minutes. What is not opened is not compared, and somebody has to go through that by hand.
 */
const enough = 3000;

interface Kept {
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
  gathered: Gathered;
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
function affectedSince(kept: Kept, { files, beside }: Pick<Kept, "files" | "beside">): Affected {
  const affected = affectedBy(kept.files, files, kept.seen);
  const changed = Object.keys({ ...kept.beside, ...beside }).filter(
    (one) => kept.beside[one] !== beside[one],
  );
  if (changed.length === 0) return affected;
  return {
    shapes: Object.values(kept.gathered.shapes),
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

export async function gatheredHere(
  root: string,
  { url, again, most = enough, only = [] }: KeepWishes,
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
  const files = filesOf(root, source);
  const beside = besideOf(root);
  const project = existsSync(join(root, paths.project))
    ? readFileSync(join(root, paths.project), "utf8")
    : "";
  const base = keyOf([
    content.version,
    // What is gathered has another form since then, so what was kept before that is of no use.
    "what the server has answered first and what can be ticked in a form are known",
    project,
    url ?? "",
    most,
    more,
    // Pages that were given the lists of the record show something else than those that were not.
    answers?.kept.map((one) => sha256(Buffer.from(one.text))) ?? [],
  ]);
  const key = keyOf([files, beside]);
  const path = `${paths.cache}/${as}.json`;
  const last = existsSync(join(root, path)) ? readJson<Kept>(join(root, path)) : undefined;
  const kept = !again && last?.base === base ? last : undefined;
  if (only.length > 0 && !kept)
    throw new UserError(
      `Only named pages can be compared again when all of them were compared once with this record, at the same address and with the same ${paths.project}. First: ${self} compare`,
    );
  /** The pages with their state: which were opened now, and which the source has left behind. */
  const runOf = (
    { gathered, looked, waiting }: Pick<Kept, "gathered" | "looked" | "waiting">,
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
  const keep = (one: Kept) => {
    // Whoever is stopped while writing leaves the earlier one as it is.
    write(root, `${path}.part`, JSON.stringify(one));
    renameSync(join(root, `${path}.part`), join(root, path));
  };

  let affected: Affected | undefined;
  let earlier: GatherWishes["earlier"];
  let waiting: string[] = [];
  if (kept && as === "after") {
    affected = affectedSince(kept, { files, beside });
    if (data && kept.data && isOtherThan(kept.data, data)) {
      if (only.length > 0)
        throw new UserError(
          `Other data is behind the application than the last time, so all pages have to be compared before single ones are. First: ${self} compare`,
        );
      affected = {
        ...affected,
        shapes: Object.values(kept.gathered.shapes),
        all: "other data is behind the application than the last time",
      };
    }
    const { gathered } = kept;
    const { shapes } = gathered;
    // A page that could not be opened can have been too slow, so it is tried once more.
    const late = [...gathered.notLooked, ...gathered.facts.notLooked].flatMap(({ on }) =>
      on ? [shapes[on] ?? shapes[on.split("?")[0] ?? "/"] ?? on] : [],
    );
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
    const isAll = kindsOf(gathered).every((one) => now.includes(one));
    if (now.length === 0) {
      const same: Kept = { ...kept, files, beside, waiting };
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

  const trace = as === "after" ? new Trace(Object.keys(files)) : undefined;
  /** Nobody wants to wait for a comparison of pages that are those of before the last change. */
  const mustBeOfNow = () => {
    const old = (last?.alike ?? []).filter(
      (one) => trace?.built.has(one) && trace.built.get(one) !== files[one],
    );
    if (old.length > 0)
      throw new UserError(
        `The application was built from another state of the source: ${list(old.slice(0, 5))} ${old.length > 1 ? "are" : "is"} not in it as ${old.length > 1 ? "they stand" : "it stands"} there now${old.length > 5 ? `, and ${old.length - 5} more` : ""}. Build it again, then: ${self} compare`,
      );
  };
  if (earlier) work?.isShort();
  if (kept) console.error(beginning(earlier?.shapes, kindsOf(kept.gathered), affected?.all));
  const gathered = await gather(root, {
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
      mustBeOfNow();
      opened?.(pages);
    },
    ...(work && { work }),
    ...(answers && { answers }),
    ...(trace && { trace }),
    ...(earlier && { earlier }),
  });
  const seen = trace?.seen(
    (address) =>
      gathered.shapes[address] ?? gathered.shapes[address.split("?")[0] ?? "/"] ?? address,
  ) ?? { loaded: [], ran: {}, classes: {}, unsure: [] };
  const kinds = kindsOf(gathered);
  const redone = new Set(earlier?.shapes ?? kinds);
  // A page can have come that was not there before.
  const fresh = kinds.filter((one) => redone.has(one) || !kept?.looked[one] || !earlier);
  const on = new Date().toISOString();
  const alike = [...(trace?.built ?? [])].flatMap(([one, text]) =>
    text === files[one] ? [one] : [],
  );
  const now: Kept = {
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
