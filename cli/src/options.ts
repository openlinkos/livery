import type { Locator, Page } from "playwright";
import { type Census, takeCensus } from "./census.ts";

/** One option of a choice, so that it can be taken again after the page was loaded anew. */
export interface Option {
  /** Finds the choice. */
  path: string;
  /** Its label. */
  of: string;
  name: string;
}

const plain = (text: string) => text.replace(/\s+/g, " ").trim();
/** An application answers within a moment, or something lies over the field. */
const timeout = 2000;
/** What can be chosen in an open list. */
const shown = "[role=option]:visible:not([aria-disabled=true]):not([data-disabled])";

const isNative = (place: Locator) => place.evaluate((one) => one.matches("select"));

async function opened(page: Page, place: Locator): Promise<Locator> {
  const options = page.locator(shown);
  if ((await options.count()) === 0) await place.click({ timeout });
  await options
    .first()
    .waitFor({ timeout: 1500 })
    .catch(() => undefined);
  return options;
}

/** Everything that can be chosen in a choice. Its first line is the name of an option, and what follows explains it. */
async function namesOf(page: Page, place: Locator): Promise<string[]> {
  if (await isNative(place))
    return place.evaluate((one) =>
      [...(one as HTMLSelectElement).options]
        .filter((it) => !it.disabled)
        .map((it) => it.text.replace(/\s+/g, " ").trim()),
    );
  const names = (await (await opened(page, place)).allInnerTexts()).map(plain);
  await page.keyboard.press("Escape");
  return names;
}

/** Chooses an option. It says whether it was there. */
export async function takeOption(page: Page, { path, name }: Option): Promise<boolean> {
  const place = page.locator(path).first();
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
    await page.keyboard.press("Escape");
    return false;
  }
  await options.nth(at).click({ timeout });
  return true;
}

/** What a page shows after an option was chosen. */
export interface Chosen {
  option: Option;
  census: Census;
  url: string;
}

/** More than this many options are records, such as every machine that there is. */
const most = 24;

/**
 * Chooses each option of each choice, one after the other, and says which of them bring a field, a link or an address
 * that was not there before. A form for a card has other fields than one for a password, and a page that lays its kinds
 * into one choice has all of them as much as one with a button for each.
 *
 * `isFirst` says whether a choice was not gone through elsewhere already.
 */
export async function choicesOf(
  page: Page,
  known: string[],
  settled: (page: Page) => Promise<void>,
  isFirst: (key: string, isInForm: boolean) => boolean,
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
  for (const field of first.fields) {
    if (field.kind !== "choice") continue;
    const place = page.locator(field.path).first();
    try {
      // What stands as buttons beside each other is pressed like every other button.
      if (!(await place.evaluate((one) => one.matches("select, [role=combobox]")))) continue;
      const form = first.forms[field.form];
      const key = [form?.title, form?.submit?.name, field.label].join("\n");
      if (!isFirst(key, form !== undefined)) continue;
      const stood = await place.evaluate((one) =>
        one.matches("select")
          ? ((one as HTMLSelectElement).selectedOptions[0]?.text ?? "")
          : (one.textContent ?? ""),
      );
      const names = [...new Set(await namesOf(page, place))].filter(Boolean);
      if (names.length < 2 || names.length > most) continue;
      const before = page.url();
      const option = (name: string): Option => ({ path: field.path, of: field.label, name });
      for (const name of names) {
        if (name === plain(stood)) continue;
        if (!(await takeOption(page, option(name)))) continue;
        await settled(page);
        const url = byItself(page.url(), before);
        // It has led to another page, and nothing else of this one can be chosen there.
        if (new URL(url).pathname !== new URL(start).pathname) {
          found.push({ option: option(name), census: first, url });
          return found;
        }
        // Every label is another one now, and none of them is new.
        if ((await languageOf()) !== language) return found;
        const census: Census = await page.evaluate(takeCensus, known);
        const has = [...partsOf(census), namesIn(url)];
        if (has.every((one) => seen.has(one))) continue;
        for (const one of has) seen.add(one);
        found.push({ option: option(name), census, url });
      }
      const back = names.find((one) => one === plain(stood));
      if (back && (await takeOption(page, option(back)))) await settled(page);
    } catch {
      // Something lies over it, or it has gone with what was chosen before.
      await page.keyboard.press("Escape").catch(() => undefined);
    }
  }
  return found;
}
