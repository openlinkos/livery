import type { Locator, Page } from "playwright";
import { type KnownForm, type ListSeen, takeCensus } from "./census.ts";
import type { Step } from "./project.ts";
import { isSameLabel } from "./summary.ts";
import { settled } from "./visit.ts";

/** A list in a form, and whether the form goes out with nothing ticked in it. */
export interface Tick {
  of: string;
  /** Nothing when nobody can tell, such as when the form did not go out at all. */
  isNeeded?: boolean;
}

/** An application answers within a moment, or something lies over the entry. */
const timeout = 2000;
const on = ":checked, [aria-checked=true], [aria-checked=mixed], [aria-selected=true]";
const plain = (text: string) => text.replace(/\s+/g, " ").trim();

/** The name of a box or a button. The first piece of its label is its name. What stands beside it explains it. */
export const nameOf = async (box: Locator) =>
  plain(
    await box.evaluate((one) => {
      const own = one.getAttribute("aria-label");
      if (own) return own;
      const by = document.getElementById(one.getAttribute("aria-labelledby")?.split(" ")[0] ?? "");
      const label = by ?? (one as HTMLInputElement).labels?.[0] ?? one.closest("label") ?? one;
      const texts = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      while (texts.nextNode())
        if (texts.currentNode.nodeValue?.trim()) return texts.currentNode.nodeValue;
      return "";
    }),
  );

/** The lists of a form, those with the most entries first. */
export const listsOf = async (page: Page, at: number, known: KnownForm[]): Promise<ListSeen[]> =>
  (await page.evaluate(takeCensus, known)).lists
    .filter((one) => one.form === at)
    .sort((one, other) => other.entries.length - one.entries.length);

export const isBare = ({ entries }: ListSeen) => !entries.some((one) => one.isOn);

/** Whether an entry of the list is one of these, whatever explains it in one of the two interfaces. */
export const hasOneOf = ({ entries }: ListSeen, names: string[]) =>
  entries.some((one) => names.some((it) => isSameLabel(one.name, it)));

const whyClosed = ({ name, entries }: ListSeen) =>
  entries.length === 0
    ? "it is empty"
    : entries.length > 1 || entries[0]?.name !== name
      ? "everything in it is switched off"
      : "it is switched off";

/** What was done to tick something, with the buttons of the page that were switched off before, or why nothing is. */
export type Ticked = { steps: Step[]; wasOff: number[] } | { why: string };

/** Ticks one entry of a list: one of those that are wanted, or else the first that is free. */
export const tickIn = (page: Page, list: ListSeen, wanted: string[] = []): Promise<Ticked> =>
  tickOne(page, list, wanted).catch((error: Error) => ({
    why: error.message.split("\n")[0] ?? "",
  }));

async function tickOne(page: Page, list: ListSeen, wanted: string[]): Promise<Ticked> {
  const free = list.entries.filter((one) => !one.isOff && !one.isOn);
  const entry = free.find((one) => wanted.some((it) => isSameLabel(one.name, it))) ?? free[0];
  if (!entry) return { why: whyClosed(list) };
  const place = page.locator(entry.path);
  const wasOff = await page.evaluate(() =>
    [...document.querySelectorAll("button")].flatMap((one, at) =>
      one.matches(":disabled, [aria-disabled=true]") ? at : [],
    ),
  );
  if (await place.evaluate((one) => one instanceof HTMLOptionElement)) {
    const label = await place.evaluate((one) => (one as HTMLOptionElement).label);
    await page.locator(list.path).selectOption({ label }, { timeout });
    await settled(page);
    return { steps: [{ fill: list.name, with: plain(label) }], wasOff };
  }
  const name = await nameOf(place);
  // An application can put another entry at its place, or draw the whole list again.
  const own = await place.elementHandle({ timeout });
  try {
    await place.click({ timeout });
  } catch {
    // Where a style draws the tick, the box of the browser lies under it or has no size. Its label takes the press.
    const label = await place.evaluateHandle((one) => (one as HTMLInputElement).labels?.[0]);
    const press = label.asElement()?.click({ timeout });
    if (!press || (await press.catch(() => "covered")))
      return { why: `no pointer gets to "${name || entry.name}"` };
  }
  await settled(page);
  const isLeft = await own?.evaluate((one, on) => one.isConnected && !one.matches(on), on);
  if (isLeft && !(await place.evaluate((one, on) => one.matches(on), on).catch(() => true)))
    return { why: `"${name || entry.name}" was pressed and is not ticked` };
  return { steps: name ? [{ press: name }] : [], wasOff };
}

/** What says where the button is that takes something from one list into another one. */
interface Between {
  form: string;
  list: string;
  wasOff: number[];
}

/** Runs in the page, and gives the place of that button among all of them. */
function moverIn({ form, list, wasOff }: Between): number {
  const [whole, own] = [form, list].map((one) => document.querySelector(one));
  const lists = "[role=listbox], select[multiple], table, [role=grid], ul, ol";
  // "Add machine" can open something else, unless it waited for a tick.
  const moves =
    /^(add|move|take|choose|select|include|assign)( (it|them|this|these|ticked|selected|chosen|to .+))?$|^[>›»→]+$|^(添加|加入|选择|移到|移入|移动)$/i;
  const adds = /^(add|move|take|choose|select|include|assign)\b|^(添加|加入|选择|移)/i;
  const isRisky =
    /\b(all|everything|back|left|delete|remove|clear|discard|reset|revoke)\b|[<‹«←]|删除|移除|清空|全部|返回/i;
  const isShown = (one: Element) => one.checkVisibility({ visibilityProperty: true });
  const all = [...document.querySelectorAll("button")];
  for (let up = own?.parentElement; up && whole?.contains(up); up = up.parentElement) {
    const hasOther = [...up.querySelectorAll(lists)].some(
      (one) => isShown(one) && !own?.contains(one) && !one.contains(own as Element),
    );
    if (!hasOther) continue;
    const button = [...up.querySelectorAll("button")].find((one) => {
      const said = one.getAttribute("aria-label") ?? (one.textContent?.trim() || one.title);
      const name = said.replace(/\s+/g, " ").trim();
      return (
        // One without this kind sends the form that is around it.
        (one.type === "button" || !one.form) &&
        isShown(one) &&
        !one.matches(":disabled, [aria-disabled=true], [aria-haspopup], [aria-expanded]") &&
        !one.closest(lists) &&
        (moves.test(name) || (wasOff.includes(all.indexOf(one)) && adds.test(name))) &&
        !isRisky.test(name)
      );
    });
    return button ? all.indexOf(button) : -1;
  }
  return -1;
}

/**
 * Takes what is ticked in one list into the list beside it, where a form counts only what is in that one. Only a button
 * between the two is pressed whose name says that it moves or adds something. `submit` is the button of the form.
 */
export async function move(page: Page, between: Between, submit: string): Promise<Step[]> {
  const at = await page.evaluate(moverIn, between);
  if (at < 0) return [];
  const place = page.locator("css:light=button").nth(at);
  if (await place.evaluate((one, submit) => one.matches(submit), submit)) return [];
  const name = await nameOf(place);
  await place.click({ timeout });
  await settled(page);
  return name ? [{ press: name }] : [];
}

/** What came of a press on the button of a form. `off`: it could not be pressed. */
export type Answer = "out" | "refused" | "silent" | "off";

export interface Tried {
  ticks: Tick[];
  /** The lists in which something was ticked when the form went out. */
  ticked: string[];
  /** Those of them from which it had to be taken into another list. */
  moved: string[];
  /** Lists in which nothing could be ticked, and why. */
  failed: Record<string, string>;
  /** The form had said nothing about it. */
  isSilent: boolean;
}

/** How many lists of a form are tried one after the other. */
const mostLists = 6;

/**
 * Finds out whether a form wants something ticked. Everything else in it is filled in and `first` is what came of that.
 * As long as it does not go out, something is ticked in one list more.
 */
export async function triedIn(
  page: Page,
  lists: () => Promise<ListSeen[]>,
  first: Answer,
  {
    send,
    between,
  }: { send: () => Promise<Answer>; between: () => Promise<{ form: string; submit: string }> },
): Promise<Tried> {
  const bare = (await lists()).filter(isBare).map((one) => one.name);
  const done: Tried = { ticks: [], ticked: [], moved: [], failed: {}, isSilent: false };
  let answer = first;
  if (first === "out") done.ticks = bare.map((of) => ({ of, isNeeded: false }));
  for (const name of answer === "out" ? [] : bare.slice(0, mostLists)) {
    const list = (await lists()).find((one) => one.name === name);
    if (!list) continue;
    const before = answer;
    const did = await tickIn(page, list);
    if ("why" in did) {
      done.failed[name] = did.why;
      continue;
    }
    done.ticked.push(name);
    answer = await send();
    if (answer !== "out") {
      const { form, submit } = await between();
      // What the page says now can have moved everything below it.
      const { path } = (await lists()).find((one) => one.name === name) ?? list;
      if ((await move(page, { form, list: path, wasOff: did.wasOff }, submit)).length > 0) {
        done.moved.push(name);
        answer = await send();
      }
    }
    if (answer !== "out") continue;
    done.isSilent = before === "silent";
    // With two lists nobody knows whether the first one was needed as well.
    done.ticks = bare
      .filter((of) => of === name || !done.ticked.includes(of))
      .map((of) => ({ of, isNeeded: of === name }));
    return done;
  }
  if (answer !== "out") done.ticked = [];
  return done;
}

/** Runs in the page: entries that somebody can press, with no role that says that they can be ticked. */
function withoutRole(form: string): string | undefined {
  const whole = document.querySelector(form);
  // On a page without a form, rows that can be pressed are those of a list of the page.
  if (!whole || whole.matches("main, [role=main], body")) return undefined;
  const known =
    "button, a, label, input, select, textarea, summary, [role=button], [role=option], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=combobox]";
  const looksSo = (one: Element) =>
    one.matches("[role=treeitem], [role=row][aria-selected], [draggable=true]") ||
    (getComputedStyle(one).cursor === "pointer" &&
      getComputedStyle(one.parentElement ?? one).cursor !== "pointer");
  const entries = [...whole.querySelectorAll("*")].filter(
    (one) =>
      one.checkVisibility({ visibilityProperty: true }) &&
      !one.closest(known) &&
      !one.querySelector(known) &&
      looksSo(one),
  );
  for (const one of entries) {
    const beside = entries.filter((it) => it.parentElement === one.parentElement);
    const name = (one.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (name && beside.length > 1)
      return `"${name}" and ${beside.length - 1} more beside it can be pressed, and no role says that they can be ticked`;
  }
  return undefined;
}

/** Which control has kept a form from being sent, as far as it is one in which something has to be ticked. */
export async function stoppedBy(
  page: Page,
  form: string,
  lists: ListSeen[],
  failed: Tried["failed"],
): Promise<string | undefined> {
  // A box alone is seldom what a form waits for.
  const several = lists.filter((one) => isBare(one) && (one.isApart || one.entries.length > 1));
  const all = several.flatMap((one) => {
    const isClosed = one.entries.every((it) => it.isOff);
    const why = failed[one.name] ?? (isClosed ? whyClosed(one) : undefined);
    const name = one.name ? `"${one.name}"` : "a list without a name";
    return why ? `nothing could be ticked in ${name}: ${why}` : [];
  });
  return all[0] ?? (await page.evaluate(withoutRole, form));
}
