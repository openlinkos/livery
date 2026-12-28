import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { sha256 } from "./archive.ts";
import { type Census, takeCensus } from "./census.ts";
import { type Compared, compareAll } from "./compare.ts";
import { content } from "./content.ts";
import { type Expected, expectedOf } from "./expected.ts";
import { type Explored, explore, workers } from "./explore.ts";
import { inTurn } from "./facts.ts";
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
  trySubmit,
} from "./gather.ts";
import { stylesOf } from "./plan.ts";
import { folder, keptInVain, paths, readProject, self, write, writeIgnore } from "./project.ts";
import { count, UserError } from "./say.ts";
import { namesOf, type Recorded, type Summary, summaryOf, targetOf } from "./summary.ts";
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

/** An application that runs, with somebody who is signed in, and nothing looked at yet. */
export const entered = <Result>(
  root: string,
  url: string | undefined,
  work: (enter: Explored["enter"], below: string) => Promise<Result>,
): Promise<Result> => {
  const project = readProject(root);
  return running(root, url, project, async (browser, at) => {
    const { enter, notLooked } = await explore({
      browser,
      url: at.url,
      routes: [],
      only: [],
      ...(project.signIn && { signIn: project.signIn }),
      look: async () => undefined,
    });
    if (notLooked[0]) throw new UserError(`${notLooked[0].what}: ${notLooked[0].why}`);
    return work(enter, new URL(at.url).pathname.replace(/\/$/, ""));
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
  more: Pick<GatherWishes, "first" | "known"> = {},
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
const without = (page: Page, what: { links?: string[]; field?: string; send?: string }) =>
  page.evaluate(({ links, field, send }) => {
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
    if (send === undefined) return;
    const stop = (event: Event) => {
      const button = (event.target as Element).closest?.("button, input[type=submit]");
      const name = button?.getAttribute("aria-label") ?? button?.textContent ?? "";
      if (event.type === "submit" || name.trim() === send) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    for (const one of ["submit", "click", "pointerdown", "keydown"])
      window.addEventListener(one, stop, true);
  }, what);

/**
 * Breaks a link, a field and a form in the pages as they run, one at a time, and compares. A record that does not
 * notice this would not notice it later either.
 */
async function prove(
  enter: Explored["enter"],
  gathered: Gathered,
  record: Recorded,
): Promise<{ proof: string[]; unproven: string[] }> {
  const proof: string[] = [];
  const unproven: string[] = [];
  const isNoticed = (changed: Gathered, what: RegExp) => {
    const { items }: Compared = compareAll(record, summaryOf(changed), record.flows);
    return items.some((one) => one.layer === "wiring" && what.test(one.what));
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
  const say = (what: string, noticed: boolean) => (noticed ? proof : unproven).push(what);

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
    const places = await recount((it) => holding(it, one), {
      links: [...new Set(all.filter((to) => target(to) === one))],
    });
    say(
      `the links to ${one} were taken away`,
      isNoticed({ ...gathered, places }, new RegExp(`^Nothing leads to ${escaped(one)} `)),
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
    say(
      `the field "${label}" of "${form.title}" was taken away`,
      isNoticed(
        {
          ...gathered,
          places: await recount((one) => places.includes(one), { field: label }),
        },
        new RegExp(`^The field "${escaped(label)}" is not in `),
      ),
    );
  }

  const submit =
    gathered.submits.find((one) => one.effect && one.asks.length > 0) ??
    gathered.submits.find((one) => one.effect);
  const place =
    submit &&
    gathered.places.find(
      (one) => one.address === submit.address && one.steps.length === submit.chain.length,
    );
  if (submit && place) {
    const at = place.census.forms.findIndex((one) => one.title === submit.title);
    const now = await trySubmit(
      enter,
      submit,
      Math.max(at, 0),
      [],
      (address) => gathered.shapes[address] ?? address,
      (page) => without(page, { send: submit.button }),
    );
    say(
      `"${submit.button}" of "${submit.title}" did nothing`,
      isNoticed(
        {
          ...gathered,
          submits: gathered.submits.map((one) => (one === submit && now ? now : one)),
        },
        new RegExp(`"${escaped(submit.button)}" of "${escaped(submit.title)}"`),
      ),
    );
  }
  return { proof, unproven };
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
  const { walked, short, unproven, proof } = await entered(
    root,
    wishes.url,
    async (enter, below) => {
      const walked = await walkAll(enter, below, file);
      if (walked.some((one) => one.why)) return { walked, short: [], proof: [], unproven: [] };
      // A flow whose end is there without its last step would be passed by an interface that has lost it.
      const short = (await walkAll(enter, below, file, 1)).filter((one) => !one.why);
      if (short.length > 0) return { walked, short, proof: [], unproven: [] };
      const made = recordedOf(root, gathered, summary, file.flows, walked, []);
      return { walked, short, ...(await prove(enter, gathered, made)) };
    },
  );
  const failed = walked.filter((one) => one.why);
  if (failed.length > 0)
    return {
      words: [
        `The record was not made. ${count(failed.length, "flow")} cannot be done in the interface as it is now:`,
        ...failed.map(flowText),
        "",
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
  if (unproven.length > 0)
    return {
      words: [
        "The record was not made. This was broken on purpose, and the comparison did not notice it:",
        ...unproven.map((one) => `  ${one}`),
        "",
        "That is a mistake of this command and not of the project. Until it is corrected, compare the two interfaces by hand.",
      ].join("\n"),
      code: 2,
      data: unproven,
    };
  const made = recordedOf(root, gathered, summary, file.flows, walked, proof);
  write(root, recordPath, `${JSON.stringify({ sum: sumOfRecord(made), record: made }, null, 1)}\n`);
  const { notLooked } = made;
  const shown = made.facts.facts.filter((one) => one.words.length + one.looks.length > 0).length;
  return {
    words: [
      `The record is made, and locked: ${recordPath}. ${looked}`,
      `  Wiring  ${count(Object.keys(made.links).length, "place")} to which something leads, ${count(
        made.forms.reduce((all, one) => all + one.fields.length, 0),
        "field",
      )}, ${count(made.submits.filter((one) => one.effect).length, "form")} sent`,
      `  Flows   ${file.flows.length}`,
      `  Facts   ${shown > 0 ? `${shown} fields of the data, each with the pages that show it` : `the words of ${count(made.values.length, "column and term", "columns and terms")}, because the data itself could not be reached`}`,
      ...(proof.length > 0
        ? [
            "",
            "To see whether it notices a loss, this was tried, and each time it did:",
            ...proof.map((one) => `  ${one}`),
            "  every flow was tried without its last step",
          ]
        : []),
      ...(notLooked.length > 0
        ? [
            "",
            `Not in the record: ${count(notLooked.length, "place")}. Look at them by yourself, or write a state for them into ${paths.project}:`,
            ...notLooked.slice(0, 8).map((one) => `  ${one.what}: ${one.why}`),
            ...(notLooked.length > 8 ? [`  and ${notLooked.length - 8} more`] : []),
          ]
        : []),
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
  proof: string[],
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
    names: namesOf(gathered),
    expected: expectedOf(root) satisfies Expected,
  };
}
