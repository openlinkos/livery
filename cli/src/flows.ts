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
import { ask, type Device, desktop, phone, settled, take, whileMoving } from "./visit.ts";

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
  /** What can be read at the end and could not at the start. */
  texts?: string[];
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

/** Goes one way through the application and says whether it led to the end. */
export async function walk(
  enter: Explored["enter"],
  flow: Flow,
  device: Device,
  below: string,
  { send = false, without = 0 }: { send?: boolean; without?: number } = {},
): Promise<Walked> {
  const all = device.phone ? (flow.onPhone ?? flow.steps) : flow.steps;
  const steps = all.slice(0, all.length - without);
  const walked: Walked = { goal: flow.goal, width: device.width, steps: steps.length };
  const opened = await enter(flow.start, device, { send });
  const { page } = opened;
  try {
    await opened.atOnce();
    const heard = await listening(opened);
    const first = new Set((await page.evaluate(readPage, false)).words);
    for (const [at, step] of steps.entries())
      try {
        await take(page, step);
      } catch (error) {
        const near = await namesLike(page, step);
        const others =
          near.length > 0 ? `. There is ${near.map((one) => `"${one}"`).join(", ")}` : "";
        return {
          ...walked,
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
    return { ...walked, ...(why && { why }), texts };
  } finally {
    await opened.close();
  }
}

export const devicesOf = ({ only }: Flow): Device[] =>
  only === "phone" ? [phone] : only === "desktop" ? [desktop] : [desktop, phone];

/** Flows from the forms that could be sent. An agent adds the others, because it knows what people come for. */
export function draftOf({ submits, places }: Pick<Gathered, "submits" | "places">): FlowsFile {
  const flows = submits.flatMap((submit): Flow[] => {
    const { title, address, shape, width, chain, steps, said, effect } = submit;
    if (!effect) return [];
    const { sends, keeps, goes } = effect;
    const plain = sends.map((one) => one.split(" with ")[0] ?? one);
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
        steps: [...chain.map((one) => one.name), ...steps],
        end,
        ...(width === phone.width && { only: "phone" as const }),
      },
    ];
  });
  const isUsed = new Set<string>();
  const named = flows.map((one) => {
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
        const heading = pages.find((one) => one.address === to)?.names.headings[0];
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
