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

/** What stands beside each other in a choice whose options are all in sight. */
const beside = "[role=radio], input[type=radio], button[aria-pressed]";

/** Of what a choice is made: a list of the browser, a button that opens a list, or options that stand beside each other. */
const madeOf = (place: Locator) =>
  place.evaluate((one) =>
    one.matches("select") ? "native" : one.matches("[role=combobox]") ? "list" : "beside",
  );

/**
 * The options that stand beside each other, each with its number among all that `selector` finds there. The box of the
 * browser that a style hides behind its own is none, and what stands in a group with a name of its own belongs to that.
 */
const besideIn = (place: Locator, selector = beside) =>
  place.evaluate((group, selector) => {
    const plain = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();
    const groups = "[role=radiogroup], fieldset, [role=group]";
    const isOwn = (one: Element) => {
      for (
        let up = one.parentElement?.closest(groups);
        up && up !== group && group.contains(up);
        up = up.parentElement?.closest(groups)
      )
        if (up.matches("[aria-label], [aria-labelledby], :has(> legend)")) return false;
      return true;
    };
    const isFree = (one: Element) =>
      one.checkVisibility({ visibilityProperty: true }) &&
      !one.closest("[aria-hidden=true], [inert]") &&
      !one.matches(":disabled, [aria-disabled=true], [data-disabled]");
    const all = [...group.querySelectorAll(selector)].flatMap((one, at) => {
      if (!isOwn(one) || !isFree(one)) return [];
      const [by = ""] = one.getAttribute("aria-labelledby")?.split(" ") ?? [];
      const label =
        document.getElementById(by) ??
        (one as HTMLInputElement).labels?.[0] ??
        one.closest("label") ??
        one;
      const pieces = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      let first = "";
      while (!first && pieces.nextNode()) first = plain(pieces.currentNode.nodeValue);
      const said = plain(one.getAttribute("aria-label"));
      const isOn =
        one instanceof HTMLInputElement
          ? one.checked
          : one.matches("[aria-checked=true], [aria-pressed=true]");
      return [{ at, isOn, first: said || first, whole: said || plain(label.textContent) }];
    });
    // The first piece is the name, and what stands under it explains it. Two can begin in the same way.
    const isEnough = new Set(all.map((one) => one.first)).size === all.length;
    return all.map(({ at, isOn, first, whole }) => ({ at, isOn, name: isEnough ? first : whole }));
  }, selector);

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
  const made = await madeOf(place);
  if (made === "beside") {
    const all = await besideIn(place);
    return { names: all.map((one) => one.name), now: all.find((one) => one.isOn)?.name };
  }
  const words = plain(await wordsIn(place));
  if (made === "native") {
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
  const made = await madeOf(place);
  if (made === "beside") {
    const own = (await besideIn(place)).find((one) => one.name === name);
    // A button that is pressed already would let go of it.
    if (!own || own.isOn) return own !== undefined;
    const one = place.locator(beside).nth(own.at);
    // A box that a style has made too small to be seen is pressed by its label.
    const label = await one.evaluateHandle((it) => (it as HTMLInputElement).labels?.[0] ?? it);
    await (label.asElement() ?? one).click({ timeout });
    return true;
  }
  if (made === "native") {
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

/** A choice of a page. */
export interface Choice {
  /** The same in every interface that has this form or this filter. */
  key: string;
  /** Its label. Radio buttons that stand in no group with a name have none. */
  label: string;
  /** Of the form in which it stands, with the button that sends it. */
  title: string;
  button: string;
}

/** What a caller knows of the choices of a page, and what it is told of them. */
interface Choosing {
  /** The page as it is now, when the caller has read it already. */
  first?: Census | undefined;
  /** Whether a choice was not gone through elsewhere already. `hasCome`: it is there only since an option was chosen. */
  isFirst: (choice: Choice, hasCome: boolean) => boolean;
  /** This one could not be gone through, or not to its end. */
  notDone?: (choice: Choice, why: string) => void;
  /** This option was chosen on the page as it was, whatever it brought. */
  took?: (option: Option) => void;
}

/** What a page shows after an option was chosen, or after one that only another one brings. */
export interface Chosen {
  options: Option[];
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

/** An option can bring another choice, and that one more. A form that grows with every option has no end. */
const deepest = 3;

const covered = "something lies over it, or it did not answer in time";
const left = "it was not there any more after another option had been chosen";
/** No other page and no other time changes this. */
export const unnamed = "its radio buttons stand in no group with a name";
/** The way to the other choices of its page ends with it. */
const leadsAway = "an option of a choice on its page leads to another page";
const speaksOther = "an option of a choice on its page changes the language";
export const isAway = (why: string) => why === leadsAway || why === speaksOther;

function choicesIn({ fields, forms }: Census): (Choice & { path: string })[] {
  return fields.flatMap((field, at) => {
    if (field.kind !== "choice") return [];
    // A part of a form that counts once more has the same choices.
    if (fields.findIndex((one) => one.path === field.path) !== at) return [];
    const { title = "", submit } = forms[field.form] ?? {};
    const { label, path } = field;
    const alike = fields.filter((one) => one.label === label && one.form === field.form);
    const number = alike.indexOf(field);
    const key = [title, submit?.name, label, ...(number > 0 ? [number] : [])].join("\n");
    return [{ key, label, title, button: submit?.name ?? "", path }];
  });
}

/** Radio buttons, but for one in each row, which stands for the record of that row. */
const radios = ":is([role=radio], input[type=radio]):not(tr *, [role=row] *)";

/** Forms with radio buttons that stand in no group with a name. No census has a field for these. */
async function unnamedIn(page: Page, { forms }: Census): Promise<Choice[]> {
  const found: Choice[] = [];
  for (const { title, submit, path } of forms)
    if (submit && (await besideIn(page.locator(path).first(), radios)).length > 1) {
      const button = submit.name;
      found.push({ key: [title, button, ""].join("\n"), label: "", title, button });
    }
  return found;
}

/** Every choice that stands on a page as it is, and those that nobody can go through. */
export const choicesOn = async (page: Page, census: Census): Promise<Choice[]> => [
  ...(await unnamedIn(page, census)),
  ...choicesIn(census).map(({ path: _, ...one }) => one),
];

/**
 * Chooses each option of each choice, one after the other, and says which of them bring a field, a link or an address
 * that was not there before. A form for a card has other fields than one for a password, and a page that lays its kinds
 * into one choice has all of them as much as one with a button for each. It does the same whatever a choice is made of,
 * because the interface before can have a list where the one of now has radio buttons.
 */
export async function choicesOf(
  page: Page,
  known: KnownForm[],
  settled: (page: Page) => Promise<void>,
  { first: read, isFirst, notDone, took }: Choosing,
): Promise<Chosen[]> {
  const take = (): Promise<Census> => page.evaluate(takeCensus, known);
  const first = read ?? (await take());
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
  /** Why nothing else on this page can be chosen. */
  let away: string | undefined;

  /** Chooses each option of one choice, and says why when that was not possible. */
  const goThrough = async (
    { key, label, path }: ReturnType<typeof choicesIn>[number],
    census: Census,
    chosen: Option[],
  ): Promise<string | undefined> => {
    if (away) return away;
    const all = choicesIn(await take());
    // What an earlier choice has left on the page can stand before this one.
    const here = all.find((one) => one.key === key) ?? all.find((one) => one.path === path);
    if (!here) return left;
    const place = page.locator(here.path).first();
    // Nobody can choose anything in it.
    if (await place.isDisabled()) return undefined;
    const { names, now } = await namesOf(page, place);
    const others = [...new Set(names)].filter((one) => one && one !== now);
    if (others.length === 0 || names.length < 2) return undefined;
    const before = page.url();
    const choose = (name: string) => takeOption(page, { path: here.path, of: label, name });
    /** So many options have brought nothing new since the last one that did. */
    let same = 0;
    for (const name of others) {
      if (same === most) break;
      same++;
      if (!(await choose(name))) continue;
      await settled(page);
      const option = { path, of: label, name };
      const options = [...chosen, option];
      let url = byItself(page.url(), before);
      // It has led to another page, and nothing else of this one can be chosen there.
      if (new URL(url).pathname !== new URL(start).pathname) {
        found.push({ options, census: first, url });
        away = leadsAway;
        return away;
      }
      // Every label is another one now, and none of them is new.
      if ((await languageOf()) !== language) {
        if (now && (await choose(now))) await settled(page);
        if ((await languageOf()) === language) return undefined;
        away = speaksOther;
        return away;
      }
      if (chosen.length === 0) took?.(option);
      const brought = await take();
      if (daysIn(brought).length > daysIn(census).length) {
        await fillDays(page, brought);
        await settled(page);
        url = byItself(page.url(), before);
      }
      const has = [...partsOf(brought), namesIn(url)];
      if (has.every((one) => seen.has(one))) continue;
      same = 0;
      for (const one of has) seen.add(one);
      found.push({ options, census: brought, url });
      if (options.length < deepest) await through(brought, options, census);
      if (away) return away;
      await uncovered();
    }
    // The choices after this one stand where they stood, and are there only with what was chosen at first.
    if (now && (await choose(now))) await settled(page);
    return undefined;
  };

  /** Goes through the choices of a page, or through those that have come with an option. */
  const through = async (census: Census, chosen: Option[], before?: Census) => {
    // A form can get its button only after a change. Its choices have other keys then, and are still the same ones.
    const old = before ? choicesIn(before) : [];
    const isOld = ({ key, path, label }: (typeof old)[number]) =>
      old.some((one) => one.key === key || (one.path === path && one.label === label));
    const all = choicesIn(census).filter((one) => !isOld(one));
    // What leads to another page comes last, because nothing else can be chosen after it: a choice that is in no form,
    // such as one of the area to work in, and of these one that stands as buttons, such as from days to weeks.
    const isList = await page.evaluate(
      (all) => all.map((one) => document.querySelector(one)?.matches("select, [role=combobox]")),
      all.map((one) => one.path),
    );
    const inOrder = [
      ...all.filter((one) => one.button),
      ...all.filter((one, at) => !one.button && isList[at]),
      ...all.filter((one, at) => !one.button && !isList[at]),
    ];
    for (const one of inOrder) {
      const { path: _, ...choice } = one;
      if (!isFirst(choice, chosen.length > 0)) continue;
      const why = await goThrough(one, census, chosen).catch(async () => {
        await page.keyboard.press("Escape").catch(() => undefined);
        return covered;
      });
      if (why) notDone?.(choice, why);
    }
  };
  for (const one of await unnamedIn(page, first)) if (isFirst(one, false)) notDone?.(one, unnamed);
  await through(first, []);
  return found;
}
