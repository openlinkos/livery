import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { sha256 } from "./archive.ts";
import { readPage } from "./census.ts";
import type { Explored } from "./explore.ts";
import { readJson } from "./files.ts";
import { type Gathered, listening } from "./gather.ts";
import { paths, type Step, write } from "./project.ts";
import { UserError } from "./say.ts";
import {
  ask,
  type Device,
  desktop,
  find,
  type Meant,
  phone,
  pressOf,
  settled,
  whileMoving,
} from "./visit.ts";

export const flowsPath = `${paths.record}/flows.json`;

/** How it is known that a goal was reached. Everything that is given has to be so. */
export interface End {
  /** The address, such as /orders. `:one` stands for the name of any object: /orders/:one. */
  at?: string;
  /** Words that can be read there. */
  reads?: string[];
  /** Words that are not there any more. */
  gone?: string[];
  /** Requests that were sent, such as "POST /api/orders". */
  sends?: string[];
  /** Names under which the browser keeps something. */
  keeps?: string[];
}

export interface Flow {
  goal: string;
  start: string;
  steps: Step[];
  /** The steps on a phone, when they are others there. */
  onPhone?: Step[];
  only?: "phone" | "desktop";
  end: End;
}

export interface FlowsFile {
  /** Requests that change something are let through. The data behind the application must be for trying. */
  send?: boolean;
  flows: Flow[];
}

export interface Walked {
  goal: string;
  width: number;
  /** How many steps it took. */
  steps: number;
  /** Why the end was not reached. */
  why?: string;
  /** Nobody can tell whether it can be done, because the name in a step can mean several things. */
  doubt?: string;
  /** What each step meant, so that another interface with more of the same name can be asked for the same. */
  meant?: (Meant | null)[];
  /** What can be read at the end and could not at the start. */
  texts?: string[];
}

/** What is known of a flow from the interface before: its steps there, and what they meant. */
export type Before = Pick<Walked, "goal" | "width" | "meant"> & { way?: Step[] };

/** What each of these steps meant before. A step that somebody has corrected since is a new one. */
function meantBefore(steps: Step[], { way = [], meant = [] }: Before): (Meant | undefined)[] {
  const known = way.map((one, at) => ({ step: JSON.stringify(one), meant: meant[at] }));
  return steps.map((step) => {
    const at = known.findIndex((one) => one.step === JSON.stringify(step));
    return at < 0 ? undefined : (known.splice(at, 1)[0]?.meant ?? undefined);
  });
}

export const readFlows = (root: string): FlowsFile | undefined =>
  existsSync(join(root, flowsPath)) ? readJson<FlowsFile>(join(root, flowsPath)) : undefined;

/** What must not be changed after the record: what somebody wants, from where, and how one knows that it is done. */
export const sumOf = ({ goal, start, end, only }: Flow) =>
  sha256(Buffer.from(JSON.stringify([goal, start, only ?? "", Object.entries(end).sort()])));

/** Says what is wrong with the file itself. */
export function mustBeWhole({ flows }: FlowsFile) {
  const wrong = flows.flatMap((one, at) => {
    const name = one.goal ? `"${one.goal}"` : `flow ${at + 1}`;
    const { at: address, ...rest } = one.end ?? {};
    return [
      !one.goal && `${name} has no goal`,
      !one.start?.startsWith("/") && `${name} has no start, such as "/orders"`,
      !Array.isArray(one.steps) && `${name} has no steps`,
      !address &&
        Object.values(rest).every((it) => !it?.length) &&
        `${name} has no end that can be checked`,
    ].filter((it) => it !== false);
  });
  const goals = flows.map((one) => one.goal);
  const twice = goals.find((one, at) => goals.indexOf(one) !== at);
  if (twice) wrong.push(`"${twice}" is there twice`);
  if (wrong.length > 0) throw new UserError(`${flowsPath} cannot be used: ${wrong.join("; ")}.`);
}

const isAt = (wanted: string, address: string) => {
  const [path = "", query = ""] = wanted.split("?");
  const [now = "", has = ""] = address.split("?");
  const parts = now.replace(/(.)\/$/, "$1").split("/");
  const wants = path.replace(/(.)\/$/, "$1").split("/");
  return (
    parts.length === wants.length &&
    wants.every((one, at) => one === ":one" || one === parts[at]) &&
    [...new URLSearchParams(query)].every(
      ([name, value]) => new URLSearchParams(has).get(name) === value,
    )
  );
};

/** The first condition that does not hold, or nothing. */
async function missing(
  page: Page,
  end: End,
  below: string,
  sends: string[],
  keeps: string[],
): Promise<string | undefined> {
  const { pathname, search } = new URL(page.url());
  const address = (pathname.slice(below.length) || "/") + search;
  if (end.at && !isAt(end.at, address)) return `it ends at ${address} and not at ${end.at}`;
  // What stands in a field was only typed. It counts when the page says it.
  const shown = (await page.locator("body").innerText()).replace(/\s+/g, " ").toLowerCase();
  const has = (words: string) => shown.includes(words.replace(/\s+/g, " ").toLowerCase());
  for (const words of end.reads ?? []) if (!has(words)) return `"${words}" cannot be read`;
  for (const words of end.gone ?? []) if (has(words)) return `"${words}" is still there`;
  for (const one of end.sends ?? [])
    if (!sends.some((it) => it === one || it.startsWith(`${one} with `)))
      return `${one} was not sent`;
  for (const one of end.keeps ?? []) if (!keeps.includes(one)) return `"${one}" was not kept`;
  return undefined;
}

/** Names of what can be pressed that have a word of the step, for whoever has to correct it. */
async function namesLike(page: Page, step: Step): Promise<string[]> {
  const name = typeof step === "string" ? step : "press" in step ? step.press : "";
  const words = name.toLowerCase().match(/\p{L}{4,}|\d{2,}/gu) ?? [];
  const same = (one: string) => words.filter((word) => one.toLowerCase().includes(word)).length;
  if (words.length === 0) return [];
  const all = (await ask(page, "controls")).map((one) => one.name);
  return [...new Set(all)]
    .filter((one) => same(one) > 0)
    .sort((one, other) => same(other) - same(one))
    .slice(0, 3);
}

/** What is named on the first page of a flow and leads to its end, for whoever has to correct a step. */
export function wayTo(
  places: Gathered["places"],
  { start, end }: Flow,
  width: number,
): string | undefined {
  const [from] = start.split("?");
  return places
    .filter((one) => one.width === width && one.shape === from)
    .flatMap((one) => one.census.links)
    .find((one) => one.name && end.at && isAt(end.at, one.to))?.name;
}

/** A request without what it carries: "POST /api/orders with name" is "POST /api/orders". */
const plainOf = (sent: string) => sent.split(" with ")[0] ?? sent;

/**
 * Other ways to the end of a flow that sends something: through the same form as it is now, from where the flow
 * starts. The command has just sent all forms, so it knows what is pressed and filled in for them. It is the same form
 * when it sends the same request and has most of the fields. Two forms can save to one address.
 */
export function otherWays(
  { submits, places }: Pick<Gathered, "submits" | "places">,
  { goal, start, steps, end }: Flow,
  width: number,
): Step[][] {
  const wanted = [...(end.sends ?? [])].sort().join("\n");
  if (!wanted) return [];
  const [from] = start.split("?");
  const linkTo = (address: string) =>
    places
      .filter((one) => one.width === width && one.address.split("?")[0] === from)
      .flatMap((one) => one.census.links)
      .find((one) => one.name && one.to === address)?.name;
  const filled = steps.flatMap((one) =>
    typeof one === "object" && "fill" in one ? [one.fill.trim().toLowerCase()] : [],
  );
  const isSame = ({ title, labels }: Gathered["submits"][number]) => {
    const own = labels.map((one) => one.trim().toLowerCase());
    return filled.length > 0
      ? filled.filter((one) => own.includes(one)).length * 2 > filled.length
      : goal.startsWith(title);
  };
  return submits
    .filter((one) => (one.effect?.sends ?? []).map(plainOf).sort().join("\n") === wanted)
    .filter(isSame)
    .sort((one, other) => Number(goal.startsWith(other.title)) - Number(goal.startsWith(one.title)))
    .flatMap(({ address, chain, steps }) => {
      const way = [...chain.map(pressOf), ...steps];
      if (address.split("?")[0] === from) return [way];
      const link = linkTo(address);
      return link ? [[link, ...way]] : [];
    })
    .slice(0, 3);
}

/** Goes one way through the application and says whether it led to the end. */
export async function walk(
  enter: Explored["enter"],
  flow: Flow,
  device: Device,
  below: string,
  {
    send = false,
    without = 0,
    before,
  }: { send?: boolean; without?: number; before?: Before | undefined } = {},
): Promise<Walked> {
  const all = device.phone ? (flow.onPhone ?? flow.steps) : flow.steps;
  const steps = all.slice(0, all.length - without);
  const known = before ? meantBefore(steps, before) : [];
  const meant: (Meant | null)[] = [];
  let doubt: string | undefined;
  const walked: Walked = { goal: flow.goal, width: device.width, steps: steps.length, meant };
  const opened = await enter(flow.start, device, { send });
  const { page } = opened;
  try {
    await opened.atOnce();
    const heard = await listening(opened);
    const first = new Set((await page.evaluate(readPage, false)).words);
    for (const [at, step] of steps.entries())
      try {
        const found = await find(page, step, known[at]);
        meant.push(found.meant ?? null);
        if (found.doubt) doubt ??= `Step ${at + 1}: ${found.doubt}`;
        await found.take();
      } catch (error) {
        const near = await namesLike(page, step);
        const others =
          near.length > 0 ? `. There is ${near.map((one) => `"${one}"`).join(", ")}` : "";
        return {
          ...walked,
          ...(doubt && { doubt }),
          why: `step ${at + 1}: ${(error as Error).message.split("\n")[0]}${others}`,
        };
      }
    let why: string | undefined;
    // What comes from a server can take a moment.
    for (let tries = 0; tries < (without > 0 ? 2 : 8); tries++) {
      why = await whileMoving(page, async () =>
        missing(page, flow.end, below, heard.sends, await heard.keeps()),
      );
      if (!why) break;
      await page.waitForTimeout(250);
      await settled(page);
    }
    const { words } = await whileMoving(page, () => page.evaluate(readPage, false));
    const texts = [...new Set(words)].filter((one) => !first.has(one));
    const held = opened.held();
    if (why && held.length > 0) why += `. Kept from the server on the way: ${held.join(", ")}`;
    return { ...walked, ...(why && { why, ...(doubt && { doubt }) }), texts };
  } finally {
    await opened.close();
  }
}

export const devicesOf = ({ only }: Flow): Device[] =>
  only === "phone" ? [phone] : only === "desktop" ? [desktop] : [desktop, phone];

/**
 * How many forms become flows. Each form is sent and compared by itself anyway. A flow is there for what people come
 * for, and somebody has to go through each of them when its way changes.
 */
const mostForms = 8;

/**
 * Those that change something before those that only keep or show something, and those on pages with long lists first,
 * because people work there. The second form of a page comes after the first ones of all others.
 */
function chiefOf(flows: Flow[], places: Gathered["places"]): Flow[] {
  const rows = new Map<string, number>();
  for (const { address, census } of places) {
    const [path = ""] = address.split("?");
    rows.set(path, Math.max(rows.get(path) ?? 0, census.rows.length));
  }
  const seen = new Map<string, number>();
  const ranked = flows.map((flow) => {
    const [path = ""] = flow.start.split("?");
    // Pages of the same kind, such as those of two orders, have the same first part and the same form.
    const kind = `${path.split("/")[1]} ${flow.end.sends?.join() ?? ""}`;
    const before = seen.get(kind) ?? 0;
    seen.set(kind, before + 1);
    return { flow, before, sends: flow.end.sends ? 1 : 0, rows: rows.get(path) ?? 0 };
  });
  const chief = [...ranked]
    .sort(
      (one, other) => one.before - other.before || other.sends - one.sends || other.rows - one.rows,
    )
    .slice(0, mostForms)
    .map((one) => one.flow);
  return flows.filter((one) => chief.includes(one));
}

/** Flows from the forms that could be sent. An agent adds the others, because it knows what people come for. */
export function draftOf({ submits, places }: Pick<Gathered, "submits" | "places">): FlowsFile {
  const flows = submits.flatMap((submit): Flow[] => {
    const { title, address, shape, width, chain, steps, said, effect } = submit;
    if (!effect) return [];
    const { sends, keeps, goes } = effect;
    const plain = sends.map(plainOf);
    // What it sent was held back, so what the page says then is that it did not work.
    const told =
      said.length + sends.length === 0
        ? effect.says.filter((one) => one.length < 60).slice(0, 1)
        : [];
    const end: End = {
      // Where a form stands is no part of its work. Another interface can have it on another page.
      ...(goes !== shape.split("?")[0] && { at: goes }),
      ...(said.length + told.length > 0 && { reads: [...said, ...told] }),
      ...(plain.length > 0 && { sends: plain }),
      ...(keeps.length > 0 && { keeps }),
    };
    // One is still on the same page, so this would be true without the last step too.
    if (Object.keys(end).length === 0) return [];
    return [
      {
        goal: title,
        start: address,
        steps: [...chain.map(pressOf), ...steps],
        end,
        ...(width === phone.width && { only: "phone" as const }),
      },
    ];
  });
  const isUsed = new Set<string>();
  const named = chiefOf(flows, places).map((one) => {
    const goal = isUsed.has(one.goal) ? `${one.goal} at ${one.start}` : one.goal;
    isUsed.add(goal);
    return { ...one, goal };
  });
  // One record that is opened from its list, because every list is for that.
  const pages = places.filter((one) => one.kind === "page" && one.width === desktop.width);
  const ways = pages
    .filter((one) => one.census.rows.length > 2 && !one.address.includes("?"))
    .sort((one, other) => other.census.rows.length - one.census.rows.length)
    .flatMap((list) =>
      list.census.rows.flatMap(({ to }) => {
        const name = list.census.links.find((one) => one.to.split("?")[0] === to)?.name;
        // The menu beside the pages can have headings too, and they say nothing of the record.
        const heading = pages
          .find((one) => one.address === to)
          ?.names.headings.find((one) => !list.names.headings.includes(one));
        return name && heading ? [{ from: list.address, to, name, heading }] : [];
      }),
    );
  if (ways[0]) {
    const { from, to, name, heading } = ways[0];
    named.push({
      goal: `Open "${name}" from the list`,
      start: from,
      steps: [name],
      end: { at: to, reads: [heading] },
    });
  }
  return { flows: named };
}

export const writeFlows = (root: string, file: FlowsFile) => write(root, flowsPath, file);
