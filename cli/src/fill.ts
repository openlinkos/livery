import type { Locator, Page } from "playwright";
import { type Census, type FieldSeen, type KnownForm, takeCensus } from "./census.ts";
import type { Step } from "./project.ts";
import { isBare, listsOf, move, nameOf, tickIn } from "./ticks.ts";
import { numberOf, settled } from "./visit.ts";

/** What was put into a field. */
export interface Typed {
  label: string;
  value: string;
}

export interface Filled {
  typed: Typed[];
  /** The same as somebody would write it down, to do it again. */
  steps: Step[];
  /** Fields into which nothing could be put, and why. */
  failed: string[];
  /** What stood in a field before, by the field. */
  stood: Map<string, string>;
}

const plain = (text: string) => text.replace(/\s+/g, " ").trim();
const texts: Partial<Record<FieldSeen["kind"], string>> = {
  email: "trial@example.org",
  tel: "+44 20 7946 0123",
  url: "https://example.org/trial",
  password: "Trial-2026-word",
};
/** What most fields for a name take, also those that take only small letters. */
const simple = "trial";
/** An entry that stands for no choice. */
const nothing = /^(all|any|every|none|no |choose|select|please|–|-|—|全部|所有|不限|请选择|无)/i;

/** The words of the first entry of an open list that can be chosen, or of the one that is wanted, after it was pressed. */
async function choose(page: Page, wanted?: string): Promise<string | undefined> {
  const options = page.locator(
    "[role=option]:visible:not([aria-disabled=true]):not([data-disabled]):not([aria-selected=true])",
  );
  await options
    .first()
    .waitFor({ timeout: 1500 })
    .catch(() => undefined);
  const names = (await options.allInnerTexts()).map(plain);
  const same = wanted ? names.indexOf(wanted) : -1;
  const at = same >= 0 ? same : names.findIndex((one) => one && !nothing.test(one));
  if (at < 0) return undefined;
  await options.nth(at).click();
  // Its first line is its name. What stands under it explains it.
  return (await options.count()) > 0 || names[at] ? names[at] : undefined;
}

/** The list of a field that takes several stays open after a choice, and can lie over the button of the form. */
async function closeList(page: Page, field: Locator) {
  await settled(page);
  const isOpen = await field
    .evaluate((one) => one.matches("[aria-expanded=true]"), undefined, { timeout: 1000 })
    .catch(() => false);
  if (isOpen) await page.keyboard.press("Escape");
}

export interface Hints {
  /** What the form said about a field when it did not take the first value. */
  complaints?: Record<string, string>;
  /** The forms of the interface before. */
  known?: KnownForm[];
  /** What was put into the same form of the interface before, by the label. A choice without a value was left alone. */
  like?: Map<string, string>;
  /** Nothing is ticked in a list of several, to see what the form says then. */
  isBare?: boolean;
}

/** What somebody put into each field, from the steps that were written down. */
export function valuesIn(steps: Step[]): Map<string, string> {
  const values = new Map<string, string>();
  for (const [at, one] of steps.entries()) {
    const next = steps[at + 1];
    if (typeof one === "object" && "fill" in one) values.set(one.fill, one.with);
    // An earlier version of the command wrote a choice as two presses.
    else if (typeof one === "object" && "press" in one && !values.has(one.press))
      values.set(one.press, typeof next === "object" && "press" in next ? next.press : one.press);
  }
  return values;
}

/** The largest number that a complaint names, such as in "At least €64,000". */
const numberIn = (words: string) =>
  Math.max(
    0,
    ...[...words.matchAll(/\d[\d,.\s]*\d|\d/g)].map((one) => Number(one[0].replace(/[,.\s]/g, ""))),
  );

async function fill(
  page: Page,
  field: FieldSeen,
  place: Locator,
  days: number,
  complaint: string,
  like?: Map<string, string>,
): Promise<{ value?: string; steps: Step[] }> {
  const { label, kind } = field;
  const wanted = complaint ? undefined : like?.get(label);
  // Two forms can only be compared when the same is chosen in both, or the same is left as it stands.
  if (kind === "choice" && like && !complaint && !wanted) return { steps: [] };
  switch (kind) {
    case "text":
    case "email":
    case "tel":
    case "url":
    case "password": {
      // Where a field proposes values, others are not always known to it.
      const proposed = await place.evaluate((one) => {
        const all = one instanceof HTMLInputElement ? [...(one.list?.options ?? [])] : [];
        return all.find((it) => it.value.trim() && !it.disabled)?.value;
      });
      const value =
        wanted ??
        proposed ??
        texts[kind] ??
        (complaint ? simple : `Trial of ${label.slice(0, 24)}`);
      if (await place.evaluate((one) => (one as HTMLElement).isContentEditable))
        await place.pressSequentially(value);
      else await place.fill(value);
      return { value, steps: [{ fill: label, with: value }] };
    }
    case "number": {
      if (await place.evaluate((one) => one.matches("[type=range], [role=slider]"))) {
        await place.press("ArrowRight");
        return { steps: [] };
      }
      const now = Number((await place.inputValue()).replace(/[^\d.-]/g, ""));
      const wanted = complaint ? numberIn(complaint) || 100 : now ? now + 1 : 100;
      const [least, most] = await place.evaluate((one) =>
        ["min", "max"].map((name) =>
          Number.parseFloat(one.getAttribute(name) ?? one.getAttribute(`aria-value${name}`) ?? ""),
        ),
      );
      const allowed = Math.max(least || 0, most ? Math.min(most, wanted) : wanted);
      // The largest one is there already. One less is another.
      const value = String(allowed === now && now > (least || 0) ? now - 1 : allowed);
      await place.fill(value);
      await place.press("Tab");
      return { value, steps: [{ fill: label, with: value }] };
    }
    case "yes-no": {
      // Several boxes can be one field in one interface, and a field each in the other.
      const isWanted = like && (like.has(label) || [...like.values()].includes(label));
      if (!field.required && !complaint && !isWanted) return { steps: [] };
      if (isWanted && (await place.isChecked().catch(() => false))) return { steps: [] };
      await place.click();
      return { steps: [{ press: label }] };
    }
    case "file":
      await place.setInputFiles({
        name: "trial.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Trial"),
      });
      return { value: "trial.txt", steps: [] };
    case "choice": {
      if (await place.evaluate((one) => one.matches("select"))) {
        const names = await place.evaluate((one) =>
          [...(one as HTMLSelectElement).options]
            .filter((it) => !it.disabled && !it.selected && it.value)
            .map((it) => it.text),
        );
        const name = names.find((one) => plain(one) === wanted) ?? names[0];
        if (!name) return { steps: [] };
        await place.selectOption({ label: name });
        return { value: name, steps: [{ fill: label, with: plain(name) }] };
      }
      if (await place.evaluate((one) => one.matches("[role=combobox]"))) {
        await place.click();
        let value = await choose(page, wanted);
        if (!value) {
          await place.press("ArrowDown");
          value = await choose(page, wanted);
        }
        if (!value) {
          // Nothing to choose from. The open list would lie over the rest of the form.
          if (await page.locator("[role=listbox]:visible").count())
            await page.keyboard.press("Escape");
          return { steps: [] };
        }
        await closeList(page, place);
        return { value, steps: [{ fill: label, with: value }] };
      }
      // A set of buttons has one that is chosen already, more often than not.
      const same = wanted
        ? place.getByRole("radio", { name: wanted }).or(place.getByRole("button", { name: wanted }))
        : undefined;
      const isThere = same !== undefined && (await same.count()) > 0;
      if (
        !isThere &&
        (await place.locator("[aria-checked=true], [aria-pressed=true], :checked").count())
      )
        return { steps: [] };
      const first = (isThere ? same : place.locator("[role=radio], [type=radio], button")).first();
      const value = await nameOf(first);
      await first.click();
      return { value, steps: value ? [{ fill: label, with: value }] : [] };
    }
    case "choices": {
      const box = place
        .locator("[role=checkbox]:visible, input[type=checkbox]:not([aria-hidden=true])")
        .and(
          page.locator(
            ":not([aria-disabled=true]):not([data-disabled]):not(:disabled):not([aria-checked=true])",
          ),
        )
        .first();
      if ((await box.count()) === 0) return { steps: [] };
      const name = await nameOf(box);
      await box.click();
      return { ...(name && { value: name }), steps: [{ press: name }] };
    }
    case "day": {
      if (await place.evaluate((one) => one.matches("input"))) {
        const type = await place.getAttribute("type");
        const day = new Date(Date.now() + (30 + days) * 86_400_000).toISOString();
        const long = { date: 10, month: 7, "datetime-local": 16 }[type ?? ""] ?? 10;
        await place.fill(day.slice(0, long));
        return { steps: [{ fill: label, with: day.slice(0, long) }] };
      }
      await place.click();
      const free = page.locator(
        "[role=gridcell]:visible:not([data-disabled]):not([aria-disabled=true]) button:not(:disabled):not([aria-disabled=true]), button[role=gridcell]:visible:not(:disabled)",
      );
      await free
        .first()
        .waitFor({ timeout: 1500 })
        .catch(() => undefined);
      const many = await free.count();
      if (many === 0) return { steps: [{ press: label }] };
      const day = free.nth(Math.min(days, many - 1));
      const name = (await day.getAttribute("aria-label")) ?? plain(await day.innerText());
      await day.click();
      return { steps: [{ press: label }, { press: name }] };
    }
  }
}

/** What a field is called may be the name of others too. It is counted before anything in the form is different. */
async function namedStep(page: Page, { kind, label }: FieldSeen, place: Locator) {
  if (["yes-no", "choices", "file"].includes(kind)) return (one: Step) => one;
  const number = await numberOf(page, label, place).catch(() => undefined);
  return (one: Step): Step =>
    number && typeof one === "object" && "fill" in one ? { ...one, number } : one;
}

/** Fields with their labels, and which of those with the same label each is. */
function numbered(fields: FieldSeen[], form: number): { field: FieldSeen; key: string }[] {
  const many = new Map<string, number>();
  return fields
    .filter((one) => one.form === form)
    .map((field) => {
      const before = many.get(field.label) ?? 0;
      many.set(field.label, before + 1);
      return { field, key: `${field.label}\n${before}` };
    })
    .filter(({ key }) => Number(key.split("\n")[1]) < mostAlike);
}
/** A form can add an empty field whenever the last one is full. */
const mostAlike = 8;
const isClosed = (place: Locator) =>
  place.evaluate((one) => one.matches(":disabled, [aria-disabled=true], [readonly]"));
const isSeveral = (place: Locator) => place.evaluate((one) => one.matches("select[multiple]"));
const reasonOf = (error: unknown) => (error as Error).message.split("\n")[0];

/**
 * Puts something allowed into every field of a form, or only into those that it complains about. The page is
 * counted anew for each, because it changes.
 */
export async function fillIn(page: Page, at: number, hints: Hints = {}): Promise<Filled> {
  const { complaints = {}, known = [] } = hints;
  const done: Filled = { typed: [], steps: [], failed: [], stood: new Map() };
  const seen = new Set<string>();
  let days = 0;
  for (let more = 0; more < 60; more++) {
    const census: Census = await page.evaluate(takeCensus, known);
    const next = numbered(census.fields, at).find(
      ({ field, key }) => !seen.has(key) && (!hints.complaints || field.label in complaints),
    );
    if (!next) break;
    const { field } = next;
    seen.add(next.key);
    const place = page.locator(field.path);
    try {
      if (await isClosed(place)) continue;
      if (hints.isBare && (field.kind === "choices" || (await isSeveral(place)))) continue;
      if (field.kind === "day") days += 3;
      if (field.kind === "text") {
        const stood = await place.evaluate((one) => (one as HTMLInputElement).value ?? "");
        if (stood) done.stood.set(next.key, stood);
      }
      const asNamed = await namedStep(page, field, place);
      const { value, steps } = await fill(
        page,
        field,
        place,
        days + (complaints[field.label] ? 6 : 0),
        complaints[field.label] ?? "",
        hints.like,
      );
      if (value) done.typed.push({ label: field.label, value });
      done.steps.push(...steps.map(asNamed));
      await settled(page);
    } catch (error) {
      done.failed.push(`${field.label}: ${reasonOf(error)}`);
    }
  }
  return done;
}

/** One more thing to do in a form. It says what it did, or nothing when there was nothing to do. */
type Attempt = (field: FieldSeen, place: Locator, stood?: string) => Promise<Step[]>;

/** An application answers within a moment, or something lies over the field. */
const timeout = 2000;
const tick: Attempt = async ({ kind, label }, place) => {
  if (kind !== "yes-no" || (await place.isChecked())) return [];
  await place.click({ timeout });
  return [{ press: label }];
};
const chooseAnother: Attempt = async ({ kind, label }, place) => {
  if (kind !== "choice") return [];
  if (await place.evaluate((one) => one.matches("select"))) {
    const other = await place.evaluate(
      (one) =>
        [...(one as HTMLSelectElement).options].find(
          (it) => !it.disabled && !it.selected && it.value,
        )?.text,
    );
    if (!other) return [];
    await place.selectOption({ label: other });
    return [{ fill: label, with: plain(other) }];
  }
  if (await place.evaluate((one) => one.matches("[role=combobox]"))) {
    await place.click({ timeout });
    const other = await choose(place.page());
    if (other) await closeList(place.page(), place);
    else await place.page().keyboard.press("Escape");
    return other ? [{ fill: label, with: other }] : [];
  }
  const others = place
    .locator("[type=radio], [role=radio], button[aria-pressed]")
    .and(place.page().locator(":not(:disabled, [aria-disabled=true], :checked)"))
    .and(place.page().locator(":not([aria-checked=true], [aria-pressed=true])"));
  if ((await others.count()) === 0) return [];
  const other = others.first();
  const name = await nameOf(other);
  await other.click({ timeout });
  return name ? [{ fill: label, with: name }] : [];
};
/** What stood there before has the form that is needed. A field that was empty takes a simple name, if any. */
const write: Attempt = async ({ kind, label }, place, stood = simple) => {
  if (kind !== "text" || (await place.evaluate((one) => !one.matches("input")))) return [];
  if (!(await place.inputValue()).toLowerCase().startsWith("trial of ")) return [];
  await place.fill(stood);
  return [{ fill: label, with: stood }];
};

/**
 * Goes on with a form whose button stays switched off although every field has something in it. Such a form does not
 * say what it still needs, so one thing after the other is tried until the button can be pressed: an entry of a table
 * or a list, a box, a simpler name, another choice than the one that is there, a box beside the form, and then the
 * other boxes.
 */
export async function goOn(
  page: Page,
  at: number,
  isReady: () => Promise<boolean>,
  {
    known = [],
    stood,
    wanted = [],
  }: { known?: KnownForm[]; stood: Filled["stood"]; wanted?: string[] },
): Promise<Filled> {
  const done: Filled = { typed: [], steps: [], failed: [], stood };
  const fieldsAt = async (form: number) =>
    numbered((await page.evaluate(takeCensus, known)).fields, form);
  /** Says whether the button can be pressed now. */
  const attempt = async (attempt: Attempt, form: number, most: number) => {
    const tried = new Set<string>();
    for (let did = 0; did < most; ) {
      const next = (await fieldsAt(form)).find(({ key }) => !tried.has(key));
      if (!next) return false;
      tried.add(next.key);
      const place = page.locator(next.field.path);
      try {
        if (await isClosed(place)) continue;
        const asNamed = await namedStep(page, next.field, place);
        const steps = (await attempt(next.field, place, stood.get(next.key))).map(asNamed);
        if (steps.length === 0) continue;
        did++;
        done.steps.push(...steps);
        for (const one of steps)
          if (typeof one === "object" && "with" in one)
            done.typed.push({ label: next.field.label, value: one.with });
        await settled(page);
      } catch (error) {
        done.failed.push(`${next.field.label}: ${reasonOf(error)}`);
      }
      if (await isReady()) return true;
    }
    return false;
  };
  const { forms } = await page.evaluate(takeCensus, known);
  const isOver = forms[at]?.over;
  /** One entry in each list whose entries are no fields. */
  const inLists = async () => {
    const listed = async () => (await listsOf(page, at, known)).filter((one) => one.isApart);
    for (const { name } of (await listed()).filter(isBare).slice(0, 4)) {
      const list = (await listed()).find((one) => one.name === name);
      if (!list) continue;
      try {
        const did = await tickIn(page, list, wanted);
        if ("why" in did) continue;
        done.steps.push(...did.steps);
        if (await isReady()) return true;
        const form = (await page.evaluate(takeCensus, known)).forms[at];
        if (!form) return false;
        const between = { form: form.path, list: list.path, wasOff: did.wasOff };
        const moved = await move(page, between, form.submit?.path ?? form.path);
        done.steps.push(...moved);
        if (moved.length > 0 && (await isReady())) return true;
      } catch (error) {
        done.failed.push(`${name}: ${reasonOf(error)}`);
      }
    }
    return false;
  };
  (await inLists()) ||
    (await attempt(tick, at, 1)) ||
    (await attempt(write, at, 12)) ||
    (await attempt(chooseAnother, at, 6)) ||
    (!isOver && (await attempt(tick, -1, 2))) ||
    (await attempt(tick, at, 12));
  return done;
}

/** The fields that a form finds wrong, with what it says about each. */
export const complaintsOf = (page: Page): Promise<Record<string, string>> =>
  page.evaluate(() => {
    const wordsAt = (one: Element, name: string) =>
      (one.getAttribute(name) ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
        .filter(Boolean);
    const found: Record<string, string> = {};
    const wrong =
      "[aria-invalid=true], [data-invalid]:is(input, select, textarea, button, [role=combobox], [role=group], [role=radiogroup]), :user-invalid:not(form, fieldset)";
    for (const one of document.querySelectorAll<HTMLInputElement>(wrong)) {
      if (one.closest("[aria-hidden=true]")) continue;
      const own = wordsAt(one, "aria-labelledby").filter((it) => !one.textContent?.includes(it));
      const label =
        one.getAttribute("aria-label") ?? own[0] ?? one.labels?.[0]?.textContent?.trim() ?? "";
      if (label)
        found[label.replace(/\s+/g, " ")] =
          wordsAt(one, "aria-errormessage")[0] ||
          wordsAt(one, "aria-describedby").join(" ") ||
          one.validationMessage ||
          "";
    }
    return found;
  });
