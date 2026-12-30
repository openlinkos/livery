import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { askFor, type Behind, firstsPath, movingText, nameOfList } from "./behind.ts";
import {
  type Compared,
  compareAll,
  type Item,
  idOf,
  isThere,
  type Layer,
  spotsText,
} from "./compare.ts";
import { type Dropped, drop, markBack, readDropped, today } from "./dropped.ts";
import { expectedOf, type Relaxed, relaxed } from "./expected.ts";
import type { Explored } from "./explore.ts";
import { readJson } from "./files.ts";
import { dataNow, readFirsts } from "./firsts.ts";
import {
  type Flow,
  flowsPath,
  mustBeWhole,
  otherWays,
  readFlows,
  sumOf,
  walk,
  wayTo,
} from "./flows.ts";
import { heavyText, pictureOf } from "./gather.ts";
import { type Around, type Cause, type Group, groupLines, groupsOf, isUnseen } from "./groups.ts";
import { type Held, heldText, nothingHeld, together } from "./held.ts";
import { compare as compareNames, lostText } from "./inventory.ts";
import { gatheredHere, kindsOf, type Run } from "./kept.ts";
import { picturedOf } from "./look.ts";
import { locate, placesIn } from "./origin.ts";
import { stylesOf } from "./plan.ts";
import { Work } from "./progress.ts";
import { paths, readLock, type Step, self, write, writeIgnore } from "./project.ts";
import {
  entered,
  type RecordWishes,
  readRecord,
  recordPath,
  type Said,
  walkAll,
} from "./record.ts";
import { count, list, short, UserError } from "./say.ts";
import { namesOf, type Recorded, shapeIn, summaryOf } from "./summary.ts";
import { desktop, phone, wordsOf } from "./visit.ts";
import { whichText } from "./which.ts";

const resultPath = `${paths.out}/compare.json`;
const answersPath = `${paths.record}/answers.json`;
const namesPath = `${paths.out}/names.txt`;
const testsPath = `${paths.out}/tests.txt`;
/** Everything that is open, and all of what the report only begins to list. */
const openPath = `${paths.out}/open.txt`;
/** How much is printed at once: groups with all that is known of them, groups by their name alone, and single things. */
const most = { whole: 5, named: 15, single: 10 };

interface Answer {
  how: "found" | "dropped";
  why: string;
  on: string;
}
type Answers = Record<string, Answer>;

/**
 * With an id it is something on a page that somebody can press by hand and answer for. A page has none, and nor has
 * what a limit has left out.
 */
type Unopened = Recorded["notLooked"][number] & { id?: string };

interface Result extends Compared {
  from: string;
  /** The same with the commit, and with the style that was there already. */
  which?: string;
  /** What was changed in the record and its flows since it was locked. */
  since?: string[];
  /** Flows that are done by another way now than the steps say, with that way. */
  ways?: string[];
  to: string;
  recorded: string;
  pages: number;
  /** The address that was named to the command. The next command needs it too. */
  url?: string;
  notLooked: Unopened[];
  /** What the record says of itself that it does not hold. */
  unseen: Recorded["notLooked"];
  /** What was kept from the server while the pages were compared. */
  held: Held;
  /** What is behind the application now, beside what was there when the record was made. */
  behind?: BehindNow;
  /** What an earlier change left out: there again, or still not there. */
  back: string[];
  still: string[];
  names: number;
  /** Tests that expect something else than before. */
  tests: Relaxed[];
  /** Which pages this comparison has opened, and which it has taken from the one before. */
  run?: Run & { kinds: number };
  /** Whether every kind of page was pictured beside the style since the source changed. Without a style there is nothing beside it. */
  pictured?: boolean;
}

interface BehindNow {
  /** Where the data of the record came from. Nothing when the record does not say which data that was. */
  from?: string;
  /** How many lists the record has, and how many of them the server gives now. */
  all: number;
  answered: number;
  /** Those that lack a record that they had, those with the most names that are gone first. */
  others: { list: string; had: number; has: number; still: number; gone: string[] }[];
  isOther: boolean;
  /** Where lists come from that got other records while the record was made, and whether the pages were given those of the record. */
  moving?: { paths: string[]; isGiven: boolean };
}

function behindText(behind: Behind | undefined, { data }: Recorded, isGiven: boolean): BehindNow {
  const lists = data?.lists ?? [];
  const missing = new Set(behind?.missing);
  return {
    ...(data && { from: data.from }),
    all: lists.length,
    answered: behind?.lists.length ?? 0,
    others: (behind?.others ?? [])
      .map(({ kept, now, still }) => ({
        list: nameOfList(kept, lists),
        had: kept.many,
        has: now.rows.length,
        still,
        gone: kept.names.filter((one) => missing.has(one)),
      }))
      .sort((one, other) => other.gone.length - one.gone.length),
    isOther: behind?.isOther ?? false,
    ...(data?.moving && { moving: { paths: data.moving.paths, isGiven } }),
  };
}

/** What the server gives now where the record says what it gave then. */
async function askedNow(root: string, url: string | undefined, { data }: Recorded) {
  if (!data) return undefined;
  const firsts = readFirsts(root, data.moving);
  if (data.lists.length === 0) return { behind: undefined, firsts };
  const asks = data.lists.map((one) => one.ask);
  const { done } = await entered(root, url, (enter, _, start) => askFor(enter, start, asks));
  return dataNow(data, done, firsts);
}

const readAnswers = (root: string): Answers =>
  existsSync(join(root, answersPath)) ? readJson<Answers>(join(root, answersPath)) : {};

export interface CompareWishes extends RecordWishes {
  /** Items that are left out on purpose. */
  drop?: string[] | undefined;
  /** Items that are there, in another place or in another form. */
  found?: string[] | undefined;
  why?: string | undefined;
  /** Pages that are opened again, whatever has changed. The others are not. */
  only?: string[] | undefined;
}

/** Compares the interface as it is now with the record, or takes an answer to what it asked. */
export async function compared(root: string, wishes: CompareWishes): Promise<Said> {
  const record = readRecord(root);
  if (wishes.drop?.length || wishes.found?.length) return answer(root, record, wishes);
  const flows = readFlows(root);
  if (!flows) throw new UserError(`${flowsPath} is gone. Take it back from Git.`);
  mustBeWhole(flows);
  const sums = new Map(flows.flows.map((one) => [one.goal, sumOf(one)]));
  const changed = [...new Set(record.flows.map((one) => one.goal))].filter(
    (goal) => sums.get(goal) !== record.flows.find((one) => one.goal === goal)?.sum,
  );
  if (changed.length > 0)
    throw new UserError(
      `The goal, the start, the width or the end of a flow is another one than in the record: ${changed.map((one) => `"${one}"`).join(", ")}. Take them back from Git. Only the steps may change.`,
    );

  writeIgnore(root);
  const { beside, current } = stylesOf(root);
  const { behind, firsts } = (await askedNow(root, wishes.url, record)) ?? {};
  const now = behindText(behind, record, firsts !== undefined);
  // Said before the pages are opened, because that can take many minutes.
  if (now.isOther) console.error([...otherLines(now), ...sameLines(now, wishes.url)].join("\n"));
  const work = new Work(["pages", "forms", "data", "flows"], { root, as: "after" });
  const { gathered, run, source } = await gatheredHere(root, wishes, "after", {
    work,
    ...(firsts && { answers: firsts }),
    ...(behind &&
      behind.lists.length > 0 && { data: { missing: behind.missing, isOther: behind.isOther } }),
    first: Object.fromEntries(record.pages.map((one) => [one, record.shapes[one] ?? one])),
    // The page of a record that is not there shows nothing, and would take the place of one that is there.
    without: record.pages.filter((one) => behind?.isPageGone(one, record.shapes[one] ?? one)),
    sent: record.submits.map(({ title, button, labels, steps }) => ({
      title,
      button,
      labels,
      steps,
    })),
    shown: record.facts,
    forms: record.forms
      .filter((one) => one.title)
      .map(({ title, on, fields }) => ({
        title,
        shapes: [...new Set(on.map(shapeIn))],
        labels: fields.map((one) => one.label),
      })),
  });
  const summary = summaryOf(gathered);
  work.begin("flows");
  /** Flows that the steps in the file do not lead to the end of any more, and what does. */
  const ways: { goal: string; width: number; way: Step[] }[] = [];
  const walkFlows = async (enter: Explored["enter"], below: string) => {
    const all = await walkAll(enter, below, flows, { before: record.flows, work });
    for (const [at, { goal, width, why }] of all.entries()) {
      const flow = flows.flows.find((one) => one.goal === goal);
      if (!why || !flow) continue;
      const { send } = flows;
      for (const way of otherWays(gathered, flow, width)) {
        const device = width === phone.width ? phone : desktop;
        const other = { ...flow, steps: way, onPhone: way };
        const now = await walk(enter, other, device, below, { ...(send && { send }) });
        if (now.why) continue;
        all[at] = now;
        ways.push({ goal, width, way });
        break;
      }
    }
    return all;
  };
  const { done: walked, held } = await entered(root, wishes.url, walkFlows, firsts);
  /** Why a flow could not be done, with the name of what leads to its end now. */
  const withWay = ({ why, ...one }: (typeof walked)[number]) => {
    const flow = flows.flows.find((it) => it.goal === one.goal);
    const way = why && flow && wayTo(gathered.places, flow, one.width);
    return {
      ...one,
      ...(why && {
        why: way ? `${why}. "${way}" leads from ${flow?.start} to ${flow?.end.at} now` : why,
      }),
    };
  };
  const own = beside ?? current;
  const names = compareNames(record.names, namesOf(gathered));
  write(root, namesPath, `${lostText(names)}\n`);
  const back = markBack(root, (one) => Boolean(one.signs?.every((it) => isThere(it, summary))));
  // Read after that, so what has just come back is marked and not among them.
  const still = readDropped(root).filter((one) => !one.back && one.signs?.length);
  const result: Result = {
    ...compareAll(
      record,
      summary,
      walked.map((one) => {
        const flow = flows.flows.find((it) => it.goal === one.goal);
        const way = one.width === phone.width ? (flow?.onPhone ?? flow?.steps) : flow?.steps;
        const { start, end } = flow ?? {};
        return {
          ...withWay(one),
          sum: "",
          ...(start && { start }),
          ...(way && { way }),
          ...(end && { end }),
        };
      }),
      gathered.unpressed,
      behind,
    ),
    from: record.from,
    which: recordedText(record, own && `${own.manifest.name} ${own.manifest.version}`),
    since: sinceText(record, flows.flows),
    ways: waysText(ways),
    to: own ? `${own.manifest.name} ${own.manifest.version}` : "The interface",
    recorded: record.on,
    pages: gathered.pages.length,
    ...(wishes.url && { url: wishes.url }),
    run: { ...run, kinds: kindsOf(gathered).length },
    notLooked: gathered.notLooked.map((one) =>
      one.part ? { ...one, id: idOf("opened", `${one.shape} ${one.part}`) } : one,
    ),
    unseen: record.notLooked,
    held: together([gathered.held, held]),
    behind: now,
    back: back.map((one) => one.what),
    still: still.map((one) => one.what),
    names: names.length,
    tests: relaxed(record.expected ?? {}, expectedOf(root)),
    ...(readLock(root) && { pictured: picturedOf(root, stylesOf(root).source) !== undefined }),
  };
  locate(result.items, placesIn({ ...source, without: stylesOf(root).folders }));
  write(root, testsPath, `${testsText(result.tests)}\n`);
  write(root, resultPath, result);
  work.end({ isWhole: run.since === undefined });
  return report(root, result, readAnswers(root), record, [
    ...work.words,
    ...(run.since === undefined ? heavyText(gathered) : []),
  ]);
}

/** Which interface the record is of. One of an earlier version named the style that was copied in, whatever was drawn. */
function recordedText({ which, from }: Recorded, now: string | undefined): string {
  if (which) return whichText(which);
  return from === now
    ? `an interface that it calls ${from}, as the project had that style already when the record was made`
    : from;
}

const wordsOfStep = (step: Step) => wordsOf(step).replace(/^the key /, "key ");

/** The other ways, each once for both widths. */
function waysText(ways: { goal: string; width: number; way: Step[] }[]): string[] {
  const byWords = new Map<string, number[]>();
  for (const { goal, width, way } of ways) {
    const words = `"${goal}": ${way.map(wordsOfStep).join(" > ")}`;
    byWords.set(words, [...(byWords.get(words) ?? []), width]);
  }
  return [...byWords].map(
    ([words, widths]) => `${words}${widths.length > 1 ? "" : ` (at ${widths[0]})`}`,
  );
}

/** What is another thing than when the record was locked. Nobody reads the history of the files for it. */
function sinceText({ flows: before, earlier, on }: Recorded, now: Flow[]): string[] {
  const byWords = new Map<string, number[]>();
  for (const { goal, width, way } of before) {
    const flow = now.find((one) => one.goal === goal);
    const steps = flow && (width === phone.width ? (flow.onPhone ?? flow.steps) : flow.steps);
    if (!way || !steps || JSON.stringify(way) === JSON.stringify(steps)) continue;
    const [old, own] = [way.map(wordsOfStep), steps.map(wordsOfStep)];
    // Most steps are the same, so only what is different between them is said.
    let from = 0;
    while (from < Math.min(old.length, own.length) && old[from] === own[from]) from++;
    let to = 0;
    while (to < Math.min(old.length, own.length) - from && old.at(-1 - to) === own.at(-1 - to))
      to++;
    const part = (all: string[]) => all.slice(from, all.length - to).join(" > ") || "nothing";
    const words = `"${goal}": was ${part(old)}, is ${part(own)}`;
    byWords.set(words, [...(byWords.get(words) ?? []), width]);
  }
  const added = now.filter((one) => !before.some(({ goal }) => goal === one.goal));
  return [
    ...(earlier ?? []).map(
      (one) =>
        `The record was made once more, on ${on}. An earlier one, from ${one.on}, was of ${one.from}. This comparison knows only the later one.`,
    ),
    ...(byWords.size > 0
      ? [
          `The steps of ${count(byWords.size, "flow")} are others than in the record. The goal, the start and the end are the same:`,
          ...[...byWords].map(
            ([words, widths]) => `  ${words}${widths.length > 1 ? "" : ` (at ${widths[0]})`}`,
          ),
        ]
      : []),
    ...(added.length > 0
      ? [
          `Not in the record, so nobody knows whether the interface before could do it: ${added.map((one) => `"${one.goal}"`).join(", ")}.`,
        ]
      : []),
  ];
}

/** Writes an answer down. The browser is not opened for it. */
function answer(root: string, record: Recorded, { drop: gone, found, why }: CompareWishes): Said {
  if (!existsSync(join(root, resultPath)))
    throw new UserError(`Nothing was compared yet, so there is nothing to answer: ${self} compare`);
  const kept = readJson<Result>(join(root, resultPath));
  // Pictures and tests can have come since the pages were compared.
  const result: Result = {
    ...kept,
    // What an earlier version of the command has compared says nothing of these.
    unseen: kept.unseen ?? [],
    held: kept.held ?? nothingHeld(),
    tests: relaxed(record.expected ?? {}, expectedOf(root)),
    ...(kept.pictured !== undefined && {
      pictured: picturedOf(root, stylesOf(root).source) !== undefined,
    }),
  };
  const said = why?.trim() ?? "";
  if (said.length < 8)
    throw new UserError(
      'Say it in a sentence that somebody understands who was not here: --why "The new list says it in the head of each group".',
    );
  const answers = readAnswers(root);
  const { groups } = groupsOf(result.items);
  /** A thing by its own id, or everything in a group that is still open. */
  const named = (id: string): Item[] => {
    const unopened = result.notLooked.find((one) => one.id === id);
    if (unopened) return [itemOf(unopened)];
    const group = groups.find((one) => one.id === id);
    const own = result.items.filter((one) =>
      group ? group.items.includes(one.id) && isOpen(one, answers) : one.id === id,
    );
    if (own.length === 0)
      throw new UserError(
        `${id} is nothing that the last comparison asked about${group ? " any more" : ""}. Compare again: ${self} compare`,
      );
    return own;
  };
  for (const [how, ids] of [
    ["dropped", gone ?? []],
    ["found", found ?? []],
  ] as const)
    for (const item of ids.flatMap(named)) {
      const { id } = item;
      if (item.layer === "flows")
        throw new UserError(
          `"${item.what}" is a flow, and no answer stands in for it. Correct the interface, or its steps in ${flowsPath}.`,
        );
      answers[id] = { how, why: said, on: today() };
      if (how === "dropped") {
        const entry: Dropped = {
          id,
          what: item.what,
          ...(item.needs && { needs: item.needs }),
          where: [spotsText(item.where)],
          why: said,
          ...(item.signs && { signs: item.signs }),
          from: record.from,
          to: result.to,
          on: today(),
        };
        drop(root, entry);
      }
    }
  write(root, answersPath, answers);
  return report(root, result, answers, record);
}

const headOf: Record<Layer, string> = {
  wiring: "Wiring",
  flows: "Flows",
  facts: "Facts and capabilities",
};

/** Nobody has answered it, and no other page of before shows it now. */
const isOpen = (one: Item, answers: Answers) => !answers[one.id] && one.state !== "moved";

const spotOf = ({ shape = "", part = "" }: Unopened) =>
  `${shape} ${part.endsWith("on a phone") ? phone.width : desktop.width}`;

/** What could not be opened, as a thing that an answer can be given for. */
const itemOf = (one: Unopened): Item => ({
  id: one.id ?? "",
  layer: "wiring",
  state: "unseen",
  what: `What is there ${one.part}`,
  where: [spotOf(one)],
  now: [],
});

/** Each thing once that somebody can open by hand, although several addresses of its page have it. */
const byHandIn = (all: Unopened[]) =>
  all.filter(({ id }, at) => id && all.findIndex((one) => one.id === id) === at);
const answerText = (id = "<id>") =>
  `  ${self} compare --found ${id} --why "how you opened it, and what is there"`;

/** What could not be opened and has no answer, and how it gets one. */
function unopenedLines(all: Unopened[]): string[] {
  const byHand = byHandIn(all);
  const others = all.filter((one) => !one.id);
  const more = (some: unknown[], most: number) =>
    some.length > most ? `and ${some.length - most} more in ${openPath}` : "";
  const lineOf = ({ id, what, why }: Unopened) => {
    const same = all.filter((one) => one.id === id).length - 1;
    return `  ${id}  ${what} (${why})${same > 0 ? `, and the same at ${count(same, "other address", "other addresses")}` : ""}`;
  };
  return [
    ...(byHand.length > 0
      ? [
          "",
          "Could not be opened, so nobody knows whether everything behind it is still there:",
          ...byHand.slice(0, most.single).map(lineOf),
          ...(byHand.length > most.single ? [`  ${more(byHand, most.single)}`] : []),
          `Open ${byHand.length > 1 ? "each" : "it"} by hand and see what is there. Bring back in the source what is missing. Then answer:`,
          answerText(byHand.length > 1 ? undefined : byHand[0]?.id),
        ]
      : []),
    ...(others.length > 0
      ? [
          "",
          `Could not be opened: ${others
            .slice(0, 5)
            .map((one) => `${one.what} (${one.why})`)
            .join("; ")}${others.length > 5 ? ` ${more(others, 5)}` : ""}.`,
        ]
      : []),
  ];
}

/** What the project and its pictures say about the things that are open. */
function aroundOf(root: string, { shapes }: Recorded): Around {
  const { beside, current } = stylesOf(root);
  const { path, manifest } = beside ?? current ?? {};
  const field = path && manifest?.components.field && join(root, path, manifest.components.field);
  const isKnown =
    field && existsSync(field) && /\brequired\?:\s*string/.test(readFileSync(field, "utf8"));
  const how = '<Field label="Name" required="Enter a name.">';
  const required = isKnown
    ? `write on the \`Field\` of each what it says when it is empty: ${how}. That marks it, and the form does not go out without it.`
    : manifest && /^(docket|ledger)$/.test(manifest.id)
      ? `take a newer version of the style first: ${self} update. From 2.0.2 on a \`Field\` can say what is wrong when it is empty: ${how}. That marks it, and the form does not go out without it.`
      : undefined;
  return {
    ...(required && { required }),
    picturesOf: (shape, width) => {
      const address = Object.keys(shapes).find((one) => shapes[one] === shape) ?? shape;
      const all = ["before", "after"].map(
        (one) => `${paths.out}/${one}/${pictureOf(address)}-${width}.jpg`,
      );
      return all.every((one) => existsSync(join(root, one))) ? all.join(" and ") : undefined;
    },
  };
}

/** One thing in one line, with its id. */
const lineOfItem = (one: Item) => {
  const now = one.now.length > 0 ? ` Other pages have it: ${one.now.slice(0, 4).join(", ")}.` : "";
  const where = one.where.length > 0 ? ` It was on ${spotsText(one.where)}.` : "";
  return one.state === "unseen"
    ? `  ${one.id}  Not compared: ${one.what}.${where} ${one.why ?? ""}.`
    : `  ${one.id}  ${one.what}.${where}${now}`;
};

/** Whether the data is why nobody can compare it. */
const isAside = ({ cause }: Item) =>
  cause !== undefined && (["data", "renamed", "locked"] as Cause["kind"][]).includes(cause.kind);

/** That other data is behind the application, with the lists that show it best. */
const otherLines = ({ answered, others }: BehindNow): string[] => [
  `The data behind the application is not that of the record. ${others.length} of ${count(answered, "list")} that ${answered === 1 ? "was" : "were"} asked for again ${others.length === 1 ? "lacks" : "lack"} records that ${others.length === 1 ? "it" : "they"} had:`,
  ...others.slice(0, 3).map(({ list: name, had, has, still, gone }) => {
    const many = `  ${name} had ${count(had, "record")} and has ${has} now. ${still === 0 ? "None" : still} of them ${still > 1 ? "are" : "is"} the same.`;
    const some = gone.slice(0, 3).map((one) => `"${one}"`);
    return some.length > 0 ? `${many} Not there now: ${some.join(", ")}.` : many;
  }),
];
/** The way back to the data of the record. */
const sameLines = ({ from }: BehindNow, url: string | undefined): string[] => [
  `  Start the application with the data of the record, which came from ${from}. Then: ${compareText(url)} --again`,
];

/** What the report says of the data at its beginning. Nothing when it is the same as far as anybody can tell. */
function dataLines(
  { behind, url }: Result,
  { data }: Recorded,
  open: Item[],
  isLost: boolean,
): string[] {
  if (!behind) return [];
  if (!data)
    return isLost
      ? [
          "",
          "The record does not say which data was behind the application, because an earlier version of the command made it. With other data than then, the names and addresses of records that are not there any more count as lost.",
        ]
      : [];
  if (behind.all > 0 && behind.answered === 0)
    return [
      "",
      `Whether the data is that of the record is not known. The server gave none of the ${count(behind.all, "list")} that the record has. With other data, the names and addresses of records that are not there any more count as lost.`,
    ];
  const aside = open.filter(isAside);
  if (aside.length === 0 && !behind.isOther) return [];
  if (aside.length === 0)
    return [
      "",
      ...otherLines(behind),
      "Nothing that is open has the name of such a record. To compare with the data of the record:",
      ...sameLines(behind, url),
      "",
    ];
  const others = aside.filter((one) => one.cause?.kind === "data");
  const name = others.flatMap((one) => one.cause?.others ?? [])[0] ?? "Another record";
  const isOne = aside.length === 1;
  return [
    "",
    ...otherLines(behind),
    `${count(aside.length, "thing has the name", "things have the names")} of such records. ${isOne ? "It was not compared, because the data differs, and does" : "They were not compared, because the data differs, and do"} not count as lost. Whatever may be missing for another reason counts as lost. ${others.length > 0 ? "There are two ways to go on" : "To go on"}:`,
    ...sameLines(behind, url),
    ...(others.length > 0
      ? [
          `  Or keep this data, and say for each group what is there in its place: ${self} compare --found <id> --why "${name} is there in its place, and I tried it"`,
        ]
      : []),
    ...(others.length > 0 && aside.some((one) => one.cause?.kind === "locked")
      ? ["  Flows that begin or end at such a record need the data of the record in any case."]
      : []),
    "",
  ];
}

/** What was done about the lists that a comparison moves itself. Nothing is said of them beside other data. */
function movingLines({ behind, url }: Result): string[] {
  if (!behind?.moving || behind.isOther) return [];
  const { paths, isGiven } = behind.moving;
  return [
    isGiven
      ? `${movingText(paths)} The pages were given the records of before, so whatever has come into these lists since makes no difference.`
      : `${movingText(paths)} The records of before are in ${firstsPath} where the record was made, and not here. So what has left such a list since can count as lost. Copy that file here, then: ${compareText(url)} --again`,
  ];
}

/** Everything that is open with its id, and what the report shows only the beginning of. */
function openText(
  { groups, single }: ReturnType<typeof groupsOf>,
  open: Item[],
  around: Around,
  { differences, notLooked, held }: Result,
): string {
  const part = (head: string, lines: string[]) =>
    lines.length > 0 ? [[head, ...lines].join("\n")] : [];
  return [
    ...groups.flatMap((group, at) =>
      part(`${at + 1}. ${group.id}  ${group.what}.`, [
        ...groupLines(group, open, around, open.length).map((one) => `   ${one}`),
        ...open.filter((one) => group.items.includes(one.id)).map(lineOfItem),
      ]),
    ),
    ...part("Not in a group:", single.map(lineOfItem)),
    ...part(
      "Different, and nothing is lost by it:",
      differences.map((one) => `  ${one}`),
    ),
    ...part(
      "Could not be opened:",
      notLooked.map(({ id, what, why }) => `  ${id ? `${id}  ` : ""}${what} (${why})`),
    ),
    ...part("Kept from the server:", heldText(held, Number.POSITIVE_INFINITY)),
  ].join("\n\n");
}

function report(
  root: string,
  result: Result,
  answers: Answers,
  record: Recorded,
  took: string[] = [],
): Said {
  const { there, items, differences } = result;
  const isAnswered = ({ id }: Unopened) => id !== undefined && answers[id] !== undefined;
  const notLooked = result.notLooked.filter((one) => !isAnswered(one));
  const answered = byHandIn(result.notLooked.filter(isAnswered)).length;
  const lineOf = (layer: Layer) => {
    const own = items.filter((one) => one.layer === layer);
    const many = (has: (one: Item) => boolean) => own.filter(has).length;
    const parts: [number, string][] = [
      [there[layer], layer === "flows" ? "done" : "still there"],
      [many((one) => one.state === "moved" && !answers[one.id]), "on another page now"],
      [many((one) => answers[one.id]?.how === "found"), "found by hand"],
      [many((one) => answers[one.id]?.how === "dropped"), "dropped with a reason"],
      [
        many((one) => isOpen(one, answers) && one.state !== "unseen"),
        { wiring: "lost", flows: "not possible as written", facts: "without an answer" }[layer],
      ],
      [many((one) => isOpen(one, answers) && one.state === "unseen"), "not compared"],
    ];
    const shown = parts.filter(([number], at) => number > 0 || at === 0 || at === 4);
    return `${headOf[layer]}: ${shown.map(([number, words]) => `${number} ${words}`).join(", ")}.`;
  };
  const order = (one: Item) =>
    ["flows", "wiring", "facts"].indexOf(one.layer) * 10 +
    ["gone", "elsewhere", "unseen"].indexOf(one.state);
  const open = items
    .filter((one) => isOpen(one, answers))
    .sort((one, other) => order(one) - order(other));
  const found = groupsOf(open);
  const { groups, single } = found;
  const around = aroundOf(root, record);
  const lost = open.filter((one) => one.state !== "unseen");
  const unseen = open.filter((one) => one.state === "unseen");
  const isUnpictured = result.pictured === false;
  /** Kinds of pages of which nobody has seen what the source of now makes of them. */
  const over = result.run?.over.length ?? 0;
  const code =
    lost.length > 0 ? 1 : unseen.length + notLooked.length + over > 0 || isUnpictured ? 2 : 0;
  // What has nothing in its place asks for less, so it comes first.
  const changed = result.tests
    .flatMap((one) => pairsOf(one).map((pair) => ({ path: one.path, pair })))
    .sort((one, other) => Number(/^was /.test(one.pair)) - Number(/^was /.test(other.pair)))
    .map(({ path, pair }) => `  ${path}: ${pair}`);
  const words = [
    `${result.to} as it is now, beside the record from ${result.recorded}, which is of ${result.which ?? result.from}. ${count(result.pages, "page")}, at 1440 and at 390.`,
    ...dataLines(result, record, open, lost.length > 0),
    ...movingLines(result),
    ...(result.run ? runText(result.run) : []),
    lineOf("wiring"),
    lineOf("flows"),
    lineOf("facts"),
    ...(answered > 0
      ? [`Answered by hand, because this command could not open it: ${answered}.`]
      : []),
    ...(isUnpictured
      ? [
          "Pictures: not compared. The source has changed since every kind of page was last put beside the style.",
        ]
      : []),
    ...((result.since ?? []).length > 0
      ? [
          "",
          "Changed since the record was locked:",
          ...(result.since ?? []).map((one) => `  ${one}`),
        ]
      : []),
    ...((result.ways ?? []).length > 0
      ? [
          "",
          `Done by another way than the steps in ${flowsPath} say. The same form leads to the same end now, and nothing has to be corrected:`,
          ...(result.ways ?? []).map((one) => `  ${one}`),
        ]
      : []),
    ...openLines(found, open, around, result.url),
    ...(lost.some((one) => one.layer === "wiring")
      ? [
          "A style never takes away a link, a field or what a form does. Drop one of these only when the person has said so.",
        ]
      : []),
    ...(changed.length > 0
      ? [
          "",
          `${count(result.tests.length, "file")} of tests ${result.tests.length === 1 ? "expects" : "expect"} something else than before. Name to the person each that asks for less now:`,
          ...changed.slice(0, 6),
          ...(changed.length > 6 ? [`  and ${changed.length - 6} more: ${testsPath}`] : []),
        ]
      : []),
    ...(differences.length > 0
      ? [
          "",
          `Different, and nothing is lost by it: ${differences.slice(0, 6).join("; ")}${differences.length > 6 ? ` and ${differences.length - 6} more in ${openPath}` : ""}.`,
        ]
      : []),
    ...(result.back.length > 0
      ? [
          "",
          `An earlier change had left this out, and it is there again: ${result.back.join("; ")}.`,
        ]
      : []),
    ...(result.still.length > 0
      ? [
          "",
          `An earlier change left this out, and it is still not there: ${result.still.slice(0, 5).join("; ")}${result.still.length > 5 ? ` and ${result.still.length - 5} more` : ""}.`,
        ]
      : []),
    ...unopenedLines(notLooked),
    ...(result.unseen.length > 0
      ? [
          "",
          `Not in the record, and so not compared: ${result.unseen
            .slice(0, 5)
            .map((one) => one.what)
            .join(
              "; ",
            )}${result.unseen.length > 5 ? ` and ${result.unseen.length - 5} more, in ${recordPath} under "notLooked"` : ""}. Try these by hand.`,
        ]
      : []),
    ...(heldText(result.held).length > 0 ? ["", ...heldText(result.held, 8)] : []),
    "",
    `Pictures from before and after: ${paths.out}/before, ${paths.out}/after. Names that are not where they were, for a search: ${namesPath} (${result.names}).`,
    ...took,
    "",
    ...nextOf({
      groups,
      single,
      open,
      isUnpictured,
      notLooked,
      over,
      url: result.url,
    }),
  ].join("\n");
  write(root, openPath, `${openText(found, open, around, { ...result, notLooked })}\n`);
  return { words, code, data: { ...result, answers, groups } };
}

/** No answer stands in for a flow. */
const isOfFlows = (kind: Group["kind"]) => kind === "renamed" || kind === "locked";

/** The command that compares again, only the pages of a group when these are few. */
const compareText = (url: string | undefined, pages: string[] = []) =>
  [`${self} compare`, ...(pages.length <= 3 ? pages : []), ...(url ? ["--url", url] : [])].join(
    " ",
  );

/** What is open: the largest groups with all that is known of them, then the others, then what is in none. */
function openLines(
  { groups, single }: ReturnType<typeof groupsOf>,
  open: Item[],
  around: Around,
  url: string | undefined,
): string[] {
  if (open.length === 0) return [];
  const head = (one: Group, at: number) => `${at + 1}. ${one.id}  ${one.what}.`;
  const inGroups = open.length - single.length;
  const rest = groups.slice(most.whole);
  const hidden = Math.max(0, rest.length - most.named) + Math.max(0, single.length - most.single);
  return [
    "",
    groups.length > 0
      ? `${count(open.length, "thing is", "things are")} open. ${inGroups === open.length ? "All" : inGroups} of them are in ${count(groups.length, "group")}, and what is in one group has one cause or one place. The largest comes first:`
      : `${count(open.length, "thing is", "things are")} open:`,
    ...groups
      .slice(0, most.whole)
      .flatMap((one, at) => [
        "",
        head(one, at),
        ...groupLines(one, open, around).map((line) => `   ${line}`),
        isUnseen(one.kind) && !isOfFlows(one.kind)
          ? `   Then: ${self} compare --found ${one.id} --why "${one.kind === "data" ? "what stands there instead" : "how you tried it"}"`
          : isOfFlows(one.kind)
            ? `   Then: ${compareText(url)}`
            : `   Then: build, and ${compareText(url, one.pages)}`,
      ]),
    ...(rest.length > 0
      ? [
          "",
          "The groups after these:",
          ...rest.slice(0, most.named).map((one, at) => head(one, at + most.whole)),
        ]
      : []),
    ...(single.length > 0
      ? [
          "",
          ...(groups.length > 0 ? ["In no group, so each has to be looked at by itself:"] : []),
          ...single.slice(0, most.single).map(lineOfItem),
        ]
      : []),
    ...(hidden > 0 || rest.length > 0
      ? [
          "",
          `${hidden > 0 ? `${hidden} more, and everything` : "Everything"} that is open with its id: ${openPath}`,
        ]
      : []),
  ];
}

/** Some of these, and how many more there are. */
const someOf = (all: string[], most = 8) =>
  all.length > most ? `${all.slice(0, most).join(", ")} and ${all.length - most} more` : list(all);

/** "2026-12-29 06:41", on the clock of whoever reads it. */
const timeText = (on: string) => {
  const one = new Date(on);
  const two = (number: number) => String(number).padStart(2, "0");
  return `${one.getFullYear()}-${two(one.getMonth() + 1)}-${two(one.getDate())} ${two(one.getHours())}:${two(one.getMinutes())}`;
};

/** Which pages were opened now and which were not, so that nobody takes an earlier result for one of now. */
export function runText({
  opened,
  files,
  all,
  over,
  waiting,
  since,
  kinds,
}: Run & { kinds: number }) {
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
          "Changed since the comparison before, with the pages on which it has an effect:",
          ...changed.slice(0, 10),
          ...(changed.length > 10 ? [`  and ${changed.length - 10} more files`] : []),
        ]
      : []),
    `Not opened now: ${kindsText(stay)}. What is said of them was seen at ${timeText(since)}${stay > 1 ? " or later" : ""}${over.length > 0 ? `, and the source has changed since for ${over.length === stay ? "all" : over.length} of them` : ""}.`,
    ...(waiting.length > 0
      ? [
          `Of these a changed file has an effect on ${someOf(waiting)}. They are out of date: ${self} compare`,
        ]
      : []),
  ];
}

/** What to do now, as the last lines, because those are read. */
function nextOf({
  groups,
  single,
  open,
  isUnpictured,
  notLooked,
  over,
  url,
}: {
  groups: Group[];
  single: Item[];
  open: Item[];
  isUnpictured: boolean;
  notLooked: Unopened[];
  over: number;
  url: string | undefined;
}): string[] {
  const flows = open.some((one) => one.layer === "flows");
  const others = open.some((one) => one.layer !== "flows");
  const [group] = groups;
  const [one] = single;
  const byHand = byHandIn(notLooked);
  const left = [
    ...(groups.length > 0 ? [count(groups.length, "group")] : []),
    ...(single.length > 0
      ? [count(single.length, groups.length > 0 ? "single thing" : "thing")]
      : []),
  ];
  const kind = group?.kind ?? one?.cause?.kind;
  const isByHand = group ? isUnseen(group.kind) : one?.state === "unseen";
  const first =
    kind === "locked"
      ? "Put the data of the record behind the application"
      : kind === "renamed"
        ? `Write the names of records that are there into the steps in ${flowsPath}`
        : isByHand
          ? "Look at it by hand in both interfaces and answer it"
          : "Bring it back in the source and build";
  return [
    ...(open.length > 0
      ? [
          `Not finished: ${list(left)} ${groups.length + single.length === 1 ? "is" : "are"} open. The change is done when each is back or has an answer, and this command ends with 0.`,
        ]
      : []),
    ...(others
      ? [
          "What is there in another form gets an answer once you have seen it, and is not asked again. The id of a group answers for everything in it, so look at all of it first:",
          `  ${self} compare --found <id> --why "where it is now, and how you tried it"`,
          `  ${self} compare --drop <id> --why "the reason, which the next change of style will read"`,
        ]
      : []),
    ...(flows
      ? [
          `A flow has no other answer than that it can be done. When the way is another one now, correct its "steps" in ${flowsPath}, not its "end".`,
        ]
      : []),
    ...(open.length > 0
      ? [
          `Next: ${group ? `group 1, ${group.id}` : one?.id}. ${first}. Then compare once more, and go on with what is first then:`,
          `  ${compareText(url, group?.pages ?? [])}`,
        ]
      : []),
    ...(open.length === 0 && isUnpictured
      ? [`Next: ${self} look. Then once more: ${self} compare`]
      : []),
    ...(open.length === 0 && !isUnpictured && over > 0
      ? [
          `Nothing is open. ${count(over, "kind of page was", "kinds of pages were")} not opened since the source has changed, so this is not the last word. Compare all of them once: ${self} compare --again`,
        ]
      : []),
    ...(open.length === 0 && !isUnpictured && over === 0
      ? [
          ...(byHand.length > 0
            ? [
                `Not finished. Nothing is lost as far as it was seen, but ${count(byHand.length, "thing")} could not be opened. This command ends with 0 when ${byHand.length > 1 ? "each" : "it"} has an answer.`,
                `Next: ${byHand[0]?.id}. Open it by hand, and see whether everything is there that was there before. Then:`,
                answerText(byHand[0]?.id),
              ]
            : []),
          ...(notLooked.some((one) => !one.id)
            ? [
                `${byHand.length > 0 ? "What else" : "Nothing is lost as far as it was seen. What"} could not be opened is not compared: try it by hand, and say so.`,
              ]
            : []),
          ...(notLooked.length === 0
            ? [`Everything has an answer. Next: ${self} check, and the tests of the project.`]
            : []),
        ]
      : []),
  ];
}

/** Each expectation that is gone, beside the one that stands in its place now. */
function pairsOf({ gone, now }: Relaxed): string[] {
  const left = [...now];
  const wordsOf = (one: string) => new Set(one.match(/\w{3,}/g) ?? []);
  const pairs = gone.map((one) => {
    const words = wordsOf(one);
    const near = left
      .map((it) => ({ it, same: [...wordsOf(it)].filter((word) => words.has(word)).length }))
      .sort((a, b) => b.same - a.same)[0];
    if (!near || near.same < 4) return `gone: ${short(one, 130)}`;
    left.splice(left.indexOf(near.it), 1);
    return `was ${short(one, 110)}, is ${short(near.it, 110)}`;
  });
  return [...pairs, ...left.filter((one) => /^(test|it|describe)\./.test(one))];
}

const testsText = (tests: Relaxed[]) =>
  tests
    .map(({ path, gone, now }) =>
      [path, ...gone.map((one) => `- ${one}`), ...now.map((one) => `+ ${one}`)].join("\n"),
    )
    .join("\n\n");
