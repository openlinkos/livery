import { join } from "node:path";
import { leftBefore } from "./before.ts";
import { NotLooked } from "./browser.ts";
import { checkFiles } from "./check.ts";
import { content } from "./content.ts";
import {
  cutOff,
  explore,
  type Known,
  missing,
  notPressed,
  type NotLooked as Open,
} from "./explore.ts";
import { running } from "./gather.ts";
import { type Held, together } from "./held.ts";
import {
  type Before,
  Inspector,
  inOrder,
  readBack,
  type Written,
  without,
  written,
} from "./inspect.ts";
import { openedHere, type Run } from "./kept.ts";
import { type Place, Places } from "./places.ts";
import { type Lock, type ProjectFile, paths, readProject, writeIgnore } from "./project.ts";
import { entriesOf, openedByHand, type Report, reasonsOf, reportOf, write } from "./report.ts";
import { routesOf } from "./routes.ts";
import { styleAt } from "./styles.ts";
import type { Trace } from "./trace.ts";

export interface CheckOptions {
  url?: string | undefined;
  /** Only these addresses. */
  only?: string[] | undefined;
  /** Opens every page, also those on which nothing has changed since the last check. */
  again?: boolean | undefined;
  /** The source alone, without a browser. */
  files?: boolean | undefined;
  /** How many states are opened at most. */
  most?: number | undefined;
}

/** How many states are opened when nobody has said how many. */
const enough = 200;
/** Values in which text is written, for a finding to name one that would do. */
const inks = ["text", "text-with", "text-naming", "text-waiting"];

/** Says every now and then how far it is, beside the report, so that nobody takes a long check for a stuck one. */
function telling() {
  let last = Date.now();
  return (done: number, waiting: number) => {
    if (Date.now() - last < 15_000 || waiting === 0) return;
    last = Date.now();
    console.error(`${done} pages and states looked at, ${waiting} more are known.`);
  };
}

/** Everything that a check has seen on the pages, so that the next one opens only those that have changed. */
interface Checked {
  /** Every page and state in its order. The order stays when some of them are opened again. */
  opened: { name: string; address: string; order: number; isState: boolean }[];
  pages: string[];
  /** The kind of page of every address that was opened. */
  shapes: Record<string, string>;
  findings: Written[];
  missing: Before["missing"];
  taken: Before["taken"];
  notLooked: Open[];
  /** How many things were not pressed on each page, because enough states were open already. */
  unpressed: Record<string, number>;
  /** How many states were opened at most. */
  most: number;
  known: Omit<Known, "around" | "isAgain"> & { around: Record<string, string> };
  held: Held;
  how: string;
}

interface Earlier {
  gathered: Checked;
  shapes: string[];
  ran: Record<string, string[]>;
}

const sumOf = (all: Record<string, number>) =>
  Object.values(all).reduce((sum, one) => sum + one, 0);
const kindOf = (shapes: Record<string, string>, address: string) =>
  shapes[address] ?? shapes[address.split("?")[0] ?? "/"];
const pick = <Value>(all: Record<string, Value>, isWanted: (name: string, one: Value) => boolean) =>
  Object.fromEntries(Object.entries(all).filter(([name, one]) => isWanted(name, one)));

/** What stays of an earlier check when the pages of some kinds are opened again. */
function keptOf({ gathered, shapes, ran }: Earlier) {
  const again = new Set(shapes);
  // An address that does not exist is opened by every run.
  const isAgain = (address: string) =>
    address === missing || again.has(kindOf(gathered.shapes, address) ?? address);
  const stays = (address: string) => !isAgain(address);
  const { known, findings, notLooked } = gathered;
  const hasRun = (file: string, address: string) =>
    ran[kindOf(gathered.shapes, address) ?? address]?.includes(file) ?? false;
  return {
    ...gathered,
    isAgain,
    /** What is opened again: its pages, and those that could not be opened. */
    first: [
      ...new Set([...gathered.pages, ...notLooked.flatMap(({ on }) => on ?? [])].filter(isAgain)),
    ].filter((one) => one !== missing),
    before: gathered.opened,
    opened: gathered.opened.filter((one) => stays(one.address)),
    pages: gathered.pages.filter(stays),
    findings: findings.flatMap((one) => without(readBack(one), isAgain, hasRun) ?? []),
    taken: pick(gathered.taken, (_, on) => stays(on)),
    notLooked: notLooked.filter((one) => one.on && stays(one.on)),
    unpressed: pick(gathered.unpressed, stays),
    known: {
      // Where no page is, a link can lead to the same address. Then it is a page of its own, as in the run before.
      tried: known.tried.filter((one) => one !== missing),
      linked: known.linked.filter((one) => one !== missing),
      around: pick(known.around, (_, on) => stays(on)),
    },
  };
}

interface LookWishes extends Pick<CheckOptions, "url" | "only"> {
  project: ProjectFile;
  places: Places;
  most: number;
  earlier?: Earlier | undefined;
  trace?: Trace | undefined;
  /** Ends the work when the application was built before the source has changed. */
  isOfNow?: () => void;
}

/** Opens the pages and measures them, all of them or those that have to be opened again. */
async function look(
  root: string,
  lock: Lock,
  { project, places, url, only, most, earlier, trace, isOfNow }: LookWishes,
): Promise<Checked> {
  const { manifest } = styleAt(join(root, lock.path));
  const kept = earlier && keptOf(earlier);
  return running(
    root,
    url,
    project,
    async (browser, { url, how }) => {
      const inspector = new Inspector({
        browser,
        places,
        values: inks.flatMap((one) => manifest.values[one] ?? []),
        mainAction: manifest.promises?.mainAction,
        style: manifest.name,
        fonts: (manifest.fonts ?? []).map((one) => one.family),
        before: kept,
        resized: trace && ((page, address) => trace.glance(page, address)),
      });
      const opened: Checked["opened"] = [];
      const orderOf = ordersAfter(kept?.before ?? []);
      const unsure: Open[] = [];
      const tell = telling();
      const explored = await explore({
        browser,
        url,
        routes: routesOf(root, lock.source, [lock.path]),
        ...(project.states && { states: project.states }),
        ...(project.skip && { skip: project.skip }),
        ...(project.signIn && { signIn: project.signIn }),
        ...(project.reads && { reads: project.reads }),
        ...(project.writes && { writes: project.writes }),
        ...(only && { only }),
        ...(kept && {
          first: kept.first,
          known: {
            ...kept.known,
            around: Object.keys(kept.known.around),
            isAgain: kept.isAgain,
          },
        }),
        most,
        trace,
        firstVisit: true,
        read: async (page, device) => {
          const took = await inspector.read(page, device);
          return (stop) => {
            const { name, address, kind } = stop;
            const order = orderOf(stop);
            opened.push({ name, address, order, isState: kind !== "page" });
            took({ ...stop, order });
          };
        },
        look: (stop) => inspector.look({ ...stop, order: orderOf(stop) }),
        note: (why, on) => unsure.push({ what: "a state of project.json", why, on }),
        tell: (done, waiting) => {
          isOfNow?.();
          tell(done, waiting);
        },
      });
      const shapes = { ...kept?.shapes };
      const kindHere = (address: string) =>
        kindOf(shapes, address) ?? explored.shapeOf(address.split("?")[0] ?? "/");
      for (const { address } of opened) shapes[address] = kindHere(address);
      const { findings, taken, missing: files } = inspector.found;
      return {
        opened: [...(kept?.opened ?? []), ...opened].sort((one, other) => one.order - other.order),
        pages: [...new Set([...(kept?.pages ?? []), ...explored.pages])].sort(),
        shapes,
        findings: findings.map(written),
        missing: files,
        taken,
        notLooked: [
          ...(kept?.notLooked ?? []),
          ...explored.notLooked
            .filter((one) => !one.what.endsWith(notPressed))
            .map((one) => ({ ...one, ...(one.part && one.on && { shape: kindHere(one.on) }) })),
          ...unsure.sort((one, other) => (one.why < other.why ? -1 : 1)),
        ],
        unpressed: { ...kept?.unpressed, ...explored.unpressed },
        most,
        known: {
          tried: [...new Set([...(kept?.known.tried ?? []), ...explored.tried])],
          linked: explored.linked,
          around: { ...kept?.known.around, ...explored.around },
        },
        held: kept ? together([kept.held, explored.held()]) : explored.held(),
        how,
      };
    },
    (only ?? kept?.first)?.length,
  );
}

/** The place of a page or state among all. What was there in the run before keeps it, and what is new comes after. */
function ordersAfter(before: Checked["opened"]) {
  const free = new Map<string, number[]>();
  for (const { name, order } of before) free.set(name, [...(free.get(name) ?? []), order]);
  let next = Math.max(-1, ...before.map((one) => one.order)) + 1;
  const known = new Map<number, number>();
  return ({ name, order }: { name: string; order: number }): number => {
    const own = known.get(order) ?? free.get(name)?.shift() ?? next++;
    known.set(order, own);
    return own;
  };
}

/** The kinds of pages that were opened, without the address that does not exist. */
const kindsOf = ({ opened, shapes }: Checked) => [
  ...new Set(
    opened.flatMap(({ address }) =>
      address === missing ? [] : (kindOf(shapes, address) ?? address),
    ),
  ),
];

/** A finding with the lines of now, after files have changed. */
function moved(one: Written, lineOf: (path: string, line: number) => number): Written {
  const now = (place: Place) => ({ ...place, line: lineOf(place.file, place.line) });
  const { at, usedIn, selector } = one.cause;
  return {
    ...one,
    cause: {
      ...(at && { at: now(at) }),
      ...(selector && { selector }),
      ...(usedIn && { usedIn: now(usedIn) }),
    },
  };
}

/** After one of these nothing else on the page is what somebody would see. */
const isWithout = (one: { rule: string; excepted?: string }) =>
  /^(font|file)-missing$/.test(one.rule) && !one.excepted;

/** Holds the source and the running pages of a project to every rule. */
export async function checkProject(
  root: string,
  lock: Lock,
  { url, only, again, files, most }: CheckOptions,
): Promise<Report> {
  const project = readProject(root);
  const { manifest } = styleAt(join(root, lock.path));
  const noReason = reasonsOf(project).without.map((what) => ({
    what,
    why: `it has no reason in ${paths.project}, so it does not count`,
  }));
  const { found: left, isUnknown } = only ? { found: [] } : leftBefore(root, lock);
  const inFiles = only ? [] : [...left, ...checkFiles(root, lock)];
  const change = { style: manifest.name, ...(isUnknown && { isUnknown }) };
  if (files)
    return reportOf(entriesOf(inFiles, [], undefined, project), { files: true }, noReason, change);
  const { exceptions: _, samples: __, ...way } = project;
  const places = new Places(root, lock, lock.source);
  const foundIn = ({ findings, missing, taken }: Checked) =>
    inOrder({ findings: findings.map(readBack), missing, taken }, manifest.name);
  /** The findings on the pages, with what the project says of itself now. */
  const onPages = (one: Checked) => entriesOf([], foundIn(one), undefined, project);
  const open = (how: Pick<LookWishes, "most" | "earlier" | "trace" | "isOfNow">) =>
    look(root, lock, { project, places, url, only, ...how });
  const kept = (): Promise<{ gathered: Checked; run: Run }> =>
    openedHere<Checked>(
      root,
      { again },
      {
        command: "check",
        as: "check",
        source: [...lock.source, lock.path, ...(lock.old ? [lock.old] : [])],
        // An exception changes nothing on a page.
        base: [content.version, lock.path, way, url ?? ""],
        isFollowed: true,
        kindsOf,
        shapesOf: ({ shapes }) => shapes,
        lateOf: (one) => [
          ...one.notLooked.flatMap(({ on }) => on ?? []),
          // The server can have been the cause of it, and nobody sees a change there.
          ...onPages(one).flatMap(({ rule, pages = [] }) => (rule === "page-error" ? pages : [])),
        ],
        whyAll: (one) =>
          one.pages.length === 0
            ? "none was seen the last time"
            : one.notLooked.some(({ on }) => !on)
              ? "signing in did not work the last time"
              : onPages(one).some(isWithout)
                ? "a font or another file was missing the last time, and everything was measured without it"
                : most !== undefined && most > one.most && sumOf(one.unpressed) > 0
                  ? "more states are opened than the last time"
                  : undefined,
        moved: (one, lineOf) => ({ ...one, findings: one.findings.map((it) => moved(it, lineOf)) }),
        open: ({ last, ...how }) => open({ ...how, most: most ?? last?.most ?? enough }),
      },
    );
  try {
    const { gathered, run } = only
      ? { gathered: await open({ most: most ?? enough }), run: undefined }
      : await kept();
    const { opened, pages, notLooked: failed, held, how } = gathered;
    const left = sumOf(gathered.unpressed);
    const { rest, byHand } = openedByHand(failed, project);
    const notLooked = [...(left > 0 ? [cutOff(left, gathered.most)] : []), ...rest, ...noReason];
    if (pages.length === 0 && notLooked.length === 0)
      notLooked.unshift({
        what: "the pages",
        why: `the address led to none. Look at \`skip\` in ${paths.project}, or name an address: \`livery check /orders\``,
      });
    const found = foundIn(gathered);
    const report = reportOf(
      entriesOf(inFiles, found, places, project),
      {
        files: !only,
        pages: {
          pages: pages.length,
          states: opened.filter((one) => one.isState).length,
          left,
          held,
          how,
        },
        ...(run && { run: { ...run, kinds: kindsOf(gathered).length } }),
        call: { only, url, ...(gathered.most !== enough && { most: gathered.most }) },
      },
      notLooked,
      { ...change, byHand },
    );
    writeIgnore(root);
    write(
      root,
      report,
      found,
      opened.map((one) => one.name),
    );
    return report;
  } catch (error) {
    if (!(error instanceof NotLooked)) throw error;
    return reportOf(
      entriesOf(inFiles, [], undefined, project),
      { files: true },
      [{ what: "the pages", why: error.message }, ...noReason],
      change,
    );
  }
}
