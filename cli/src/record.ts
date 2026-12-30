import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { sha256 } from "./archive.ts";
import {
  askFor,
  type DataKept,
  firstsPath,
  keepText,
  type List,
  listsIn,
  listsKept,
  textsOf,
  withTexts,
} from "./behind.ts";
import { type Census, takeCensus } from "./census.ts";
import { compareAll, doubtOf, type Item, isAnything } from "./compare.ts";
import { content } from "./content.ts";
import { type Expected, expectedOf } from "./expected.ts";
import { type Explored, explore, type NotLooked, workers } from "./explore.ts";
import { inTurn, spotsByWords } from "./facts.ts";
import { escaped, keyOf, readJson } from "./files.ts";
import { dataNow, FirstAnswers, readFirsts, writeFirsts } from "./firsts.ts";
import {
  type Before,
  devicesOf,
  draftOf,
  type Flow,
  type FlowsFile,
  flowsPath,
  mustBeWhole,
  readFlows,
  sumOf,
  type Walked,
  walk,
  writeFlows,
} from "./flows.ts";
import {
  type Gathered,
  heavyText,
  isLate,
  type Place,
  reopen,
  running,
  type Submit,
  trySubmit,
} from "./gather.ts";
import { type Held, heldText, together } from "./held.ts";
import { gatheredHere } from "./kept.ts";
import { stylesOf } from "./plan.ts";
import { Work } from "./progress.ts";
import { folder, keptInVain, paths, readProject, self, write, writeIgnore } from "./project.ts";
import { count, list, UserError } from "./say.ts";
import {
  namesOf,
  type Recorded,
  type Summary,
  shapeIn,
  shapesIn,
  summaryOf,
  targetOf,
} from "./summary.ts";
import { desktop, phone } from "./visit.ts";
import {
  begunText,
  change,
  type Drawn,
  drawnWith,
  mustBeOld,
  ownInterface,
  whichOf,
  whichText,
} from "./which.ts";

export const recordPath = `${paths.record}/record.json`;

interface Locked {
  /** The SHA-256 of what follows, as it was written. */
  sum: string;
  record: Recorded;
}

const sumOfRecord = (record: Recorded) => sha256(Buffer.from(JSON.stringify(record)));

/** The record, when nobody has changed it since it was made. */
export function readRecord(root: string): Recorded {
  if (!existsSync(join(root, recordPath)))
    throw new UserError(
      `There is no record of the interface before the change. While the old interface is still there: ${self} record. When it is only in Git, check that commit out into another folder, make the record there, and copy ${paths.record} here, and ${firstsPath} when it is there.`,
    );
  const { sum, record } = readJson<Locked>(join(root, recordPath));
  if (sum !== sumOfRecord(record))
    throw new UserError(
      `${recordPath} was changed after it was made, so it proves nothing any more. Take it back from Git.`,
    );
  // An earlier version of the command did not tell what a press does from what filling in does.
  for (const { effect, shape } of record.submits)
    if (effect) {
      effect.typing ??= { sends: [], keeps: [] };
      effect.moves ??= effect.goes !== shape;
    }
  for (const one of record.submits) one.width ??= desktop.width;
  return record;
}

export interface RecordWishes {
  url?: string | undefined;
  again?: boolean | undefined;
  most?: number | undefined;
  /** The record is made although some pages are drawn with the new style already. */
  begun?: boolean | undefined;
}

export interface Said {
  words: string;
  code: number;
  data?: unknown;
}

/**
 * An application that runs, with somebody who is signed in, and nothing looked at yet. It gives back what was done
 * with it, and what was kept from the server meanwhile. Its pages are given `answers` in place of what is there now.
 */
export const entered = <Result>(
  root: string,
  url: string | undefined,
  work: (enter: Explored["enter"], below: string, start: string) => Promise<Result>,
  answers?: FirstAnswers,
): Promise<{ done: Result; held: Held }> => {
  const project = readProject(root);
  return running(root, url, project, async (browser, at) => {
    const { enter, notLooked, held } = await explore({
      browser,
      url: at.url,
      routes: [],
      only: [],
      ...(project.signIn && { signIn: project.signIn }),
      ...(project.reads && { reads: project.reads }),
      ...(project.writes && { writes: project.writes }),
      answers,
      look: async () => undefined,
    });
    if (notLooked[0]) throw new UserError(`${notLooked[0].what}: ${notLooked[0].why}`);
    const done = await work(enter, new URL(at.url).pathname.replace(/\/$/, ""), at.url);
    return { done, held: held() };
  });
};

export async function walkAll(
  enter: Explored["enter"],
  below: string,
  { flows, send = false }: FlowsFile,
  { without = 0, before = [], work }: { without?: number; before?: Before[]; work?: Work } = {},
): Promise<Walked[]> {
  const walked: Walked[] = [];
  const all = flows.flatMap((flow) => devicesOf(flow).map((device) => ({ flow, device })));
  const isDone = work?.countdown("Flows at a width", all.length);
  // Where something is sent, one can change what the next one finds on the server, so they go one after the other.
  await inTurn([...all.entries()], send ? 1 : workers, async ([at, { flow, device }]) => {
    const own = before.find((one) => one.goal === flow.goal && one.width === device.width);
    walked[at] = await walk(enter, flow, device, below, { send, without, before: own });
    isDone?.();
  });
  return walked;
}

/** Takes something out of a page and keeps it out, also when the page is drawn again. */
const without = (page: Page, what: { links?: string[]; field?: string }) =>
  page.evaluate(({ links, field }) => {
    const hide = (one: Element | null | undefined) =>
      (one as HTMLElement | undefined)?.style.setProperty("display", "none", "important");
    const work = () => {
      for (const one of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
        const { pathname, search } = new URL(one.href);
        if (links?.some((it) => one.href === it || `${pathname}${search}`.endsWith(it))) hide(one);
      }
      if (field)
        for (const one of document.querySelectorAll<HTMLElement>("label, legend, [aria-label]")) {
          const said = one.getAttribute("aria-label") ?? one.textContent ?? "";
          if (
            said
              .replace(/\s+/g, " ")
              .trim()
              .replace(/\s*\*$/, "") !== field
          )
            continue;
          if (one instanceof HTMLLabelElement) {
            hide(one.control);
            hide(document.querySelector(`[aria-labelledby~="${one.id || "-"}"]`));
          } else hide(one.matches("legend") ? one.parentElement : one);
          hide(one);
        }
    };
    work();
    if (links || field)
      new MutationObserver(work).observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
  }, what);

interface Proof {
  /** What was broken on purpose, and noticed. */
  proof: string[];
  /** What was broken and looked the same, or could not be broken. The record cannot speak for it. */
  unproven: NotLooked[];
  /** The same for the buttons of forms. */
  unsure: Map<Submit, string>;
}

/**
 * Breaks a link, a field and the button of every form in the pages as they run, one at a time, and compares. What
 * is not noticed now would not be noticed later either, and that is said of it and of nothing else.
 */
async function prove(
  enter: Explored["enter"],
  gathered: Gathered,
  record: Recorded,
  work: Work,
): Promise<Proof> {
  const proof: string[] = [];
  const unproven: NotLooked[] = [];
  const unsure: Proof["unsure"] = new Map();
  const isNoticed = (changed: Gathered, is: (one: Item) => boolean) =>
    compareAll(record, summaryOf(changed), record.flows).items.some(
      (one) => one.layer === "wiring" && one.state === "gone" && is(one),
    );
  /** Says that it was noticed, or calls `lost` with the reason why nobody can rely on it. */
  const attempt = async (
    done: string,
    lost: (why: string) => void,
    work: () => Promise<boolean | string>,
  ) => {
    const noticed = await work().catch((error: Error) => error.message.split("\n")[0] ?? "");
    if (noticed === true) proof.push(done);
    else
      lost(
        noticed === false
          ? `this was tried when the record was made, and nothing that the command can see was different: ${done}`
          : `whether a loss would be noticed could not be tried (${noticed})`,
      );
  };
  const recount = async (
    has: (one: Place) => boolean,
    what: Parameters<typeof without>[1],
  ): Promise<Place[]> => {
    const places: Place[] = [];
    for (const place of gathered.places) {
      if (!has(place)) {
        places.push(place);
        continue;
      }
      const device = place.width === phone.width ? phone : desktop;
      const opened = await reopen(enter, place, device);
      try {
        await without(opened.page, what);
        const census: Census = await opened.page.evaluate(takeCensus, []);
        places.push({ ...place, census });
      } finally {
        await opened.close();
      }
    }
    return places;
  };

  // The link that is in the fewest places, so that few pages have to be opened.
  const known = [...new Set(Object.values(gathered.shapes))];
  const target = (to: string) => targetOf(to, gathered.shapes, known);
  const reached = new Set(gathered.reached.map((one) => target(one.to)));
  const holding = (one: Place, wanted: string) =>
    one.census.links.some((it) => target(it.to) === wanted);
  const links = Object.keys(record.links)
    .filter((one) => !reached.has(one) && one !== "/")
    .map((one) => ({ one, places: gathered.places.filter((it) => holding(it, one)) }))
    .filter(({ places }) => places.length > 0)
    .sort((one, other) => one.places.length - other.places.length);
  if (links[0]) {
    const { one } = links[0];
    const all = gathered.places.flatMap((it) => it.census.links.map((link) => link.to));
    const wanted = new RegExp(`^Nothing leads to ${escaped(one)} `);
    await attempt(
      `the links to ${one} were taken away`,
      (why) => unproven.push({ what: `whether something leads to ${one}`, why }),
      async () => {
        const places = await recount((it) => holding(it, one), {
          links: [...new Set(all.filter((to) => target(to) === one))],
        });
        return isNoticed({ ...gathered, places }, ({ what }) => wanted.test(what));
      },
    );
  }

  const forms = gathered.places
    .flatMap((place) => place.census.forms.map((form, at) => ({ form, at, place })))
    .map(({ form, at, place }) => ({
      form,
      place,
      fields: place.census.fields.filter((one) => one.form === at),
      in: gathered.places.filter((one) =>
        one.census.forms.some(
          (it) => it.title === form.title && it.submit?.name === form.submit?.name,
        ),
      ),
    }))
    .filter(({ form, fields }) => form.submit && fields.length > 1)
    .sort((one, other) => one.in.length - other.in.length);
  if (forms[0]) {
    const { form, fields, in: places } = forms[0];
    const field = fields.find((one) => /^(text|email|tel|number)$/.test(one.kind)) ?? fields[0];
    const label = field?.label ?? "";
    const wanted = new RegExp(`^The field "${escaped(label)}" is not in `);
    await attempt(
      `the field "${label}" of "${form.title}" was taken away`,
      (why) => unproven.push({ what: `whether "${form.title}" has the field "${label}"`, why }),
      async () =>
        isNoticed(
          {
            ...gathered,
            places: await recount((one) => places.includes(one), { field: label }),
          },
          ({ what }) => wanted.test(what),
        ),
    );
  }

  const shapeOf = (address: string) => gathered.shapes[address] ?? address;
  const keysOf = ({ chain }: Pick<Submit, "chain">) =>
    chain.map(({ key, number }) => `${key} ${number ?? 1}`).join();
  /** Tries it with a button that does nothing. Nothing is said when that came too late and can be tried again. */
  const withDead = async (submit: Submit, isLast: boolean) => {
    const { title, button, shape } = submit;
    const place = gathered.places.find(
      (one) =>
        one.width === submit.width &&
        one.address === submit.address &&
        keysOf(one) === keysOf(submit),
    );
    const isOfTitle = place?.census.forms.map((one) => one.title === title) ?? [];
    const named = place?.census.forms.findIndex(
      (one, at) => isOfTitle[at] && one.submit?.name === button,
    );
    // The button of some forms is only there when something was changed.
    const at =
      named === -1
        ? place?.census.forms.findIndex((one, at) => isOfTitle[at] && !one.submit)
        : named;
    let isTooLate = false;
    await attempt(
      `"${button}" of "${title}" did nothing`,
      (why) => {
        isTooLate = !isLast && isLate(why);
        if (!isTooLate) unsure.set(submit, why);
      },
      async () => {
        if (!place || at === undefined || at < 0) return "its form was not found again";
        const dead = await trySubmit(enter, place, at, { sent: [], shapeOf, isDead: true });
        if (!dead) return "its form was not there any more";
        if (dead.why) return dead.why;
        const submits = gathered.submits.map((one) => (one === submit ? dead : one));
        return isNoticed(
          { ...gathered, submits },
          ({ what, where }) =>
            what.startsWith(`"${button}" of "${title}" `) &&
            where.includes(`${shape} ${submit.width}`),
        );
      },
    );
    return isTooLate;
  };
  const late: Submit[] = [];
  const submits = gathered.submits.filter(isAnything);
  const isDone = work.countdown("Forms whose button did nothing", submits.length);
  await inTurn(submits, workers, async (submit) => {
    if (await withDead(submit, false)) late.push(submit);
    isDone();
  });
  for (const submit of late) await withDead(submit, true);
  const isOfForm = (one: string) => Number(one.endsWith(" did nothing"));
  proof.sort((one, other) => isOfForm(one) - isOfForm(other) || one.localeCompare(other));
  return { proof, unproven, unsure };
}

/** Choices of forms whose options could not all be chosen, together where the reason is the same. */
function untriedIn({ forms }: Summary): NotLooked[] {
  const byWhy = new Map<string, string[]>();
  for (const { title, untried = [] } of forms)
    for (const { label, why } of untried)
      byWhy.set(why, [...(byWhy.get(why) ?? []), `${label ? `"${label}" in ` : ""}"${title}"`]);
  return [...byWhy].map(([why, names]) => ({
    what: `which fields come with the options of ${list(names.slice(0, 8))}${names.length > 8 ? ` and ${names.length - 8} more` : ""}`,
    why,
  }));
}

const flowText = ({ goal, width, why }: Pick<Walked, "goal" | "width" | "why">) =>
  `  "${goal}" at ${width}: ${why}`;

/** Which flows can be done, and which of them reach their end without their last step too. */
async function tryFlows(enter: Explored["enter"], below: string, file: FlowsFile, work: Work) {
  const walked = await walkAll(enter, below, file, { work });
  const isDone = (flow: Flow) =>
    walked.every((one) => one.goal !== flow.goal || one.why === undefined);
  // A flow whose end is there without its last step would be passed by an interface that has lost it.
  const done = { ...file, flows: file.flows.filter(isDone) };
  const short = (await walkAll(enter, below, done, { without: 1, work })).filter((one) => !one.why);
  return { walked, short };
}

/**
 * What was wrong with a flow at one width says nothing of the other. Of a draft the width that works is kept, because
 * nobody has written it by hand.
 */
function worksOf(
  flows: Flow[],
  { walked, short }: Pick<Awaited<ReturnType<typeof tryFlows>>, "walked" | "short">,
  isDraft: boolean,
): Flow[] {
  const isGood = (goal: string, width: number) =>
    walked.some((one) => one.goal === goal && one.width === width && !one.why) &&
    !short.some((one) => one.goal === goal && one.width === width);
  return flows.flatMap((flow) => {
    const good = devicesOf(flow).filter((one) => isGood(flow.goal, one.width));
    if (good.length === devicesOf(flow).length) return [flow];
    if (!isDraft || good.length === 0) return [];
    return [{ ...flow, only: good[0]?.phone ? ("phone" as const) : ("desktop" as const) }];
  });
}

/** Says what is wrong with flows that are not in the record, and what to do about it. */
function wrongText({ walked, short }: Awaited<ReturnType<typeof tryFlows>>): string[] {
  const failed = walked.filter((one) => one.why);
  return [
    ...(failed.length > 0
      ? ["These cannot be done in the interface as it is now:", ...failed.map(flowText)]
      : []),
    ...(failed.some((one) => one.why?.includes("Kept from the server"))
      ? [
          `  What would change something on the server does not get there, so a flow can end with the request: "sends". When the data behind the application is only for trying, write "send": true at the top of ${flowsPath}, and it is let through.`,
        ]
      : []),
    ...(short.length > 0
      ? [
          "These reach their end without their last step, so they would not notice when it is lost. Give each an end that is so only afterwards:",
          ...short.map((one) => {
            const whole = walked.find((it) => it.goal === one.goal && it.width === one.width);
            const only = (whole?.texts ?? [])
              .filter((it) => /\p{L}{3}/u.test(it) && !one.texts?.includes(it))
              .slice(0, 4);
            return `  "${one.goal}" at ${one.width}${only.length > 0 ? `. Only after its last step one can read: ${only.map((it) => `"${it}"`).join(", ")}` : ""}`;
          }),
        ]
      : []),
  ];
}

/** How a flow is written, for whoever adds the first one. */
const flowHelp = [
  '  "goal"   what somebody wants, in their words',
  '  "start"  an address, such as "/orders"',
  '  "steps"  names of what is pressed, { "fill": "Weight", "with": "4" } for a field of any kind, or { "key": "Enter" }',
  '  "end"    what is true afterwards, of the data and not of how a page shows it: "at" an address (/orders/:one is any order), "reads" and "gone" words, "sends" requests such as "POST /api/orders", "keeps" names in the storage of the browser',
  '  "onPhone" other steps at 390, or "only": "desktop"',
];

/** What the pages of a project are drawn with now, for `mustBeOld` and `whichOf`. */
const prefixesOf = (root: string) => {
  const { to, from } = change(root);
  return [to, from].flatMap((one) => one?.manifest.prefix ?? []);
};

/**
 * Goes through flows that somebody has written since the record was made, and puts them into it. The rest of the
 * record stays as it is, so this takes a minute and not a quarter of an hour.
 */
async function addFlows(root: string, wishes: RecordWishes, record: Recorded): Promise<Said> {
  const file = readFlows(root);
  if (!file) throw new UserError(`${flowsPath} is gone. Take it back from Git.`);
  mustBeWhole(file);
  const known = new Map(record.flows.map((one) => [one.goal, one.sum]));
  const fresh = file.flows.filter((one) => known.get(one.goal) !== sumOf(one));
  const gone = [...known.keys()].filter((goal) => !file.flows.some((one) => one.goal === goal));
  const goneText = gone.length
    ? [
        `The record has ${gone.map((one) => `"${one}"`).join(", ")}, and ${flowsPath} has not. Take ${gone.length > 1 ? "them" : "it"} back from Git: livery compare needs every flow of the record.`,
      ]
    : [];
  const there = `The record is locked since ${record.on}. It is of ${whichText(record.which ?? { name: record.from })}.`;
  if (fresh.length === 0)
    return {
      words: [
        `${there} Every flow of ${flowsPath} is in it, so nothing was done.`,
        ...goneText,
        `The pages may be changed. Afterwards: ${self} compare`,
        `Only while the old interface is still there, a new record can take its place: ${self} record --again`,
      ].join("\n"),
      code: gone.length > 0 ? 1 : 0,
    };
  const work = new Work(["flows"]);
  work.begin("flows");
  const { to } = change(root);
  /** The new style, when the interface of the record was not drawn with it. */
  const style =
    record.which?.beside?.pages === 0 && !record.from.startsWith(to?.manifest.name ?? "")
      ? to?.manifest
      : undefined;
  let lists: List[] = [];
  const firsts = readFirsts(root, record.data?.moving);
  const walkFresh = async (enter: Explored["enter"], below: string, at: string) => {
    for (const start of style ? new Set(fresh.map((one) => one.start)) : []) {
      const opened = await enter(start, desktop);
      const drawn = await opened.page.evaluate(drawnWith, [style?.prefix ?? ""]);
      await opened.close();
      if (drawn.length > 0)
        throw new UserError(
          `${start} is drawn with ${style?.name} now, so nobody can see whether the old interface could do this: ${fresh.map((one) => `"${one.goal}"`).join(", ")}. The record was not changed. Name the address at which the old interface still runs: ${self} record --url <address>. Or take these flows out of ${flowsPath}.`,
        );
    }
    if (record.data) {
      // The flows can name records that nothing else names.
      const asks = record.data.lists.map((one) => one.ask);
      const now = dataNow(record.data, await askFor(enter, at, asks), firsts);
      lists = now.lists;
      if (!now.firsts) firsts?.only([]);
    }
    return tryFlows(enter, below, { ...file, flows: fresh }, work);
  };
  const { done } = await entered(root, wishes.url, walkFresh, firsts).finally(() => work.end());
  const works = worksOf(fresh, done, false);
  const isAdded = (goal: string) => works.some((one) => one.goal === goal);
  if (works.length > 0) {
    const flows = [
      ...record.flows.filter((one) => !isAdded(one.goal)),
      ...walkedIn(works, done.walked),
    ];
    const { data } = record;
    lock(root, {
      ...record,
      ...(data && {
        data: { ...data, lists: withTexts(data.lists, lists, textsOf(record, works)) },
      }),
      flows,
    });
  }
  const wrong = wrongText(done);
  return {
    words: [
      there,
      works.length > 0
        ? `Added to it: ${works.map((one) => `"${one.goal}"`).join(", ")}. It has ${count(file.flows.length - (fresh.length - works.length), "flow")} now.`
        : "Nothing was added to it.",
      ...work.words,
      ...goneText,
      ...(wrong.length > 0
        ? [
            "",
            `Not in the record, ${count(fresh.length - works.length, "flow")}. The rest of it is locked all the same.`,
            ...wrong,
            "",
            `Correct them in ${flowsPath} while the old interface is still there, then: ${self} record. Or take them out.`,
          ]
        : [
            "",
            ...(record.data ? [keepText(record.data)] : []),
            `Commit ${folder}. The pages may be changed. Afterwards: ${self} compare`,
          ]),
    ].join("\n"),
    code: wrong.length + gone.length > 0 ? 1 : 0,
    data: done.walked.map(({ texts: _, ...one }) => one),
  };
}

const lock = (root: string, record: Recorded) =>
  write(root, recordPath, `${JSON.stringify({ sum: sumOfRecord(record), record }, null, 1)}\n`);

/** Writes down what the interface does before it is changed. */
export async function record(root: string, wishes: RecordWishes): Promise<Said> {
  writeIgnore(root);
  const kept = existsSync(join(root, recordPath)) ? readRecord(root) : undefined;
  if (kept && !wishes.again) return addFlows(root, wishes, kept);
  const written = readFlows(root);
  if (written) mustBeWhole(written);
  const begun = begunText(root);
  if (begun) console.error(begun);
  const { source } = stylesOf(root);
  const before = keyOf(root, source);
  const work = new Work(["pages", "forms", "data", "flows", "losses"], { root, as: "before" });
  const isOld = (pages: Drawn[]) => {
    if (!wishes.begun) mustBeOld(root, pages, kept !== undefined);
  };
  const { gathered } = await gatheredHere(root, wishes, "before", {
    prefixes: prefixesOf(root),
    opened: isOld,
    work,
    answers: new FirstAnswers(),
  });
  const pages = gathered.places.filter((one) => one.kind === "page" && one.width === desktop.width);
  // What was gathered can have been kept from an earlier run.
  isOld(pages);
  const summary: Summary = summaryOf(gathered);
  const isDraft = !written;
  const file = written ?? draftOf(gathered);
  /** The lists that have moved since the first page was opened are given to the pages as they were from now on. */
  const firsts = new FirstAnswers(gathered.asked.first, []);
  const tryAll = async (enter: Explored["enter"], below: string, start: string) => {
    work.begin("flows");
    const now = await askFor(enter, start, [...gathered.asked.lists, ...firsts.asks]);
    firsts.only(firsts.movedSince(now));
    const tried = await tryFlows(enter, below, file, work);
    const flows = worksOf(file.flows, tried, isDraft);
    work.begin("losses");
    const made = recordedOf(root, gathered, summary, flows, tried.walked);
    const proof = await prove(enter, gathered, made, work);
    // What a flow has put into a list is there for every page that is opened later.
    if (file.send)
      firsts.only([
        ...firsts.moving,
        ...firsts.movedSince(await askFor(enter, start, firsts.asks)),
      ]);
    const stay = gathered.asked.lists.filter((one) => !firsts.isMoving(one));
    const lists = [...stay.flatMap((ask) => listsIn(ask, now.get(ask))), ...firsts.lists];
    const data = {
      from: start,
      lists: listsKept(lists, textsOf(made, flows)),
      modules: gathered.asked.modules,
    };
    return { ...tried, flows, data, ...proof };
  };
  const { done, held } = await entered(root, wishes.url, tryAll, firsts);
  work.end({ isWhole: true });
  const { flows, unproven, unsure, proof } = done;
  const moving = writeFirsts(root, firsts);
  const data: DataKept = { ...done.data, ...(moving && { moving }) };
  const { walked } = done;
  // Of a draft only what works is kept. What somebody has written stays, to be corrected.
  if (isDraft) writeFlows(root, { ...file, flows });
  const seen: Gathered = {
    ...gathered,
    submits: gathered.submits.map((one) => {
      const why = unsure.get(one);
      return why ? { ...one, unproven: why } : one;
    }),
    notLooked: [...unproven, ...untriedIn(summary), ...gathered.notLooked],
    held: together([gathered.held, held]),
  };
  const which = whichOf(root, pages);
  const made: Recorded = {
    ...recordedOf(root, seen, summaryOf(seen), flows, walked, proof),
    from: which.name,
    which,
    data,
    ...(kept && {
      earlier: [...(kept.earlier ?? []), { on: kept.on, from: kept.which?.name ?? kept.from }],
    }),
  };
  lock(root, made);
  const doubts = made.submits.flatMap((one) => {
    const why = doubtOf(one);
    return why
      ? [{ what: `what "${one.button}" of "${one.title}" on ${one.shape} does`, why }]
      : [];
  });
  /** Pages on which nobody could tell of some fields, with these fields. */
  const untold = new Map<string, Set<string>>();
  for (const { name, unsure } of made.facts.facts)
    for (const one of shapesIn(unsure)) untold.set(one, (untold.get(one) ?? new Set()).add(name));
  const notTold = [...untold].map(([shape, names]) => ({
    what: `whether ${shape} shows ${list([...names])}`,
    why: "the page is another one each time, or breaks when this is changed",
  }));
  const blind = shapesIn([...spotsByWords(made.facts)]);
  const isBlind = (one: Summary["values"][number]) => blind.includes(shapeIn(one.on));
  const wordsKept = count(
    made.values.filter(isBlind).length,
    "column and term",
    "columns and terms",
  );
  const notLooked = [...doubts, ...notTold, ...made.notLooked];
  const shown = made.facts.facts.filter((one) => one.words.length + one.looks.length > 0).length;
  const states = gathered.places.filter((one) => one.kind !== "page").length;
  const wrong = isDraft ? [] : wrongText(done);
  const notWorking = file.flows.filter((one) => !flows.some((it) => it.goal === one.goal));
  const after = keyOf(root, source);
  return {
    words: [
      `The record is made, and locked: ${recordPath}. It is of ${whichText(which)}.`,
      `${count(gathered.pages.length, "page")} and ${count(states, "state")} of them were opened, at 1440 and at 390, ${gathered.how}.`,
      ...(which.beside === undefined && change(root).to && which.name !== ownInterface
        ? [
            `Every page is drawn with ${which.name}. What the project had before that is not in this record.`,
          ]
        : []),
      ...(begun ? [begun] : []),
      ...(before !== after
        ? [
            `The source was changed while the record was made. When the application runs from the source, a part of the record can be of new pages. Then take the changes back, and once more: ${self} record --again`,
          ]
        : []),
      `  Wiring  ${count(Object.keys(made.links).length, "place")} to which something leads, ${count(
        made.forms.reduce((all, one) => all + one.fields.length, 0),
        "field",
      )}, ${count(made.submits.length - doubts.length, "form")} sent`,
      `  Flows   ${flows.length}${isDraft ? ", drafted from the forms and the longest list" : ""}`,
      `  Facts   ${shown > 0 ? `${count(shown, "field")} of the data, each with the pages that show it${blind.length > 0 ? `, and on ${count(blind.length, "page")} without data the words of ${wordsKept}` : ""}` : `the words of ${wordsKept}, because the data itself could not be reached`}`,
      ...work.words,
      ...heavyText(gathered),
      ...(proof.length > 0
        ? [
            "",
            "To see whether it notices a loss, this was tried, and each time it did:",
            ...(flows.length > 0 ? ["  every flow was tried without its last step"] : []),
            ...proof.filter((one) => !one.endsWith(" did nothing")).map((one) => `  ${one}`),
            ...(proof.some((one) => one.endsWith(" did nothing"))
              ? [
                  `  the buttons of ${count(proof.filter((one) => one.endsWith(" did nothing")).length, "form")} did nothing. Their names are in the record, under "proof"`,
                ]
              : []),
          ]
        : []),
      ...(notLooked.length > 0
        ? [
            "",
            `Not in the record, ${count(notLooked.length, "thing")}. Everything else is. Look at these by yourself before and after the change, or write a state for a place into ${paths.project}:`,
            ...notLooked.map((one) => `  ${one.what}: ${one.why}`),
          ]
        : []),
      ...(wrong.length > 0
        ? [
            "",
            `Not in the record, ${count(notWorking.length, "flow")} of ${flowsPath}. Everything else is.`,
            ...wrong,
          ]
        : []),
      ...(heldText(made.held).length > 0 ? ["", ...heldText(made.held)] : []),
      "",
      ...(keptInVain(root) ? [keptInVain(root)] : []),
      ...(isDraft || wrong.length > 0
        ? [
            "Do this next, before a page is changed, because it needs the old interface:",
            isDraft
              ? `1. Add to ${flowsPath} what people do here every day, and what no form does: find a record and read a fact of it, change its state, do one thing to several, take something back. Five flows are enough. Each has:`
              : `1. Correct the flows named above in ${flowsPath}, or take them out.`,
            ...(isDraft ? flowHelp.map((one) => `   ${one}`) : []),
            ...(isDraft && summary.submits.some((one) => one.effect?.sends.length)
              ? [
                  '   Requests that change something are held back. When the data behind the application is only for trying, write "send": true at the top.',
                ]
              : []),
            `2. ${self} record. It only tries the new flows and puts them into this record, which takes a minute.`,
            `3. ${keepText(data)}`,
            `4. Commit ${folder}. From then on the pages may be changed. The steps of a flow may become others, its goal, start and end may not. Afterwards: ${self} compare`,
          ]
        : [
            keepText(data),
            `Commit ${folder}. Then change the pages. The steps of a flow may become others, its goal, start and end may not. Afterwards: ${self} compare`,
          ]),
    ].join("\n"),
    code: wrong.length > 0 ? 1 : notLooked.length > 0 ? 2 : 0,
    data: made,
  };
}

/** Flows as they were walked, for the record. */
const walkedIn = (flows: Flow[], walked: Walked[]): Recorded["flows"] =>
  flows.flatMap((flow) =>
    walked
      .filter(
        (one) => one.goal === flow.goal && devicesOf(flow).some(({ width }) => width === one.width),
      )
      .map(({ texts: _, ...one }) => ({
        ...one,
        sum: sumOf(flow),
        way: one.width === phone.width ? (flow.onPhone ?? flow.steps) : flow.steps,
      })),
  );

function recordedOf(
  root: string,
  gathered: Gathered,
  summary: Summary,
  flows: Flow[],
  walked: Walked[],
  proof: string[] = [],
): Recorded {
  return {
    livery: content.version,
    on: new Date().toISOString().slice(0, 10),
    from: "",
    how: gathered.how,
    ...summary,
    flows: walkedIn(flows, walked),
    proof,
    notLooked: gathered.notLooked,
    held: gathered.held,
    names: namesOf(gathered),
    expected: expectedOf(root) satisfies Expected,
  };
}
