import { availableParallelism } from "node:os";
import type { Browser, BrowserContext } from "playwright";
import { measuredOf } from "./arrivals.ts";
import type { FirstAnswers } from "./firsts.ts";
import { type Guard, guard, type Held, nothingHeld, together } from "./held.ts";
import { held as heldStill } from "./idle.ts";
import type { Control, Seen } from "./measure.ts";
import type { State, Step } from "./project.ts";
import { Addresses } from "./routes.ts";
import type { Trace } from "./trace.ts";
import {
  ask,
  changeOf,
  type Device,
  desktop,
  Gone,
  type Opened,
  type OpenOptions,
  open,
  phone,
  pressAgain,
  pressOf,
  take,
  wordsOf,
} from "./visit.ts";

export interface Reached {
  to: string;
  on: string;
}

/** One thing to look at: a page, or what it shows after something was pressed. */
export interface Stop {
  /** The page belongs to one object, so its title is a name that somebody has given. */
  isObject: boolean;
  /** Its place among all of them. It is the same in every run, however long each page takes. */
  order: number;
  name: string;
  /** Below the start of the application. */
  address: string;
  device: Device;
  opened: Opened;
  /** The same page once more, on a first visit: what it asked for came in the other order. */
  other?: Opened;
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
  /** The page that it belongs to. */
  on?: string;
  /**
   * What is to be pressed on that page. Somebody can do it by hand and say so. A page that did not open has none, and
   * nor has what a limit has left out.
   */
  part?: string;
  /** The kind of that page, as whoever asked for the pages knows it. With the part it is the same in every run. */
  shape?: string;
}

export interface Wishes {
  browser: Browser;
  url: string;
  /** Addresses that the source names. */
  routes: string[];
  states?: State[];
  skip?: string[];
  signIn?: { at: string; steps: Step[] };
  /** Requests that only read although they are none with GET. */
  reads?: string[];
  /** Requests with GET that change something all the same. */
  writes?: string[];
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
  /**
   * Reads something from each page while many are open. What it gives back is called when the page has its turn, in
   * the same order in every run, before `look`.
   */
  read?: (opened: Opened, device: Device) => Promise<(stop: Stop) => void>;
  /** Called when everything has been pressed, with nothing left, and again after that has brought something. */
  again?: (shapeOf: (address: string) => string) => Again;
  /** Called again and again while it works, with what is done and what waits. */
  tell?: (done: number, waiting: number) => void;
  /** Whether something is wrong with the way, such as a step with a name that two things have. */
  note?: (words: string, on: string) => void;
  /** Writes down which files of the source run on each page. */
  trace?: Trace | undefined;
  /** What an earlier run has found, when only the pages in `first` are looked at again. */
  known?: Known | undefined;
  /** What the server has answered first, for every window that asks for the same. */
  answers?: FirstAnswers | undefined;
}

/** What is known of the pages that are not opened again. */
export interface Known {
  /** Addresses that were opened or tried. */
  tried: string[];
  /** Addresses to which a page leads. */
  linked: string[];
  /** What stands around the pages and was pressed on one of them, by its key. */
  around: string[];
  /** Whether what the project names at this address is looked at again. Without this only at the pages in `first`. */
  isAgain?: (address: string) => boolean;
}

/** Where something is pressed that was passed over, because the same was pressed elsewhere. */
export interface Again {
  /** On these kinds of pages it can open something else with another record or another filter. */
  shapes: string[];
  /** In these states, such as a form that lacks a field. */
  states: Pick<Job, "address" | "chain">[];
  /**
   * On these pages after options were chosen. Everything is pressed there that has opened something before, or only what
   * nobody has seen yet.
   */
  choices: { address: string; chain: Control[]; isNewOnly?: boolean }[];
}

export interface Explored {
  pages: string[];
  /** Where links lead, in the order in which they were found: first those of the frame. */
  linked: string[];
  states: number;
  /** The name of every page and state that was looked at, in the order in which they were opened. */
  opened: string[];
  notLooked: NotLooked[];
  /** By the addresses of pages, how many things were not pressed there, because enough states were open already. */
  unpressed: Record<string, number>;
  /** Addresses that something led to when it was pressed, and those of the pages on which it was. */
  reached: Reached[];
  /** Every address that was opened, also when no page was there. */
  tried: string[];
  /** On which page something was pressed that stands around all of them, or left out as one of many, by its key. */
  around: Record<string, string>;
  /** Opens an address once more, as whoever has signed in. */
  enter: (
    address: string,
    device: Device,
    options?: Pick<OpenOptions, "first" | "send" | "given" | "isHeld">,
  ) => Promise<Opened>;
  /** Keeps what a window of its own would change from the server, as `enter` does. */
  guard: (context: BrowserContext) => Promise<Guard>;
  /** What was kept from the server until now, by everything that was opened in one of these two ways. */
  held: () => Held;
  /** An address without the names of objects. */
  shapeOf: (address: string) => string;
}

interface Job {
  name: string;
  address: string;
  device: Device;
  chain: Control[];
  said?: State;
  /** What was pressed last, as it is known on every page of this kind. */
  key?: string;
  /** Nothing is pressed after it that was pressed elsewhere. */
  isNewOnly?: boolean;
  /** It is pressed here because it was not there any more on the page on which it was to be pressed. */
  instead?: Absent;
}

/** Something that was not on its page any more when it was to be pressed. */
interface Absent {
  job: Job;
  order: number;
  error: Error;
  /** Pages of the same kind on which it can still be. */
  others?: string[];
}

/** What a page shows when everything was pressed that leads to a state of it. */
interface Shown {
  opened: Opened;
  other?: Opened | undefined;
  /** Before anything was pressed. */
  base: Seen;
  /** Before the last thing was pressed. */
  before: Seen;
  after: Seen;
  /** The addresses that the last press went to and through. */
  through: string[];
  /** What can be pressed on. Below a press these are the things that came with it. */
  controls: Control[];
  links: string[];
  /** On a page with nothing on it, the files that did not come: "/assets/index.js got 404". */
  missing: string[];
  took?: (stop: Stop) => void;
}

/** How many controls that look the same are pressed: every tab, and of the heads of a table two. */
const most: Record<Control["kind"], number> = {
  tab: 8,
  sort: 2,
  fold: 3,
  layer: 6,
  button: 5,
  row: 2,
};
/** How many more with the same name are pressed on a page. */
const mostAgain = 4;
/** On how many pages of its kind something is looked for that is not on its own any more. */
export const mostAlike = 8;
/** How many pages are open at once. A page waits most of its time, so there is one for every core, and at least six. */
export const workers = Math.min(16, Math.max(6, availableParallelism()));
/** An address that no application has, to see what it says then. */
export const missing = "/no-such-address-0";
/** No application has so many states. A number that is written into a file cannot be infinite. */
export const everything = Number.MAX_SAFE_INTEGER;
/** What a limit leaves out, with the number of it before. */
export const notPressed = "more things that can be pressed";
/** Nobody knows how many states come with these things until they are pressed, so no number would open all. */
export const cutOff = (left: number, limit: number): NotLooked => ({
  what: `${left.toLocaleString("en")} ${notPressed}`,
  // The view of a phone comes with a state, so a few more than the limit can be open.
  why: `nothing more is pressed once ${limit.toLocaleString("en")} states are open. --most all presses these and what comes with them`,
});
/** Leaving is no state of the application, and neither is printing. */
const leaves = /^(sign|log) ?out|^退出|^登出|^注销|^print|^打印/i;
/** To open such an address ends the session on the server, for every page after it too. */
const signsOut = /\/(sign|log)[-_]?out(?=[/?]|$)/i;

/** A page that never answers does not hold up the others. */
async function within<Result>(work: Promise<Result>, words: string, most: number): Promise<Result> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, refuse) => {
    timer = setTimeout(() => refuse(new Error(`it took longer than ${words}`)), most);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * What can be pressed in a page only since something was pressed there, such as in a panel that opened in it. A list
 * that shows other rows than before has not opened anything. With other things a button can come that looks like the
 * one that was pressed: "Connect" leads to a question that is sent with "Connect".
 */
function cameWith(before: Control[], after: Control[], last?: Control): Control[] {
  const refs = new Set(before.map((one) => one.ref));
  const keys = new Set(before.map((one) => one.key));
  const groups = new Set(before.map((one) => one.group));
  const isNew = (one: Control) =>
    !refs.has(one.ref) && !keys.has(one.key) && !(one.inRow && groups.has(one.group));
  if (!after.some(isNew)) return [];
  return after.filter((one) => isNew(one) || (one.key === last?.key && !refs.has(one.ref)));
}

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
  const { reads, writes } = wishes;
  const held = nothingHeld();
  const given = wishes.answers?.at(origin + start);
  const found: Explored = {
    pages: [],
    linked: [],
    states: 0,
    opened: [],
    notLooked: [],
    unpressed: {},
    reached: [],
    tried: [],
    around: {},
    enter: (address, device, options) =>
      open(browser, origin + start + address, {
        device,
        storage,
        reads,
        writes,
        held,
        given,
        follow: wishes.trace && ((page) => (wishes.trace as Trace).follow(page, address)),
        ...options,
      }),
    guard: (context) => guard(context, { reads, writes, held, given }),
    held: () => together([held]),
    shapeOf: (address) => addresses.shapeOf(address).key,
  };
  const queue: Job[] = [];
  const shownWords = new Set<string>();
  const pressed = new Set<string>(wishes.known?.around);
  /** Addresses to which a page leads. Others are only named in the source. */
  const linked = new Set<string>(wishes.known?.linked);
  const groups = new Map<string, number>();
  let left = 0;
  /** States that wait for their turn. They count for the limit, so that it is reached at the same place each time. */
  let coming = 0;
  let storage: Awaited<ReturnType<BrowserContext["storageState"]>> | undefined;
  /** What an address says that no page belongs to. The menu beside it can be that of another area. */
  let lost: Seen | undefined;
  const isSkipped = (address: string) =>
    signsOut.test(address) ||
    (wishes.skip ?? []).some(
      (one) => address === one || address.startsWith(`${one.replace(/\*$/, "")}`),
    );
  const { enter } = found;
  const failures: (NotLooked & { order: number })[] = [];
  const fail = (what: string, error: unknown, order = -1, more: Partial<NotLooked> = {}) =>
    failures.push({
      what,
      why: (error as Error).message.split("\n")[0] ?? "",
      order,
      ...more,
    });
  const placeOf = (job: Job) => (job.device.phone ? `${job.name} on a phone` : job.name);
  const failAt = (job: Job, error: unknown, order: number) =>
    fail(placeOf(job), error, order, {
      on: job.address,
      ...(job.chain.length > 0 && { part: placeOf(job).slice(`${job.address}, `.length) }),
    });

  const addPages = (all: string[]) => {
    if (wishes.only) return;
    for (const address of addresses.choose(all.filter((one) => !isSkipped(one)))) {
      found.tried.push(address);
      queue.push({ name: address, address, device: desktop, chain: [] });
    }
  };

  /**
   * What can be pressed in something that a press has opened. It waits until every page was opened and pressed, so
   * that a limit leaves out what lies deepest, and not the pages that are found last.
   */
  let deeper: { job: Job; controls: Control[] }[] = [];
  /** What was not pressed because the same was pressed on another page of its kind, and what has opened something. */
  const passed: { job: Job; one: Control; key: string }[] = [];
  const opens = new Set<string>();
  /** How many pages of a kind something is pressed on once more, and how often after another option. */
  const mostOthers = 3;
  const mostChoices = 8;
  const others = new Map<string, number>();
  const chosen = new Set<string>();
  const nameAfter = ({ name, chain }: Job, one: Control) =>
    `${name}${chain.length > 0 ? "," : ", after"} ${wordsOf(pressOf(one))}`;

  /** The same way on a page in the large window. */
  const jobOn = (address: string, chain: Control[]): Job => {
    let job: Job = { name: address, address, device: desktop, chain: [] };
    for (const one of chain)
      job = { ...job, name: nameAfter(job, one), chain: [...job.chain, one] };
    return job;
  };

  /** What was not there any more, until everything else has been pressed. */
  let absent: Absent[] = [];
  /**
   * Presses it on another page of the same kind. What an application has open or running decides what a page shows
   * first, and to open its pages can change that. An address with a filter in it can show the same as before. At the
   * end its own page is asked once more.
   */
  const lookElsewhere = (it: Absent) => {
    const { job, order, error } = it;
    // It has opened something on another page, and once is enough.
    if (job.key && opens.has(job.key)) return;
    const shapeOf = (address: string) => addresses.shapeOf(address.split("?")[0] ?? "/").key;
    const has = (address: string) =>
      passed.some((one) => one.key === job.key && one.job.address === address);
    const alike = found.pages.filter(
      (one) => one !== job.address && shapeOf(one) === shapeOf(job.address),
    );
    const inOrder = [...alike.filter(has), ...alike.filter((one) => !has(one))];
    it.others ??= [...inOrder.slice(0, mostAlike), job.address];
    const next = it.others.shift();
    if (next === undefined || found.states + coming >= limit) {
      failAt(job, error, order);
      return;
    }
    const { key, isNewOnly } = job;
    queue.push({
      ...jobOn(next, job.chain),
      ...(key && { key }),
      ...(isNewOnly && { isNewOnly }),
      instead: it,
    });
    coming++;
  };

  /** Puts on the queue what was passed over there, and says whether there was anything. */
  const addPassed = ({ shapes, states, choices }: Again): boolean => {
    const before = queue.length;
    const add = (job: Job) => {
      if (found.states + coming >= limit) return;
      queue.push(job);
      coming++;
    };
    const keysOf = (chain: Control[]) => chain.map((it) => `${it.key} ${it.number ?? 1}`).join();
    for (const it of [...passed]) {
      const { job, one, key } = it;
      if (!opens.has(key)) continue;
      const isWanted = states.some(
        ({ address, chain }) => address === job.address && keysOf(chain) === keysOf(job.chain),
      );
      const shape = addresses.shapeOf(job.address.split("?")[0] ?? "/").key;
      const time = others.get(key) ?? 0;
      const isOther = job.chain.length === 0 && shapes.includes(shape) && time < mostOthers;
      if (!isWanted && !isOther) continue;
      if (!isWanted) others.set(key, time + 1);
      passed.splice(passed.indexOf(it), 1);
      add({ ...job, name: nameAfter(job, one), chain: [...job.chain, one], key });
    }
    for (const { address, chain, isNewOnly = false } of choices) {
      const key = `${address} ${keysOf(chain)}`;
      if (chosen.has(key) || chosen.size === mostChoices) continue;
      chosen.add(key);
      add({ ...jobOn(address, chain), isNewOnly });
    }
    return queue.length > before;
  };

  /** Puts everything on the queue that can be pressed here and has not been pressed elsewhere. */
  const addControls = (job: Job, all: Control[]) => {
    if (wishes.still || job.chain.length >= 3) return;
    const place = `${addresses.shapeOf(job.address.split("?")[0] ?? "/").key} ${job.device.width}`;
    /** After an option was chosen, what has opened something before can open something else. */
    const isChosen = job.chain.at(-1)?.option !== undefined && !job.isNewOnly;
    // Two buttons "Edit" on a page edit two things. In a list they do the same with another record.
    const times = new Map<string, number>();
    const numbered = all.map((one) => {
      const time = one.inRow || one.around ? 1 : (times.get(one.key) ?? 0) + 1;
      times.set(one.key, time);
      const number = all.filter((it) => it.name === one.name).indexOf(one) + 1;
      return { one: time > 1 && number > 1 ? { ...one, number } : one, time };
    });
    // Those that come again are pressed after the others, so that they take no place from them.
    numbered.sort((a, b) => Number(a.time > 1) - Number(b.time > 1));
    for (const { one, time } of numbered) {
      if (leaves.test(one.name)) continue;
      const where = one.around ? "around" : place;
      // What a phone shows as well was pressed in the large window already.
      const twin = one.around ? "around" : place.replace(` ${phone.width}`, ` ${desktop.width}`);
      // After itself a button is another one.
      const same = job.chain.filter((it) => it.key === one.key).length;
      const what = `${one.key}${same > 0 ? ` after ${same}` : ""}${time > 1 ? ` no. ${time}` : ""}`;
      const key = `${where} ${what}`;
      const isPassed = pressed.has(key) || pressed.has(`${twin} ${what}`);
      if (isPassed && !(isChosen && opens.has(key) && !one.inRow && !one.around)) {
        if (!job.device.phone && !one.around) passed.push({ job, one, key });
        continue;
      }
      const group = `${where} ${job.chain.map((it) => it.key).join()} ${time > 1 ? `again ${one.key}` : one.group}`;
      const taken = groups.get(group) ?? 0;
      if (taken >= (time > 1 ? mostAgain : most[one.kind])) {
        // A later run that opens some of the pages leaves it out as well.
        if (one.around) found.around[key] ??= job.address;
        continue;
      }
      groups.set(group, taken + 1);
      pressed.add(key);
      if (one.around) found.around[key] = job.address;
      if (found.states + coming >= limit) {
        left++;
        found.unpressed[job.address] = (found.unpressed[job.address] ?? 0) + 1;
        continue;
      }
      const next: Job = {
        name: nameAfter(job, one),
        address: job.address,
        device: job.device,
        chain: [...job.chain, one],
        key,
      };
      queue.push(next);
      coming++;
    }
  };

  /** Opens a page and presses what leads to the state. Many of these run at once, so it changes nothing out here. */
  const reach = async (
    { address, device, chain, said, isNewOnly }: Job,
    keep: (opened: Opened) => void,
  ): Promise<Shown | undefined> => {
    const isPage = chain.length === 0 && !said;
    // The steps of a project can wait for something that comes later.
    const isHeld = !said;
    const isFirst = wishes.firstVisit === true && chain.length === 0;
    const opened = await enter(address, device, { isHeld, ...(isFirst && { first: "first" }) });
    keep(opened);
    // Of two parts that come one after the other, only one can push the other away. Each has to come first once.
    const other =
      isPage && opened.hasTurns
        ? await enter(address, device, { isHeld, first: "last" }).catch(() => undefined)
        : undefined;
    if (other) keep(other);
    const { page } = opened;
    const base = await ask(page, "seen");
    let before = base;
    const known = isPage ? [] : await ask(page, "controls");
    if (!isPage) await opened.atOnce();
    // What moves while the page comes was seen when it was opened by itself.
    if (chain.length > 0) await ask(page, "shifts");
    if (said)
      for (const step of said.steps ?? []) {
        const unsure = await take(page, step);
        if (unsure && !device.phone) wishes.note?.(`${said.name}: ${unsure}`, address);
      }
    /** The addresses that the last press went to, and on from there: a page can send whoever is signed in further. */
    const through: string[] = [];
    for (const [index, one] of chain.entries()) {
      if (index === chain.length - 1) {
        before = await ask(page, "seen");
        page.on("framenavigated", (frame) => {
          if (frame === page.mainFrame()) through.push(frame.url());
        });
      }
      if (await pressAgain(opened, one)) continue;
      // On a phone some controls are elsewhere, and they are looked at there by themselves.
      if (device.phone) return undefined;
      throw new Gone(one);
    }
    await heldStill(page);
    const after = isPage ? base : await ask(page, "seen");
    const controls = await ask(page, "controls");
    return {
      opened,
      other,
      base,
      before,
      after,
      through,
      controls:
        after.layers.length > base.layers.length || (chain.at(-1)?.option && !isNewOnly)
          ? controls
          : cameWith(known, controls, chain.at(-1)),
      links: isPage ? (await ask(page, "links")).flatMap((one) => below(one) ?? []) : [],
      missing: base.words.trim() ? [] : (await opened.missing([])).map((one) => measuredOf(one)),
      ...(wishes.read && { took: await wishes.read(opened, device) }),
    };
  };

  /** Decides whether this was seen before, and what comes after it. It waits for nothing, so it is done in order. */
  const settle = (job: Job, reached: Shown): Omit<Stop, "order"> | undefined => {
    const { device, address, chain, said } = job;
    const { opened, other, base, before, after, through, controls, links } = reached;
    const isObject = addresses.isObject(address);
    const stop = {
      name: placeOf(job),
      address,
      isObject,
      device,
      opened,
      ...(other && { other }),
      chain,
      seen: after,
    };
    if (chain.length === 0 && !said) {
      const at = below(base.url) ?? address;
      if (!base.words.trim()) {
        const [error] = opened.errors();
        const reports = error ? `, and reports: ${error}` : "";
        throw new Error([`the page is empty${reports}`, ...reached.missing].join(". "));
      }
      // An address that only the source names, and that no page belongs to. The start is a page in any case: an
      // application with one page shows it at every address.
      const isLost =
        lost &&
        address !== "/" &&
        (base.words === lost.words || (base.main !== "" && base.main === lost.main));
      if (address !== missing && isLost && !wishes.only) if (!linked.has(address)) return undefined;
      // A time or a count can be another one when the same page is opened the second time.
      const key = `${device.width} ${at} ${base.words.replace(/\d+/g, "0")}`;
      if (at !== address && at !== "/" && shownWords.has(key)) return undefined;
      // What an unknown address leads to is still looked at under its own address.
      if (address === missing) lost = base;
      else shownWords.add(key);
      if (!device.phone && address !== missing) found.pages.push(address);
      for (const one of links) linked.add(one);
      addPages(links);
      if (address !== missing) {
        addControls(job, controls);
        if (!device.phone && wishes.phones !== false) queue.push({ ...job, device: phone });
      }
      return { ...stop, kind: "page", steps: [] };
    }
    for (const one of after.opens.slice(before.opens.length)) {
      const { origin: from, pathname, search } = new URL(one);
      const to = below(one) ?? (from === origin ? pathname + search : one);
      found.reached.push({ to, on: address });
    }
    const change = said ? "words" : changeOf(before, after);
    if (change === "none") return undefined;
    // A filter that is set can change the address, and it is a state of the page all the same.
    const isSet = chain.at(-1)?.option && below(after.url)?.split("?")[0] === address.split("?")[0];
    if (change === "page" && !isSet) {
      const to = below(after.url);
      for (const one of through) {
        const by = below(one);
        if (by && by !== to) found.reached.push({ to: by, on: address });
      }
      if (to) {
        found.reached.push({ to, on: address });
        addPages([to]);
      }
      if (!wishes.only) return undefined;
    }
    const layers = after.layers.join();
    const key = `${device.width} ${after.url} ${layers} ${after.words}`;
    if (shownWords.has(key) || (after.words === base.words && layers === base.layers.join()))
      return undefined;
    shownWords.add(key);
    if (job.key) opens.add(job.key);
    found.states++;
    const isLayer = after.layers.length > base.layers.length;
    // What a press puts into the page is gone through like what it lays over it.
    if (!said && (isLayer || controls.length > 0)) {
      deeper.push({ job, controls });
      if (!device.phone && wishes.phones !== false) {
        queue.push({ ...job, device: phone });
        coming++;
      }
    }
    return {
      ...stop,
      kind: isLayer ? "layer" : "words",
      steps: said
        ? (said.steps ?? []).map(wordsOf)
        : chain.map(({ name, number }) => (number ? `${name} no. ${number}` : name)),
    };
  };

  /** The number of the next job. */
  let next = 0;
  /** The job before has been settled. */
  let earlier: Promise<void> = Promise.resolve();
  /** Pages are opened and looked at side by side. Between the two each waits for its turn. */
  const work = async (job: Job) => {
    const order = next++;
    const turn = earlier;
    let settled = () => {};
    earlier = new Promise((done) => {
      settled = done;
    });
    const opened: Opened[] = [];
    let reached: Shown | undefined;
    let failed: unknown;
    let isOver = false;
    try {
      const all = reach(job, (one) => {
        opened.push(one);
        // It came when nobody waited for it any more.
        if (isOver) void one.close().catch(() => undefined);
      });
      reached = await within(all, "one minute", 60_000).catch((error) => {
        failed = error;
        return undefined;
      });
      await turn;
      let stop: Omit<Stop, "order"> | undefined;
      try {
        if (failed) throw failed;
        stop = reached && settle(job, reached);
        if (stop) {
          found.opened.push(stop.name);
          reached?.took?.({ ...stop, order });
        }
      } catch (error) {
        if (error instanceof Gone) absent.push(job.instead ?? { job, order, error });
        else failAt(job, error, order);
      } finally {
        if (job.chain.length > 0) coming--;
        settled();
      }
      if (stop)
        await within(look({ ...stop, order }), "two minutes", 120_000).catch((error) =>
          failAt(job, error, order),
        );
    } finally {
      isOver = true;
      for (const one of opened) await one.close().catch(() => undefined);
    }
  };

  if (wishes.signIn) {
    // Whoever signs in has to be known to the server afterwards.
    const opened = await enter(wishes.signIn.at, desktop, { send: true });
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
    // The frame around an address that does not exist leads to pages that come anyway, or that an earlier run has opened.
    addresses.choose([...(wishes.first ?? []), ...(wishes.known?.linked ?? [])]);
    addresses.choose(wishes.known?.tried ?? []);
    await work({
      name: "an address that does not exist",
      address: missing,
      device: desktop,
      chain: [],
    }).catch(() => undefined);
    // An application need not have a page for this.
    failures.length = 0;
    for (const address of wishes.first ?? []) {
      found.tried.push(address);
      queue.push({ name: address, address, device: desktop, chain: [] });
    }
    addPages(["/"]);
    // Not all that looks like an address in the source is one, and each costs a page that has to be opened.
    addPages(wishes.routes.slice(0, 80));
  }
  for (const said of wishes.states ?? []) {
    if (wishes.only && !wishes.only.includes(said.at)) continue;
    const { isAgain = (at: string) => wishes.first?.includes(at) } = wishes.known ?? {};
    if (wishes.known && !isAgain(said.at)) continue;
    for (const device of [desktop, ...(wishes.phones === false ? [] : [phone])])
      if (!said.only || (said.only === "phone") === device.phone)
        queue.push({ name: said.name, address: said.at, device, chain: [], said });
  }

  let [active, done] = [0, 0];
  /** What is pressed again can bring a form in which something has to be pressed again. */
  let rounds = wishes.again ? 3 : 0;
  const worker = async () => {
    while (queue.length + active + deeper.length + absent.length > 0 || rounds > 0) {
      if (queue.length + active + deeper.length + absent.length === 0) {
        const again = wishes.again?.((address) => addresses.shapeOf(address).key);
        rounds = again && addPassed(again) ? rounds - 1 : 0;
      } else if (queue.length + active === 0) {
        const all = deeper;
        deeper = [];
        for (const { job, controls } of all) addControls(job, controls);
        if (all.length === 0) {
          const some = absent.sort((one, other) => one.order - other.order);
          absent = [];
          for (const one of some) lookElsewhere(one);
        }
      }
      const job = queue.shift();
      if (!job) {
        await new Promise((next) => setTimeout(next, 50));
        continue;
      }
      active++;
      try {
        await work(job);
      } finally {
        active--;
        done++;
        wishes.tell?.(done, queue.length + active);
      }
    }
  };
  await Promise.all(Array.from({ length: workers }, worker));
  found.notLooked = failures
    .sort((one, other) => one.order - other.order)
    .map(({ order: _, ...one }) => one);
  if (left > 0) found.notLooked.unshift(cutOff(left, limit));
  found.pages.sort();
  found.linked = [...linked];
  return found;
}
