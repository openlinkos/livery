import { motionLimits as limits, type Moment } from "@openlinkos/livery-spec/runtime";
import {
  canLeave,
  columnsOf,
  dropAll,
  type Held,
  isLeaving,
  leave,
  measureLeaving,
  place,
  putBack,
  takeOut,
  wayBack,
} from "./leaving.ts";
import { arrives, changes, enters, exits, follows, nameOf, nearest, selects } from "./parts.ts";
import { isMover, type Mover, type Wait, whenAllDone, whenDone } from "./running.ts";
import { motionNow } from "./setting.ts";

// One observer sees what React has changed, after it has changed it and before the browser draws.
// The components do not have to know about it, and neither does a project: a notice that a project
// takes out of its page leaves like one that a component takes out.
//
// All that is read and all that is written is done together, so that the browser works out the
// layout twice at most, and not at all when nothing went and nothing was moved.

/** Where something stood, and what it stood in. */
interface Stood {
  readonly box: DOMRect;
  readonly around: Element;
  readonly outer: DOMRect;
  /** It can be moved without another order as well: a bar that is longer now. */
  readonly sized: boolean;
}
/** Where the entries of a list stood before React changed it. */
interface Snapshot {
  readonly stood: ReadonlyMap<Element, Stood>;
  /** Something in it was opened or closed, and that is why entries come and go. */
  readonly unfolds: boolean;
}
const snapshots = new Map<Element, Snapshot>();

/** Where a list is, as soon as React has given it to whoever asked for it. */
type Place = Readonly<{ current: Element | null }>;
/**
 * Lists that say themselves when their entries change. Without that, a list was only scrolled. They
 * are asked for when something has changed: the ref of a list is empty while what stands in it is
 * mounted.
 */
const kept = new Set<Place>();
export function keep(list: Place): () => void {
  kept.add(list);
  return () => void kept.delete(list);
}
function wasScrolled(list: Element): boolean {
  if (snapshots.has(list)) return false;
  for (const { current } of kept) if (current === list) return true;
  return false;
}

let observer: MutationObserver | undefined;

/**
 * Notes where everything stands in a list, just before React changes it. `parts` are those that can
 * have another size as well. Without it nothing is measured, because nothing in the list moves.
 * Places are those in the box that the list scrolls in, `within`, or in the list itself: a list that
 * goes elsewhere takes its entries along.
 */
export function remember(
  list: Element,
  parts?: string,
  { within = list, unfolds = false }: { within?: Element; unfolds?: boolean } = {},
): void {
  const stood = new Map<Element, Stood>();
  // Without a movement, that it changes is all that the others have to know.
  if (parts !== undefined && observer && motionNow() === "full" && !document.hidden) {
    const outer = within.getBoundingClientRect();
    for (const entry of list.children) {
      if (stood.size >= limits.measured) break;
      if (isLeaving(entry)) continue;
      stood.set(entry, { box: entry.getBoundingClientRect(), around: within, outer, sized: false });
    }
    for (const part of parts ? list.querySelectorAll(parts) : []) {
      if (stood.size >= limits.measured) break;
      const around = part.parentElement;
      if (!around || isLeaving(part)) continue;
      const own = around === within ? outer : around.getBoundingClientRect();
      stood.set(part, { box: part.getBoundingClientRect(), around, outer: own, sized: true });
    }
  }
  snapshots.set(list, { stood, unfolds });
  queueMicrotask(() => work([]));
}

const isInView = ({ top, bottom, left, right, width, height }: DOMRect) =>
  (width > 0 || height > 0) &&
  bottom >= 0 &&
  right >= 0 &&
  top <= window.innerHeight &&
  left <= window.innerWidth;

/** What a movement leaves behind on an element. */
const traces: Partial<Record<Moment, readonly [readonly string[], readonly string[]]>> = {
  enter: [
    ["data-entering", "data-arriving"],
    ["--livery-index", "--livery-turn"],
  ],
  reorder: [
    ["data-moving"],
    ["--livery-move-x", "--livery-move-y", "--livery-scale-x", "--livery-scale-y"],
  ],
  select: [
    ["data-selecting"],
    ["--livery-move-x", "--livery-move-y", "--livery-scale-x", "--livery-scale-y"],
  ],
  change: [["data-changing"], []],
  success: [["data-outcome"], []],
};

function clean(element: Mover, moment: keyof typeof traces): void {
  const [attributes, variables] = traces[moment] ?? [[], []];
  for (const name of attributes) element.removeAttribute(name);
  for (const name of variables) element.style.removeProperty(name);
}

/** Marks a part for as long as something moves in it. */
function mark(element: Mover, moment: keyof typeof traces, attribute: string, value = ""): void {
  element.setAttribute(attribute, value);
  whenDone(
    () => element,
    () => clean(element, moment),
  );
}

/** How far away and how large something was, as the style sheet is told. */
function writeWay({ style }: Mover, from: DOMRect, to: DOMRect, sized: boolean): void {
  // Something is made larger from its middle.
  const middle = sized ? 0.5 : 0;
  const x = from.left - to.left + middle * (from.width - to.width);
  const y = from.top - to.top + middle * (from.height - to.height);
  style.setProperty("--livery-move-x", `${x}px`);
  style.setProperty("--livery-move-y", `${y}px`);
  if (!sized) return;
  style.setProperty("--livery-scale-x", String(to.width ? from.width / to.width : 1));
  style.setProperty("--livery-scale-y", String(to.height ? from.height / to.height : 1));
}

/** Says for a moment how it ended: on the button that was pressed, or on the whole form. */
export function showOutcome(element: Element | null, outcome: "success" | "failure"): void {
  if (!observer || !isMover(element) || motionNow() !== "full") return;
  element.removeAttribute("data-outcome");
  mark(element, "success", "data-outcome", outcome);
}

/** Moves a drawing from the scale that it had to the one that it has. */
export function glide(element: Mover, way: Readonly<Record<string, string>>): void {
  if (!observer || motionNow() !== "full" || document.hidden) return;
  for (const [name, value] of Object.entries(way)) element.style.setProperty(name, value);
  mark(element, "reorder", "data-moving");
}

/** Marks a course that has another shape and the same scales. */
export function showChange(element: Mover): void {
  if (!observer || motionNow() !== "full" || document.hidden) return;
  mark(element, "change", "data-changing");
}

interface Coming {
  readonly element: Mover;
  readonly arrives: boolean;
}

/** What opens above the page comes into the page, and not into what the library put around it. */
const isAbove = ({ parentElement }: Element) =>
  parentElement !== null &&
  parentElement.closest("[data-livery]") === null &&
  parentElement.closest("[data-base-ui-portal]") !== null;

/**
 * Whether something stands above the page and nobody sees it yet. A list to pick from is made ready
 * as soon as its button has the focus, and stays there when it is closed.
 */
const isReady = (element: Element) => element.closest("[data-base-ui-portal] [hidden]") !== null;

/** Whether something that was only ready is shown now. */
const hasOpened = (target: Node): target is Element =>
  target instanceof Element && target.closest("[data-base-ui-portal]") !== null && !isReady(target);

/** What has come, in the order of the page: alone, or with what it stands in. */
function comingIn(added: ReadonlySet<Element>): Coming[] {
  const coming: Coming[] = [];
  const seen = new Set<Element>();
  const add = (element: Element, isNew: boolean) => {
    if (seen.has(element) || !isMover(element)) return;
    seen.add(element);
    coming.push({ element, arrives: isNew });
  };
  /** How many entries came into each list. */
  const guests = new Map<Element, number>();
  for (const root of added) {
    const list = root.parentElement;
    if (list && arrives.has(nameOf(root))) guests.set(list, (guests.get(list) ?? 0) + 1);
  }
  const isWithin = (element: Element) => {
    for (let one = element.parentElement; one; one = one.parentElement) {
      if (added.has(one)) return true;
    }
    return false;
  };
  for (const root of added) {
    if (!root.isConnected || coming.length >= limits.entering) continue;
    const list = root.parentElement;
    if (isWithin(root)) {
      // It came with what is around it, one step later.
      if (follows.has(nameOf(root)) || (enters.has(nameOf(root)) && isAbove(root)))
        add(root, false);
    } else if (list && wasScrolled(list)) {
      continue;
    } else {
      const name = nameOf(root);
      const came = (list && guests.get(list)) ?? 0;
      const stayed = list ? list.children.length - came : 0;
      const isNews = !(list && snapshots.get(list)?.unfolds);
      const isNew = isNews && arrives.has(name) && came <= limits.arriving && stayed >= came;
      if (enters.has(name) || isNew) add(root, isNew);
    }
    for (const part of root.querySelectorAll("[data-livery]")) {
      if (coming.length >= limits.entering) break;
      const name = nameOf(part);
      if ((follows.has(name) || (enters.has(name) && isAbove(part))) && !isLeaving(part)) {
        add(part, false);
      }
    }
  }
  return coming;
}

/** From where to where something goes. */
interface Way {
  readonly element: Mover;
  readonly from: DOMRect;
  readonly to: DOMRect;
  readonly sized: boolean;
}

/**
 * The entries at the ends of a long list that were not drawn before, and are now because something
 * was closed. They stood below the last one that was, and go up with it.
 */
function alongIn(
  list: Element,
  stood: ReadonlyMap<Element, Stood>,
  moved: readonly Way[],
  added: ReadonlySet<Element>,
): Way[] {
  const ways = new Map(moved.map((way) => [way.element as Element, way]));
  const found: Way[] = [];
  const entries = [...list.children].filter((entry) => !isLeaving(entry));
  for (const inOrder of [entries, entries.toReversed()]) {
    const last = inOrder.findLastIndex((entry) => stood.has(entry) && !isGap(entry));
    const way = ways.get(inOrder[last] as Element);
    if (!way) continue;
    const y = way.from.top - way.to.top;
    for (const element of inOrder.slice(last + 1)) {
      if (!added.has(element) || !isMover(element) || isGap(element)) continue;
      const to = element.getBoundingClientRect();
      found.push({
        element,
        from: new DOMRect(to.left, to.top + y, to.width, to.height),
        to,
        sized: false,
      });
    }
  }
  return found;
}

/** Holds the room of the entries that are not drawn, and is none itself. */
const isGap = (entry: Element) => nameOf(entry) === "";

interface Turn {
  readonly root: Element | null;
  readonly turn: number;
}

/**
 * The place of a part among those that come with it, and of what it stands in: the bar of the third
 * entry is the third one.
 */
function turnsOf(
  coming: readonly Coming[],
  added: ReadonlySet<Element>,
): ReadonlyMap<Element, Turn> {
  const known = new Map<Element, Turn>();
  const counts = new Map<Element | null, Map<string, number>>();
  const come = new Set(coming.map(({ element }) => element as Element));
  const turnOf = (element: Element): Turn => {
    const before = known.get(element);
    if (before) return before;
    const around = element.parentElement?.closest("[data-livery]") ?? null;
    const isInside = around !== null && sameComponent(around, element);
    const outer = isInside ? turnOf(around) : { root: around, turn: 0 };
    let place = 0;
    if (come.has(element)) {
      const names = counts.get(around) ?? new Map<string, number>();
      counts.set(around, names);
      place = names.get(nameOf(element)) ?? 0;
      names.set(nameOf(element), place + 1);
    } else if (added.has(element) || (around && added.has(around)) || outer.turn > 0) {
      // It only holds what comes.
      for (let one = element.previousElementSibling; one; one = one.previousElementSibling) {
        if (nameOf(one) === nameOf(element)) place++;
      }
    }
    const turn = { root: outer.root, turn: outer.turn + place };
    known.set(element, turn);
    return turn;
  };
  for (const { element } of coming) turnOf(element);
  return known;
}

/** Gives everything that comes its turn: by its page, and by its place in its list. */
function writeTurns(coming: readonly Coming[], added: ReadonlySet<Element>): Mover[] {
  const blocks: Mover[] = [];
  for (const page of document.querySelectorAll('[data-livery="page"]')) {
    const all = [...page.children].filter(isMover);
    let isNew = false;
    for (let one: Element | null = page; one && !isNew; one = one.parentElement) {
      isNew = added.has(one);
    }
    const fresh = isNew ? all : all.filter((block) => added.has(block));
    for (const [stage, block] of fresh.entries()) {
      block.style.setProperty("--livery-stage", String(Math.min(stage, limits.stage)));
      blocks.push(block);
    }
  }
  const own = new Set<Element>(blocks);
  const turns = turnsOf(coming, added);
  const last = new Map<Element | null, number>();
  for (const { element } of coming) {
    const { root, turn } = turns.get(element) ?? { root: null, turn: 0 };
    last.set(root, Math.max(last.get(root) ?? 1, turn));
  }
  for (const { element } of coming) {
    const { root, turn } = turns.get(element) ?? { root: null, turn: 0 };
    // A block of the page waits for the blocks before it, and not for itself.
    const index = own.has(element) ? 0 : Math.min(turn, limits.index);
    element.style.setProperty("--livery-index", String(index));
    element.style.setProperty("--livery-turn", String(turn / (last.get(root) ?? 1)));
  }
  return blocks;
}

/** The entry that is chosen now, and the one that was before. */
interface Choice {
  readonly now: Mover;
  readonly before: Element;
}

const choiceNames = ["data-current", "data-checked", "data-selected"];

/** What one component has chosen now and what it had chosen before, of one kind. */
interface Turnover {
  readonly now: Set<Element>;
  readonly before: Set<Element>;
}

/**
 * One is chosen instead of another one. When several are chosen at once, nothing goes anywhere. Two
 * lists that change together, such as the areas and the pages of the new one, are two choices.
 */
function choicesIn(records: readonly MutationRecord[]): Choice[] {
  const lists = new Map<Element | null, Map<string, Turnover>>();
  for (const { type, target, attributeName, oldValue } of records) {
    if (type !== "attributes" || !attributeName || !choiceNames.includes(attributeName)) continue;
    if (!(target instanceof Element) || !target.isConnected) continue;
    const name = nameOf(target);
    if (!selects.has(name)) continue;
    const has = target.hasAttribute(attributeName);
    if (has === (oldValue !== null)) continue;
    const list = target.closest(`[data-livery="${name.split(".")[0]}"]`);
    const kinds = lists.get(list) ?? new Map<string, Turnover>();
    lists.set(list, kinds);
    const kind = `${name} ${attributeName}`;
    const turnover = kinds.get(kind) ?? { now: new Set(), before: new Set() };
    kinds.set(kind, turnover);
    turnover[has ? "now" : "before"].add(target);
  }
  return [...lists.values()].flatMap((kinds) =>
    [...kinds.values()].flatMap(({ now, before }) => {
      const [chosen] = now;
      const [other] = before;
      return now.size === 1 && before.size === 1 && isMover(chosen) && other
        ? [{ now: chosen, before: other }]
        : [];
    }),
  );
}

/** The parts whose words or whose status are others than before. */
function changedIn(records: readonly MutationRecord[], added: ReadonlySet<Element>): Mover[] {
  const changed = new Set<Mover>();
  for (const { type, target, attributeName, oldValue } of records) {
    let part: Element | null = null;
    if (type === "attributes" && attributeName === "data-status" && target instanceof Element) {
      if (oldValue && target.getAttribute(attributeName) !== oldValue) {
        part = nearest(changes, target);
        // The status of a part says something about its whole component, and about no other one.
        if (part && !sameComponent(part, target)) part = null;
      }
    } else if (type === "characterData" && target.nodeValue !== oldValue) {
      // The words of another component, such as a clock in a cell, are not those of the cell.
      const own = target.parentElement?.closest("[data-livery]") ?? null;
      part = nearest(changes, own);
      if (own && part && !sameComponent(part, own)) part = null;
    }
    if (isMover(part) && part.isConnected && !added.has(part) && !isLeaving(part))
      changed.add(part);
  }
  return changed.size > limits.changing ? [] : [...changed];
}

const sameComponent = (one: Element, other: Element) =>
  nameOf(one).split(".")[0] === nameOf(other).split(".")[0];

/** Set while one page goes and the next comes, which has pictures of both. */
let isTurning = false;
export const setTurning = (value: boolean) => {
  isTurning = value;
};

function work(given: readonly MutationRecord[], first?: Element): void {
  const records = [...given, ...(observer?.takeRecords() ?? [])];
  const setting = motionNow();
  if (!observer || setting === "none" || document.hidden) {
    snapshots.clear();
    return;
  }
  if (records.length === 0 && snapshots.size === 0 && !first) return;

  const added = new Set<Element>();
  const removed = new Map<Element, MutationRecord>();
  const touched = new Set<Node>();
  for (const record of records) {
    const { target, attributeName, oldValue } = record;
    if (attributeName === "hidden" && oldValue !== null && hasOpened(target)) added.add(target);
    if (record.type !== "childList") continue;
    for (const node of record.addedNodes) {
      if (!(node instanceof Element) || isLeaving(node) || isReady(node)) continue;
      added.add(node);
      touched.add(record.target);
    }
    for (const node of record.removedNodes) {
      if (!(node instanceof Element) || isLeaving(node)) continue;
      if (!removed.has(node)) removed.set(node, record);
      touched.add(record.target);
    }
  }
  // What was taken out and put in again has only another place.
  for (const node of added) if (removed.has(node)) added.delete(node);
  if (first) added.add(first);

  // What went. The last one that went is put back first, so that each one finds its neighbours.
  const gone: Mover[] = [];
  // What stays says how wide the cells are, as long as nothing is written.
  const columns = new Map<Node, readonly number[] | undefined>();
  if (!isTurning) {
    for (const { target } of removed.values()) {
      if (snapshots.has(target as Element) && !columns.has(target)) {
        columns.set(target, columnsOf(target));
      }
    }
    for (const [element, record] of [...removed].reverse()) {
      if (gone.length >= limits.leaving) break;
      const { target } = record;
      if (element.isConnected || !target.isConnected || !exits.has(nameOf(element))) continue;
      if (!(target instanceof Element) || target.closest("[data-ending-style]")) continue;
      if (wasScrolled(target)) continue;
      if (!canLeave(element)) continue;
      putBack(element, record);
      gone.push(element);
    }
  }
  const all = comingIn(added);
  const choices = setting === "full" ? choicesIn(records) : [];
  const changed = setting === "full" ? changedIn(records, added) : [];

  // Where everything stood. What goes has its room for the last time.
  const stoodOf = ({ parentElement }: Element) =>
    parentElement ? snapshots.get(parentElement)?.stood : undefined;
  const held: Held[] = gone.map((element) =>
    measureLeaving(
      element,
      stoodOf(element)?.get(element),
      element.parentElement ? columns.get(element.parentElement) : undefined,
    ),
  );
  for (const one of held) takeOut(one);

  // Where everything stands now.
  const places = held.map(wayBack);
  const moved: Way[] = [];
  /** Entries that only came into view, because something above them was closed. */
  const along = new Set<Element>();
  for (const [list, { stood, unfolds }] of snapshots) {
    if (!list.isConnected) continue;
    const isTouched = touched.has(list);
    // One that is still on its way would be measured there.
    for (const element of stood.keys()) {
      if (element.hasAttribute("data-moving") && isMover(element)) clean(element, "reorder");
    }
    const outers = new Map<Element, DOMRect>();
    for (const [element, { box: from, around, outer, sized }] of stood) {
      if (!(sized || isTouched) || !element.isConnected) continue;
      if (isLeaving(element) || !isMover(element)) continue;
      const now = outers.get(around) ?? around.getBoundingClientRect();
      outers.set(around, now);
      const to = element.getBoundingClientRect();
      const x = from.left - outer.left - (to.left - now.left);
      const y = from.top - outer.top - (to.top - now.top);
      const isOther =
        Math.abs(x) >= 1 ||
        Math.abs(y) >= 1 ||
        (sized && (Math.abs(from.width - to.width) >= 1 || Math.abs(from.height - to.height) >= 1));
      if (!isOther || !(isInView(from) || isInView(to))) continue;
      moved.push({
        element,
        from: new DOMRect(to.left + x, to.top + y, from.width, from.height),
        to,
        sized,
      });
    }
    if (!unfolds) continue;
    for (const way of alongIn(list, stood, moved, added)) {
      along.add(way.element);
      moved.push(way);
    }
  }
  const coming = all.filter(({ element }) => !along.has(element));
  // Some of them moving and others not would look like a mistake.
  if (moved.length > limits.moving) moved.length = 0;
  snapshots.clear();
  const ways = choices
    .map(({ now, before }) => ({
      element: now,
      from: before.getBoundingClientRect(),
      to: now.getBoundingClientRect(),
    }))
    // What has no size is not shown: an entry without room in a row, or in a closed group.
    .filter(({ from, to }) => from.width > 0 && to.width > 0);

  for (const [index, one] of held.entries()) {
    const now = places[index];
    if (now && isInView(one.box)) place(one, now);
    else one.element.remove();
  }
  const blocks = writeTurns(coming, added);
  /** Those whose first frame is not set by a library that they are built on. */
  const own = coming.filter(({ element }) => !element.hasAttribute("data-starting-style"));
  for (const { element, arrives: isNew } of coming) {
    if (isNew) element.setAttribute("data-arriving", "");
  }
  for (const { element } of own) element.setAttribute("data-starting-style", "");
  for (const { element, from, to, sized } of moved) writeWay(element, from, to, sized);
  for (const { element, from, to } of ways) writeWay(element, from, to, true);

  /** Those that are still on the way of the last time, and begin again. */
  const again = [
    ...ways.map(({ element }) => element).filter((one) => one.hasAttribute("data-selecting")),
    ...changed.filter((one) => one.hasAttribute("data-changing")),
  ];
  for (const element of again) {
    element.removeAttribute("data-selecting");
    element.removeAttribute("data-changing");
  }
  const [some] = [...coming.map(({ element }) => element), ...gone, ...again];
  if (some) {
    // The browser has to know the first state to go from it to the next one. `data-entering` comes
    // after that: with it the browser would go to the first state, from what it has seen already when
    // a part has measured the page, and one would see nothing come.
    void getComputedStyle(some).opacity;
    for (const { element } of coming) element.setAttribute("data-entering", "");
    for (const { element } of own) element.removeAttribute("data-starting-style");
    for (const element of gone) {
      clean(element, "enter");
      element.setAttribute("data-ending-style", "");
    }
  }
  for (const { element } of moved) element.setAttribute("data-moving", "");
  for (const { element } of ways) element.setAttribute("data-selecting", "");
  for (const element of changed) element.setAttribute("data-changing", "");
  observer.takeRecords();

  // From here on the animations decide.
  if (coming.length + gone.length + moved.length + ways.length + changed.length === 0) return;
  const end = (element: Mover, done: () => void): Wait => ({ within: () => element, done });
  const cleaned = (elements: readonly { readonly element: Mover }[], moment: keyof typeof traces) =>
    elements.map(({ element }) => end(element, () => clean(element, moment)));
  whenAllDone([
    ...cleaned(coming, "enter"),
    ...cleaned(moved, "reorder"),
    ...cleaned(ways, "select"),
    ...changed.map((element) => end(element, () => clean(element, "change"))),
    ...blocks.map((block) => end(block, () => block.style.removeProperty("--livery-stage"))),
  ]);
  leave(gone);
  observer.takeRecords();
}

let users = 0;

/** Watches the document as long as there is a `LiveryProvider`. */
export function startMotion(isNew: boolean): () => void {
  users++;
  if (!observer) {
    observer = new MutationObserver((records) => work(records));
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      characterDataOldValue: true,
      attributeFilter: ["data-status", "hidden", ...choiceNames],
      attributeOldValue: true,
    });
  }
  // What a server has sent has been seen already.
  if (isNew) queueMicrotask(() => work([], document.body));
  return () => {
    users--;
    if (users > 0) return;
    observer?.disconnect();
    observer = undefined;
    snapshots.clear();
    dropAll();
  };
}
