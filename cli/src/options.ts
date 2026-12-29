import type { Locator, Page } from "playwright";
import { type Census, type KnownForm, takeCensus } from "./census.ts";

/** One option of a choice, so that it can be taken again after the page was loaded anew. */
export interface Option {
  /** Finds the choice. */
  path: string;
  /** Its label. */
  of: string;
  name: string;
}

const plain = (text: string) => text.replace(/\s+/g, " ").trim();
/** An application answers within a moment, or something lies over the field. With much to do a machine needs longer. */
const timeout = 4000;
/** What can be chosen in an open list. */
const shown = "[role=option]:visible:not([aria-disabled=true]):not([data-disabled])";

const isNative = (place: Locator) => place.evaluate((one) => one.matches("select"));

/** A list goes away with an animation, and as long as that takes its options are there and cannot be chosen. */
const gone = (page: Page) =>
  page
    .locator(shown)
    .first()
    .waitFor({ state: "hidden", timeout: 1500 })
    .catch(() => undefined);
async function close(page: Page) {
  await page.keyboard.press("Escape");
  await gone(page);
}

async function opened(page: Page, place: Locator): Promise<Locator> {
  const options = page.locator(shown);
  // The list of another choice is open where a press on that one has led to this state.
  const isOwn = (await place.getAttribute("aria-expanded")) === "true";
  if (!isOwn && (await page.locator("[role=combobox][aria-expanded=true]").count()) > 0)
    await close(page);
  if ((await options.count()) === 0) await place.click({ timeout });
  await options
    .first()
    .waitFor({ timeout: 2500 })
    .catch(() => undefined);
  return options;
}

/** The words that stand in a choice. An arrow beside them can be text too, and is hidden from those who are read to. */
const wordsIn = (place: Locator) =>
  place.evaluate((one) => {
    if (one.matches("select")) return (one as HTMLSelectElement).selectedOptions[0]?.text ?? "";
    if (one.matches("input")) return (one as HTMLInputElement).value;
    const copy = one.cloneNode(true) as Element;
    for (const sign of copy.querySelectorAll("[aria-hidden=true]")) sign.remove();
    return copy.textContent ?? "";
  });

/**
 * Everything that can be chosen in a choice, and what is chosen now. The first line of an option is its name, and what
 * follows explains it. The button can say less than the option or more, and then the list says which one is chosen.
 */
async function namesOf(page: Page, place: Locator): Promise<{ names: string[]; now?: string }> {
  const words = plain(await wordsIn(place));
  if (await isNative(place)) {
    const names = await place.evaluate((one) =>
      [...(one as HTMLSelectElement).options]
        .filter((it) => !it.disabled)
        .map((it) => it.text.replace(/\s+/g, " ").trim()),
    );
    return { names, now: names.find((one) => one === words) };
  }
  const options = await opened(page, place);
  const names = (await options.allInnerTexts()).map(plain);
  const marks = await options.evaluateAll((all) =>
    all.map((one) => one.getAttribute("aria-selected") === "true"),
  );
  await close(page);
  return { names, now: names.find((one) => one === words) ?? names[marks.indexOf(true)] };
}

/** Chooses an option. It says whether it was there. */
export async function takeOption(page: Page, { path, name }: Option): Promise<boolean> {
  const place = page.locator(path).first();
  // On a phone it can stand behind a button.
  const isThere = place.waitFor({ timeout: 1500 }).then(
    () => true,
    () => false,
  );
  if (!(await isThere)) return false;
  if (await isNative(place)) {
    const at = await place.evaluate(
      (one, name) =>
        [...(one as HTMLSelectElement).options].findIndex(
          (it) => it.text.replace(/\s+/g, " ").trim() === name,
        ),
      name,
    );
    if (at >= 0) await place.selectOption({ index: at });
    return at >= 0;
  }
  const options = await opened(page, place);
  const at = (await options.allInnerTexts()).map(plain).indexOf(name);
  if (at < 0) {
    await close(page);
    return false;
  }
  await options.nth(at).click({ timeout });
  await gone(page);
  return true;
}

/** What a caller knows of the choices of a page, and what it is told of them. */
interface Choosing {
  /** Whether a choice was not gone through elsewhere already. */
  isFirst: (key: string, isInForm: boolean) => boolean;
  /** This one could not be gone through. */
  notDone?: (key: string, isInForm: boolean) => void;
  /** This option was chosen, whatever it brought. */
  took?: (option: Option) => void;
}

/** What a page shows after an option was chosen. */
export interface Chosen {
  option: Option;
  census: Census;
  url: string;
}

/** When so many options one after the other bring nothing new, they are records, such as every machine that there is. */
const most = 24;

/** Days that a filter takes and that work as soon as they are there. With a button they are a form, and sent as one. */
const daysIn = ({ fields, forms }: Census) =>
  fields.filter((one) => one.kind === "day" && !forms[one.form]?.submit);

async function fillDays(page: Page, census: Census) {
  const now = new Date().toISOString();
  for (const { path } of daysIn(census)) {
    const place = page.locator(path).first();
    const type = await place.getAttribute("type");
    // Another one is a button that opens a calendar.
    if (!(await place.evaluate((one) => one.matches("input")))) continue;
    const ends: Record<string, string> = {
      date: now.slice(0, 10),
      month: now.slice(0, 7),
      week: `${now.slice(0, 4)}-W01`,
    };
    await place.fill(ends[type ?? ""] ?? now.slice(0, 16), { timeout });
  }
}

/**
 * Chooses each option of each choice, one after the other, and says which of them bring a field, a link or an address
 * that was not there before. A form for a card has other fields than one for a password, and a page that lays its kinds
 * into one choice has all of them as much as one with a button for each.
 */
export async function choicesOf(
  page: Page,
  known: KnownForm[],
  settled: (page: Page) => Promise<void>,
  { isFirst, notDone, took }: Choosing,
): Promise<Chosen[]> {
  const first: Census = await page.evaluate(takeCensus, known);
  const partsOf = ({ forms, fields, links }: Census) => [
    ...links.map((one) => `to ${one.to}`),
    ...fields.map((one) => {
      const form = forms[one.form];
      return [form?.title, form?.submit?.name, one.label].join("\n");
    }),
  ];
  const namesIn = (url: string) => {
    const { pathname, searchParams } = new URL(url);
    return [pathname, ...[...new Set(searchParams.keys())].sort()].join("\n");
  };
  const start = page.url();
  /** The address without what an earlier choice has put into it, because each can be chosen by itself. */
  const byItself = (url: string, before: string) => {
    const [now, old, first] = [url, before, start].map((one) => new URL(one)) as [URL, URL, URL];
    for (const [name, value] of old.searchParams)
      if (first.searchParams.get(name) !== value && now.searchParams.get(name) === value)
        now.searchParams.delete(name);
    return now.href;
  };
  const languageOf = () => page.evaluate(() => document.documentElement.lang);
  const language = await languageOf();
  const seen = new Set([...partsOf(first), namesIn(start)]);
  const found: Chosen[] = [];
  const layers = () =>
    page.locator("[role=dialog]:visible, [role=alertdialog]:visible, dialog[open]").count();
  const over = await layers();
  /** An option can open something that lies over the next choice. */
  const uncovered = async () => {
    if ((await layers()) > over) {
      await page.keyboard.press("Escape");
      await settled(page);
    }
  };
  for (const [at, field] of first.fields.entries()) {
    if (field.kind !== "choice") continue;
    // A part of a form that counts once more has the same choices.
    if (first.fields.findIndex((one) => one.path === field.path) !== at) continue;
    const place = page.locator(field.path).first();
    const form = first.forms[field.form];
    const alike = first.fields.filter(
      (one) => one.label === field.label && one.form === field.form,
    );
    const number = alike.indexOf(field);
    const key = [
      form?.title,
      form?.submit?.name,
      field.label,
      ...(number > 0 ? [number] : []),
    ].join("\n");
    // The filters of a list can stand in a form without a button, and "Person" on another page is another filter.
    const isInForm = Boolean(form?.submit);
    try {
      // What stands as buttons beside each other is pressed like every other button.
      if (!(await place.evaluate((one) => one.matches("select, [role=combobox]")))) continue;
      if (!isFirst(key, isInForm)) continue;
      const { names: all, now } = await namesOf(page, place);
      const names = [...new Set(all)].filter(Boolean);
      if (names.length < 2) continue;
      const before = page.url();
      const option = (name: string): Option => ({ path: field.path, of: field.label, name });
      /** So many options have brought nothing new since the last one that did. */
      let same = 0;
      for (const name of names) {
        if (name === now) continue;
        if (same === most) break;
        same++;
        if (!(await takeOption(page, option(name)))) continue;
        await settled(page);
        let url = byItself(page.url(), before);
        // It has led to another page, and nothing else of this one can be chosen there.
        if (new URL(url).pathname !== new URL(start).pathname) {
          found.push({ option: option(name), census: first, url });
          return found;
        }
        // Every label is another one now, and none of them is new.
        if ((await languageOf()) !== language) return found;
        took?.(option(name));
        const census: Census = await page.evaluate(takeCensus, known);
        if (daysIn(census).length > daysIn(first).length) {
          await fillDays(page, census);
          await settled(page);
          url = byItself(page.url(), before);
        }
        const has = [...partsOf(census), namesIn(url)];
        if (has.every((one) => seen.has(one))) continue;
        same = 0;
        for (const one of has) seen.add(one);
        found.push({ option: option(name), census, url });
        await uncovered();
      }
      // The choices after this one stand where they stood, and are there only with what was chosen at first.
      if (now && (await takeOption(page, option(now)))) await settled(page);
    } catch {
      // Something lies over it, or it has gone with what was chosen before.
      notDone?.(key, isInForm);
      await page.keyboard.press("Escape").catch(() => undefined);
    }
  }
  return found;
}
