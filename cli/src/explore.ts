import { availableParallelism } from "node:os";
import type { Browser, BrowserContext } from "playwright";
import type { Control, Seen } from "./measure.ts";
import type { State, Step } from "./project.ts";
import { Addresses } from "./routes.ts";
import {
  ask,
  changeOf,
  type Device,
  desktop,
  type Opened,
  open,
  phone,
  pressAgain,
  take,
  wordsOf,
} from "./visit.ts";

/** One thing to look at: a page, or what it shows after something was pressed. */
export interface Stop {
  name: string;
  /** Below the start of the application. */
  address: string;
  device: Device;
  opened: Opened;
  /** A page as it opens, what lies over it, or something in it that has changed. */
  kind: "page" | "layer" | "words";
  /** What was pressed to get here, by its names. */
  steps: string[];
  /** The same as the page knows it, to go the same way again. */
  chain: Control[];
  seen: Seen;
}

export interface NotLooked {
  what: string;
  why: string;
}

export interface Wishes {
  browser: Browser;
  url: string;
  /** Addresses that the source names. */
  routes: string[];
  states?: State[];
  skip?: string[];
  signIn?: { at: string; steps: Step[] };
  /** Only these addresses, with what can be opened on them. */
  only?: string[];
  /** Addresses that are opened in any case, before all others. */
  first?: string[];
  /** Also as a phone shows it. */
  phones?: boolean;
  /** Nothing is pressed. */
  still?: boolean;
  /** Pages are opened as somebody sees them who comes for the first time from far away. */
  firstVisit?: boolean;
  /** How many states are opened at most. */
  most?: number;
  look: (stop: Stop) => Promise<void>;
  /** Called again and again while it works, with what is done and what waits. */
  tell?: (done: number, waiting: number) => void;
  /** Whether something is wrong with the way, such as a step with a name that two things have. */
  note?: (words: string) => void;
}

export interface Explored {
  pages: string[];
  /** Where links lead, in the order in which they were found: first those of the frame. */
  linked: string[];
  states: number;
  notLooked: NotLooked[];
  /** Addresses that something led to when it was pressed. */
  reached: string[];
  /** Opens an address once more, as whoever has signed in. With `first` its fonts come late. */
  enter: (address: string, device: Device, first?: boolean) => Promise<Opened>;
  /** An address without the names of objects. */
  shapeOf: (address: string) => string;
}

interface Job {
  name: string;
  address: string;
  device: Device;
  chain: Control[];
  said?: State;
}

/** How many controls that look the same are pressed: every tab, and of the heads of a table two. */
const most: Record<Control["kind"], number> = { tab: 8, sort: 2, fold: 3, layer: 6, button: 5 };
/** How many pages are open at once. */
const workers = Math.min(8, Math.max(3, Math.floor(availableParallelism() / 2)));
/** An address that no application has, to see what it says then. */
export const missing = "/no-such-address-0";
/** Leaving is no state of the application, and neither is printing. */
const leaves = /^(sign|log) ?out|^退出|^登出|^注销|^print|^打印/i;

/** Opens every page that it can reach, and everything on them that a press opens. */
export async function explore(wishes: Wishes): Promise<Explored> {
  const { browser, url, look } = wishes;
  const limit = wishes.most ?? 200;
  const start = new URL(url).pathname.replace(/\/$/, "");
  const origin = new URL(url).origin;
  /** The address below the start of the application, or nothing when it is outside of it. */
  const below = (full: string) => {
    const { pathname, search, origin: from } = new URL(full, `${origin}/`);
    if (from !== origin || (start && pathname !== start && !pathname.startsWith(`${start}/`)))
      return undefined;
    return (pathname.slice(start.length) || "/") + search;
  };
  const addresses = new Addresses(wishes.routes);
  const found: Explored = {
    pages: [],
    linked: [],
    states: 0,
    notLooked: [],
    reached: [],
    enter: (address, device, first = false) =>
      open(browser, origin + start + address, { device, first, storage }),
    shapeOf: (address) => addresses.shapeOf(address).key,
  };
  const queue: Job[] = [];
  const shownWords = new Set<string>();
  const pressed = new Set<string>();
  /** Addresses to which a page leads. Others are only named in the source. */
  const linked = new Set<string>();
  const groups = new Map<string, number>();
  let left = 0;
  let storage: Awaited<ReturnType<BrowserContext["storageState"]>> | undefined;
  let lost = "";
  const isSkipped = (address: string) =>
    (wishes.skip ?? []).some(
      (one) => address === one || address.startsWith(`${one.replace(/\*$/, "")}`),
    );
  const { enter } = found;
  const fail = (what: string, error: unknown) =>
    found.notLooked.push({ what, why: (error as Error).message.split("\n")[0] ?? "" });

  const addPages = (all: string[]) => {
    if (wishes.only) return;
    for (const address of addresses.choose(all.filter((one) => !isSkipped(one)))) {
      queue.push({ name: address, address, device: desktop, chain: [] });
    }
  };

  /** Puts everything on the queue that can be pressed here and has not been pressed elsewhere. */
  const addControls = (job: Job, all: Control[]) => {
    if (wishes.still || job.chain.length >= 3) return;
    const place = `${addresses.shapeOf(job.address.split("?")[0] ?? "/").key} ${job.device.width}`;
    const inLayer = job.chain.length > 0;
    for (const one of all) {
      if (leaves.test(one.name)) continue;
      const where = one.around ? "around" : place;
      // What a phone shows as well was pressed in the large window already.
      const twin = one.around ? "around" : place.replace(` ${phone.width}`, ` ${desktop.width}`);
      const key = `${where} ${one.key}`;
      if (pressed.has(key) || pressed.has(`${twin} ${one.key}`)) continue;
      const group = `${where} ${job.chain.map((it) => it.key).join()} ${one.group}`;
      const taken = groups.get(group) ?? 0;
      if (taken >= most[one.kind]) continue;
      groups.set(group, taken + 1);
      pressed.add(key);
      if (found.states + queue.filter((it) => it.chain.length > 0).length >= limit) {
        left++;
        continue;
      }
      const next: Job = {
        name: `${job.name}${inLayer ? "," : ", after"} "${one.name}"`,
        address: job.address,
        device: job.device,
        chain: [...job.chain, one],
      };
      queue.push(next);
    }
  };

  const work = async (job: Job) => {
    const { device, address, chain, said } = job;
    const place = device.phone ? `${job.name} on a phone` : job.name;
    let opened: Opened;
    try {
      opened = await enter(
        address,
        device,
        wishes.firstVisit === true && chain.length === 0 && !said,
      );
    } catch (error) {
      fail(place, error);
      return;
    }
    const { page } = opened;
    try {
      const base = await ask(page, "seen");
      const at = below(base.url) ?? address;
      if (chain.length === 0 && !said) {
        if (!base.words.trim()) throw new Error("the page is empty");
        // An address that only the source names, and that no page belongs to.
        if (address !== missing && lost && base.words === lost && !wishes.only)
          if (!linked.has(address)) return;
        const key = `${device.width} ${at} ${base.words}`;
        if (at !== address && at !== "/" && shownWords.has(key)) return;
        shownWords.add(key);
        if (address === missing) lost = base.words;
        const controls = await ask(page, "controls");
        const links = (await ask(page, "links")).flatMap((one) => below(one) ?? []);
        if (!device.phone && address !== missing) found.pages.push(address);
        await look({
          name: place,
          address,
          device,
          opened,
          kind: "page",
          steps: [],
          chain,
          seen: base,
        });
        for (const one of links) linked.add(one);
        addPages(links);
        if (address === missing) return;
        addControls(job, controls);
        if (!device.phone && wishes.phones !== false) queue.push({ ...job, device: phone });
        return;
      }
      await opened.hold();
      let before = base;
      if (said) {
        for (const step of said.steps ?? []) {
          const unsure = await take(page, step);
          if (unsure && !device.phone) wishes.note?.(`${said.name}: ${unsure}`);
        }
      } else
        for (const [index, one] of chain.entries()) {
          if (index === chain.length - 1) before = await ask(page, "seen");
          if (await pressAgain(opened, one)) continue;
          // On a phone some controls are elsewhere, and they are looked at there by themselves.
          if (device.phone) return;
          throw new Error(`"${one.name}" was not there any more`);
        }
      const after = await ask(page, "seen");
      const change = said ? "words" : changeOf(before, after);
      if (change === "none") return;
      if (change === "page") {
        const to = below(after.url);
        if (to) {
          found.reached.push(to);
          addPages([to]);
        }
        if (!wishes.only) return;
      }
      const key = `${device.width} ${after.url} ${after.layers.join()} ${after.words}`;
      if (
        shownWords.has(key) ||
        (after.words === base.words && after.layers.join() === base.layers.join())
      )
        return;
      shownWords.add(key);
      const controls = await ask(page, "controls");
      found.states++;
      const isLayer = after.layers.length > base.layers.length;
      await look({
        name: place,
        address,
        device,
        opened,
        kind: isLayer ? "layer" : "words",
        steps: said ? (said.steps ?? []).map(wordsOf) : chain.map((one) => one.name),
        chain,
        seen: after,
      });
      if (said) return;
      if (isLayer) {
        addControls(job, controls);
        if (!device.phone && wishes.phones !== false) queue.push({ ...job, device: phone });
      }
    } catch (error) {
      fail(place, error);
    } finally {
      await opened.close().catch(() => undefined);
    }
  };

  if (wishes.signIn) {
    const opened = await enter(wishes.signIn.at, desktop);
    try {
      for (const step of wishes.signIn.steps) await take(opened.page, step);
      storage = await opened.page.context().storageState();
    } catch (error) {
      fail("signing in", error);
    } finally {
      await opened.close();
    }
  }
  if (wishes.only)
    for (const address of wishes.only)
      queue.push({ name: address, address, device: desktop, chain: [] });
  else {
    await work({
      name: "an address that does not exist",
      address: missing,
      device: desktop,
      chain: [],
    }).catch(() => undefined);
    // An application need not have a page for this.
    found.notLooked = found.notLooked.filter((one) => !one.what.startsWith("an address"));
    addresses.choose(wishes.first ?? []);
    for (const address of wishes.first ?? [])
      queue.push({ name: address, address, device: desktop, chain: [] });
    addPages(["/"]);
    addPages(wishes.routes);
  }
  for (const said of wishes.states ?? []) {
    if (wishes.only && !wishes.only.includes(said.at)) continue;
    for (const device of [desktop, ...(wishes.phones === false ? [] : [phone])])
      if (!said.only || (said.only === "phone") === device.phone)
        queue.push({ name: said.name, address: said.at, device, chain: [], said });
  }

  let [active, done] = [0, 0];
  /** A page that never answers does not hold up the others. */
  const within = async (all: Promise<void>, job: Job) => {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<void>((_, refuse) => {
      timer = setTimeout(() => refuse(new Error("it took longer than two minutes")), 120_000);
    });
    await Promise.race([all, late]).catch((error) => fail(job.name, error));
    clearTimeout(timer);
  };
  const worker = async () => {
    while (queue.length > 0 || active > 0) {
      const job = queue.shift();
      if (!job) {
        await new Promise((next) => setTimeout(next, 50));
        continue;
      }
      active++;
      try {
        await within(work(job), job);
      } finally {
        active--;
        done++;
        wishes.tell?.(done, queue.length + active);
      }
    }
  };
  await Promise.all(Array.from({ length: workers }, worker));
  if (left > 0)
    found.notLooked.push({
      what: `${left} more things that can be pressed`,
      why: `at most ${limit} states are opened. --most ${limit + left} opens all`,
    });
  found.pages.sort();
  found.linked = [...linked];
  return found;
}
