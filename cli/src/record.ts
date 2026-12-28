import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { sha256 } from "./archive.ts";
import { type Census, takeCensus } from "./census.ts";
import { compareAll, doubtOf, type Item, isAnything } from "./compare.ts";
import { content } from "./content.ts";
import { type Expected, expectedOf } from "./expected.ts";
import { type Explored, explore, type NotLooked, workers } from "./explore.ts";
import { inTurn, spotsByWords } from "./facts.ts";
import { escaped, keyOf, readJson } from "./files.ts";
import {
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
  type GatherWishes,
  gather,
  type Place,
  reopen,
  running,
  type Submit,
  trySubmit,
} from "./gather.ts";
import { type Held, heldText, together } from "./held.ts";
import { stylesOf } from "./plan.ts";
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
      `There is no record of the interface before the change. While the old interface is still there: ${self} record. When it is only in Git, check that commit out into another folder, make the record there, and copy ${paths.record} here.`,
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
}

export interface Said {
  words: string;
  code: number;
  data?: unknown;
}

/**
 * An application that runs, with somebody who is signed in, and nothing looked at yet. It gives back what was done
 * with it, and what was kept from the server meanwhile.
 */
export const entered = <Result>(
  root: string,
  url: string | undefined,
  work: (enter: Explored["enter"], below: string) => Promise<Result>,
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
      look: async () => undefined,
    });
    if (notLooked[0]) throw new UserError(`${notLooked[0].what}: ${notLooked[0].why}`);
    const done = await work(enter, new URL(at.url).pathname.replace(/\/$/, ""));
    return { done, held: held() };
  });
};

export async function walkAll(
  enter: Explored["enter"],
  below: string,
  { flows, send = false }: FlowsFile,
  without = 0,
): Promise<Walked[]> {
  const walked: Walked[] = [];
  const all = flows.flatMap((flow) => devicesOf(flow).map((device) => ({ flow, device })));
  // Where something is sent, one can change what the next one finds on the server, so they go one after the other.
  await inTurn([...all.entries()], send ? 1 : workers, async ([at, { flow, device }]) => {
    walked[at] = await walk(enter, flow, device, below, { send, without });
  });
  return walked;
}

/** What was gathered is kept as long as the source is the same, because it takes minutes. */
export async function gatheredHere(
  root: string,
  wishes: RecordWishes,
  as: "before" | "after",
  more: Pick<GatherWishes, "first" | "known" | "shown"> = {},
): Promise<Gathered> {
  const { folders, source } = stylesOf(root);
  const project = existsSync(join(root, paths.project))
    ? readFileSync(join(root, paths.project), "utf8")
    : "";
  const path = `${paths.cache}/${as}.json`;
  const key = sha256(
    Buffer.from(
      JSON.stringify([
        content.version,
        // What is gathered has another form since then, so what was kept before that is of no use.
        "the data of a page is told from what it changes by itself",
        project,
        wishes.url ?? "",
        wishes.most ?? 0,
        more,
        keyOf(root, source),
      ]),
    ),
  );
  const kept = existsSync(join(root, path))
    ? readJson<{ key: string; gathered: Gathered }>(join(root, path))
    : undefined;
  if (kept?.key === key && !wishes.again) return kept.gathered;
  const gathered = await gather(root, {
    url: wishes.url,
    source,
    style: folders,
    most: wishes.most,
    pictures: `${paths.out}/${as}`,
    ...more,
  });
  write(root, path, JSON.stringify({ key, gathered }));
  return gathered;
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
  const reached = new Set(gathered.reached.map(target));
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
  await inTurn(gathered.submits.filter(isAnything), workers, async (submit) => {
    const { title, button, shape } = submit;
    const place = gathered.places.find(
      (one) =>
        one.width === submit.width &&
        one.address === submit.address &&
        one.chain.map((it) => it.key).join() === submit.chain.map((it) => it.key).join(),
    );
    const at = place?.census.forms.findIndex(
      (one) => one.title === title && one.submit?.name === button,
    );
    await attempt(
      `"${button}" of "${title}" did nothing`,
      (why) => unsure.set(submit, why),
      async () => {
        if (!place || at === undefined || at < 0) return "its form was not found again";
        const dead = await trySubmit(enter, place, at, { known: [], shapeOf, isDead: true });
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
  });
  const isOfForm = (one: string) => Number(one.endsWith(" did nothing"));
  proof.sort((one, other) => isOfForm(one) - isOfForm(other) || one.localeCompare(other));
  return { proof, unproven, unsure };
}

const flowText = ({ goal, width, why }: Walked) => `  "${goal}" at ${width}: ${why}`;

/** Writes down what the interface does before it is changed. */
export async function record(root: string, wishes: RecordWishes): Promise<Said> {
  writeIgnore(root);
  if (existsSync(join(root, recordPath)) && !wishes.again) {
    const { from, on } = readRecord(root);
    throw new UserError(
      `There is a record already, of ${from}, made on ${on}. Compare with it: ${self} compare. A new one is only worth something while the old interface is still there: ${self} record --again.`,
    );
  }
  const gathered = await gatheredHere(root, wishes, "before");
  const summary: Summary = summaryOf(gathered);
  const file = readFlows(root);
  const states = gathered.places.filter((one) => one.kind !== "page").length;
  const looked = `${count(gathered.pages.length, "page")} and ${count(states, "state")} of them were opened, at 1440 and at 390, ${gathered.how}.`;
  if (!file) {
    const draft = draftOf(gathered);
    writeFlows(root, draft);
    return {
      words: [
        `${looked} The record is not made yet, because it needs the flows: what people come for, and how one knows that it is done.`,
        "",
        `${count(draft.flows.length, "flow")} ${draft.flows.length === 1 ? "is" : "are"} in ${flowsPath}, from the forms that could be sent:`,
        ...draft.flows.map((one) => `  ${one.goal}`),
        "",
        "Correct these, and add what else people do here every day: find a record and read a fact of it, change its state, do one thing to several, take something back. Five to ten flows are enough. Each has:",
        '  "goal"   what somebody wants, in their words',
        '  "start"  an address, such as "/orders"',
        '  "steps"  names of what is pressed, { "fill": "Weight", "with": "4" }, or { "key": "Enter" }',
        '  "end"    what is true afterwards, of the data and not of how a page shows it: "at" an address (/orders/:one is any order), "reads" and "gone" words, "sends" requests such as "POST /api/orders", "keeps" names in the storage of the browser',
        '  "onPhone" other steps at 390, or "only": "desktop"',
        ...(summary.submits.some((one) => one.effect?.sends.length)
          ? [
              'Requests that change something are held back. When the data behind the application is only for trying, write "send": true at the top.',
            ]
          : []),
        "",
        `Then: ${self} record`,
      ].join("\n"),
      code: 1,
    };
  }
  mustBeWhole(file);
  const { done, held } = await entered(root, wishes.url, async (enter, below) => {
    const walked = await walkAll(enter, below, file);
    const none: Proof = { proof: [], unproven: [], unsure: new Map() };
    if (walked.some((one) => one.why)) return { walked, short: [], ...none };
    // A flow whose end is there without its last step would be passed by an interface that has lost it.
    const short = (await walkAll(enter, below, file, 1)).filter((one) => !one.why);
    if (short.length > 0) return { walked, short, ...none };
    const made = recordedOf(root, gathered, summary, file.flows, walked);
    return { walked, short, ...(await prove(enter, gathered, made)) };
  });
  const { walked, short, unproven, unsure, proof } = done;
  const failed = walked.filter((one) => one.why);
  if (failed.length > 0)
    return {
      words: [
        `The record was not made. ${count(failed.length, "flow")} cannot be done in the interface as it is now:`,
        ...failed.map(flowText),
        "",
        ...(failed.some((one) => one.why?.includes("Kept from the server"))
          ? [
              `What would change something on the server does not get there, so a flow can end with the request: "sends". When the data behind the application is only for trying, write "send": true at the top of ${flowsPath}, and it is let through.`,
              "",
            ]
          : []),
        `Correct them in ${flowsPath}, then: ${self} record`,
      ].join("\n"),
      code: 1,
      data: walked.map(({ texts: _, ...one }) => one),
    };
  if (short.length > 0)
    return {
      words: [
        "The record was not made. These flows reach their end without their last step, so they would not notice when it is lost:",
        ...short.map((one) => {
          const whole = walked.find((it) => it.goal === one.goal && it.width === one.width);
          const only = (whole?.texts ?? [])
            .filter((it) => /\p{L}{3}/u.test(it) && !one.texts?.includes(it))
            .slice(0, 4);
          return `  "${one.goal}" at ${one.width}${only.length > 0 ? `. Only after its last step one can read: ${only.map((it) => `"${it}"`).join(", ")}` : ""}`;
        }),
        "",
        `Give each an end that is so only afterwards, in ${flowsPath}. Then: ${self} record`,
      ].join("\n"),
      code: 1,
      data: short.map(({ texts: _, ...one }) => one),
    };
  const seen: Gathered = {
    ...gathered,
    submits: gathered.submits.map((one) => {
      const why = unsure.get(one);
      return why ? { ...one, unproven: why } : one;
    }),
    notLooked: [...unproven, ...gathered.notLooked],
    held: together([gathered.held, held]),
  };
  const made = recordedOf(root, seen, summaryOf(seen), file.flows, walked, proof);
  write(root, recordPath, `${JSON.stringify({ sum: sumOfRecord(made), record: made }, null, 1)}\n`);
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
  return {
    words: [
      `The record is made, and locked: ${recordPath}. ${looked}`,
      `  Wiring  ${count(Object.keys(made.links).length, "place")} to which something leads, ${count(
        made.forms.reduce((all, one) => all + one.fields.length, 0),
        "field",
      )}, ${count(made.submits.length - doubts.length, "form")} sent`,
      `  Flows   ${file.flows.length}`,
      `  Facts   ${shown > 0 ? `${count(shown, "field")} of the data, each with the pages that show it${blind.length > 0 ? `, and on ${count(blind.length, "page")} without data the words of ${wordsKept}` : ""}` : `the words of ${wordsKept}, because the data itself could not be reached`}`,
      ...(proof.length > 0
        ? [
            "",
            "To see whether it notices a loss, this was tried, and each time it did:",
            "  every flow was tried without its last step",
            ...proof.map((one) => `  ${one}`),
          ]
        : []),
      ...(notLooked.length > 0
        ? [
            "",
            `Not in the record, ${count(notLooked.length, "thing")}. Everything else is. Look at these by yourself before and after the change, or write a state for a place into ${paths.project}:`,
            ...notLooked.map((one) => `  ${one.what}: ${one.why}`),
          ]
        : []),
      ...(heldText(made.held).length > 0 ? ["", ...heldText(made.held)] : []),
      "",
      ...(keptInVain(root) ? [keptInVain(root)] : []),
      `Commit ${folder}. Then change the pages. The steps of a flow may become others, its goal, start and end may not. Afterwards: ${self} compare`,
    ].join("\n"),
    code: notLooked.length > 0 ? 2 : 0,
    data: made,
  };
}

function recordedOf(
  root: string,
  gathered: Gathered,
  summary: Summary,
  flows: Flow[],
  walked: Walked[],
  proof: string[] = [],
): Recorded {
  const { current } = stylesOf(root);
  return {
    livery: content.version,
    on: new Date().toISOString().slice(0, 10),
    from: current ? `${current.manifest.name} ${current.manifest.version}` : "the interface before",
    how: gathered.how,
    ...summary,
    flows: walked.map(({ texts: _, ...one }) => ({
      ...one,
      sum: sumOf(flows.find((it) => it.goal === one.goal) as Flow),
    })),
    proof,
    notLooked: gathered.notLooked,
    held: gathered.held,
    names: namesOf(gathered),
    expected: expectedOf(root) satisfies Expected,
  };
}
