import type { Locator, Page } from "playwright";
import { type Census, type FieldSeen, takeCensus } from "./census.ts";
import type { Step } from "./project.ts";
import { settled } from "./visit.ts";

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
}

const plain = (text: string) => text.replace(/\s+/g, " ").trim();
const texts: Partial<Record<FieldSeen["kind"], string>> = {
  email: "trial@example.org",
  tel: "+44 20 7946 0123",
  url: "https://example.org/trial",
  password: "Trial-2026-word",
};
/** An entry that stands for no choice. */
const nothing = /^(all|any|every|none|no |choose|select|please|–|-|—|全部|所有|不限|请选择|无)/i;

/** The words of the first entry of an open list that can be chosen, after it was pressed. */
async function choose(page: Page): Promise<string | undefined> {
  const options = page.locator(
    "[role=option]:visible:not([aria-disabled=true]):not([data-disabled]):not([aria-selected=true])",
  );
  await options
    .first()
    .waitFor({ timeout: 1500 })
    .catch(() => undefined);
  const names = (await options.allInnerTexts()).map(plain);
  const at = names.findIndex((one) => one && !nothing.test(one));
  if (at < 0) return undefined;
  await options.nth(at).click();
  // Its first line is its name. What stands under it explains it.
  return (await options.count()) > 0 || names[at] ? names[at] : undefined;
}

export interface Hints {
  /** What the form said about a field when it did not take the first value. */
  complaints?: Record<string, string>;
  /** Names of buttons that send a form, from the interface before. */
  known?: string[];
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
): Promise<{ value?: string; steps: Step[] }> {
  const { label, kind } = field;
  switch (kind) {
    case "text":
    case "email":
    case "tel":
    case "url":
    case "password": {
      const value = texts[kind] ?? `Trial of ${label.slice(0, 24)}`;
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
    case "yes-no":
      if (!field.required && !complaint) return { steps: [] };
      await place.click();
      return { steps: [{ press: label }] };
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
        if (!names[0]) return { steps: [] };
        await place.selectOption({ label: names[0] });
        return { value: names[0], steps: [{ fill: label, with: names[0] }] };
      }
      if (await place.evaluate((one) => one.matches("[role=combobox]"))) {
        await place.click();
        let value = await choose(page);
        if (!value) {
          await place.press("ArrowDown");
          value = await choose(page);
        }
        if (!value) {
          // Nothing to choose from. The open list would lie over the rest of the form.
          if (await page.locator("[role=listbox]:visible").count())
            await page.keyboard.press("Escape");
          return { steps: [] };
        }
        return { value, steps: [{ press: label }, { press: value }] };
      }
      // A set of buttons has one that is chosen already, more often than not.
      if (await place.locator("[aria-checked=true], [aria-pressed=true], :checked").count())
        return { steps: [] };
      const first = place.locator("[role=radio], [type=radio], button").first();
      const value = plain(await first.innerText().catch(() => ""));
      await first.click();
      return { value, steps: value ? [{ press: value }] : [] };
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
      // The first piece of its label is its name. What stands beside it explains it.
      const name = plain(
        await box.evaluate((one) => {
          const own = one.getAttribute("aria-label");
          if (own) return own;
          const by = document.getElementById(
            one.getAttribute("aria-labelledby")?.split(" ")[0] ?? "",
          );
          const label = by ?? (one as HTMLInputElement).labels?.[0] ?? one.closest("label");
          const texts = label && document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
          while (texts?.nextNode())
            if (texts.currentNode.nodeValue?.trim()) return texts.currentNode.nodeValue;
          return "";
        }),
      );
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

/**
 * Puts something allowed into every field of a form, or only into those that it complains about. The page is
 * counted anew for each, because it changes.
 */
export async function fillIn(page: Page, at: number, hints: Hints = {}): Promise<Filled> {
  const { complaints = {}, known = [] } = hints;
  const done: Filled = { typed: [], steps: [], failed: [] };
  const seen = new Set<string>();
  let days = 0;
  for (let more = 0; more < 60; more++) {
    const census: Census = await page.evaluate(takeCensus, known);
    const field = census.fields.find(
      (one) =>
        one.form === at && !seen.has(one.label) && (!hints.complaints || one.label in complaints),
    );
    if (!field) break;
    seen.add(field.label);
    const place = page.locator(field.path);
    try {
      if (await place.evaluate((one) => one.matches(":disabled, [aria-disabled=true], [readonly]")))
        continue;
      if (field.kind === "day") days += 3;
      const { value, steps } = await fill(
        page,
        field,
        place,
        days + (complaints[field.label] ? 6 : 0),
        complaints[field.label] ?? "",
      );
      if (value) done.typed.push({ label: field.label, value });
      done.steps.push(...steps);
      await settled(page);
    } catch (error) {
      done.failed.push(`${field.label}: ${(error as Error).message.split("\n")[0]}`);
    }
  }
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
