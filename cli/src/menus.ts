import type { ElementHandle, Page } from "playwright";
import { readPage } from "./census.ts";
import { settled } from "./visit.ts";

/** What opens a menu or a list of options, or folds something out. */
const openers = [
  "[aria-haspopup]",
  "[role=combobox]",
  "[aria-expanded=false]",
  "details:not([open]) > summary",
]
  .map((one) => `${one}:visible`)
  .join(", ");
/** Of a menu that stands in each row two are opened, and of all on a page this many. */
const most = { alike: 2, all: 12 };
const timeout = 1500;

/**
 * What comes into sight on a page when its menus and lists are opened one after the other, by the name of what opens
 * them. It presses nothing in them.
 */
export async function openedIn(page: Page): Promise<Map<string, string[]>> {
  const found = new Map<string, string[]>();
  const wordsNow = async () => (await page.evaluate(readPage, true)).words;
  const first = new Set(await wordsNow());
  const url = page.url();
  const handles = (await page.locator(openers).elementHandles()) as ElementHandle<HTMLElement>[];
  const all = await Promise.all(
    handles.map(async (handle) => ({
      handle,
      ...(await handle.evaluate((one) => {
        const parts: string[] = [];
        for (let it: Element | null = one; it; it = it.parentElement) parts.push(it.tagName);
        return {
          name: (one.getAttribute("aria-label") || one.textContent || "").trim(),
          kind: `${one.className} ${parts.join()}`,
          isAround: one.closest("header, nav, [role=banner], [role=navigation]") !== null,
          // Whoever presses a field in which one types wants to type.
          isOff: one.matches("input, textarea, :disabled, [aria-disabled=true]"),
        };
      })),
    })),
  );
  // What stands around every page comes last, because it is not of this one.
  all.sort((one, other) => Number(one.isAround) - Number(other.isAround));
  const [alike, names] = [new Map<string, number>(), new Map<string, number>()];
  const count = (all: Map<string, number>, key: string) => {
    all.set(key, (all.get(key) ?? 0) + 1);
    return all.get(key) ?? 0;
  };
  let pressed = 0;
  for (const { handle, name, kind, isOff } of all) {
    if (isOff || pressed >= most.all || count(alike, kind) > most.alike) continue;
    pressed++;
    const isOpen = () =>
      handle.evaluate((one) => one.getAttribute("aria-expanded") === "true").catch(() => false);
    try {
      await handle.click({ timeout });
      await settled(page);
      // It has led to another page after all.
      if (page.url().split(/[?#]/)[0] !== url.split(/[?#]/)[0]) break;
      const came = (await wordsNow()).filter((one) => !first.has(one));
      const key = `${name} ${count(names, name)}`;
      if (came.length > 0) found.set(key, came);
      await page.keyboard.press("Escape");
      if (await isOpen()) await handle.click({ timeout });
      for (let turn = 0; turn < 20 && (await isOpen()); turn++) await page.waitForTimeout(50);
    } catch {
      // Something lies over it, or it has gone.
      await page.keyboard.press("Escape").catch(() => undefined);
    }
  }
  // The options of a list of the browser itself can be read without opening it.
  for (const { name, options } of await page.locator("select:visible").evaluateAll((all) =>
    all.map((one) => ({
      name: one.getAttribute("name") ?? "",
      options: [...(one as HTMLSelectElement).options].map((it) => it.text.trim()),
    })),
  ))
    found.set(`select ${name} ${count(names, name)}`, options);
  return found;
}

/** What the same menus say now that they did not say before, and the other way round. */
export function openedOther(before: Map<string, string[]>, now: Map<string, string[]>): string[] {
  const other: string[] = [];
  for (const [name, was] of before) {
    const is = now.get(name);
    if (!is) continue;
    other.push(...is.filter((one) => !was.includes(one)).map((one) => `+${one}`));
    other.push(...was.filter((one) => !is.includes(one)).map((one) => `-${one}`));
  }
  return other;
}
