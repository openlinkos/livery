import type { Page } from "playwright";

/**
 * Finds everything on a page that looks as if it could be pressed, presses it, and names what does not answer.
 *
 * Something looks pressable when it is a control by its element or its role, when it can be reached with Tab, when
 * the pointer turns into a hand over it, or when it changes under the pointer. An answer is anything that a person
 * notices: another address, something new on the page, a scroll, a text in the clipboard, a caret in a field.
 */
export interface Dead {
  what: string;
  why: string;
}

/** Marks what looks pressable, and tells how one of them can be found again. */
const find = (page: Page, inside: string) =>
  page.evaluate((inside) => {
    const controls =
      "a, button, summary, input, select, textarea, label, [role=button], [role=link], [role=tab], [role=radio], [role=checkbox], [role=switch], [role=combobox], [role=menuitem], [role=option], [tabindex]:not([tabindex='-1'])";
    /** What a style sheet changes under the pointer. */
    const hovered: string[] = [];
    const read = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSStyleRule && rule.selectorText.includes(":hover"))
          // The rule is about what is pointed at only when nothing follows it.
          for (const one of rule.selectorText.split(/,(?![^(]*\))/))
            if (/:hover(?!.*[\s>+~])/.test(one)) hovered.push(one.replaceAll(":hover", ""));
        const more = (rule as CSSGroupingRule).cssRules;
        if (more) read(more);
        if (rule instanceof CSSImportRule && rule.styleSheet) read(rule.styleSheet.cssRules);
      }
    };
    for (const sheet of document.styleSheets) read(sheet.cssRules);
    const matches = (one: Element, rule: string) => {
      try {
        return one.matches(rule);
      } catch {
        return false;
      }
    };
    const looks = (one: Element) => {
      if (one.matches(controls)) return true;
      const hand = getComputedStyle(one).cursor === "pointer";
      const above = one.parentElement && getComputedStyle(one.parentElement).cursor === "pointer";
      return (hand && !above) || hovered.some((rule) => matches(one, rule));
    };
    let count = 0;
    for (const one of document.querySelector(inside)?.querySelectorAll("*") ?? []) {
      if (!one.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (one.localName === "iframe" || !looks(one)) continue;
      // The field of a form behind a control that is drawn. Nobody sees or reaches it.
      if (one.closest("[aria-hidden=true]")) continue;
      // What lies in a control is pressed with it.
      if (!one.matches(controls) && one.closest(controls)) continue;
      (one as HTMLElement).dataset.press = String(count++);
    }
    return count;
  }, inside);

declare global {
  interface Window {
    heard: Set<string>;
  }
}

/** Notes everything that happens after a press. */
const listen = (page: Page) =>
  page.evaluate(() => {
    window.heard = new Set();
    const note = (what: string) => window.heard.add(what);
    new MutationObserver((all) => {
      // The mark of the pointer and of the press alone is not an answer.
      for (const { type, attributeName } of all)
        if (!/^data-(press|pressed|hovered)$/.test(attributeName ?? ""))
          note(attributeName ?? type);
    }).observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    document.addEventListener("toggle", () => note("toggle"), true);
    window.addEventListener("scroll", () => note("scroll"), true);
    window.addEventListener("hashchange", () => note("hash"));
    navigator.clipboard.writeText = async () => note("clipboard") && undefined;
  });

/** Presses everything in `inside`, and returns what did not answer. */
export async function pressAll(
  page: Page,
  inside = "body",
): Promise<{ count: number; dead: Dead[] }> {
  const dead: Dead[] = [];
  // The scripts of the page have seen how large everything is.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 50))),
  );
  const count = await find(page, inside);
  await listen(page);
  const origin = new URL(page.url()).origin;
  const known = new Map<string, boolean>();

  for (let index = 0; index < count; index++) {
    const one = page.locator(`[data-press="${index}"]`);
    // Something that was pressed before can have taken it away.
    if ((await one.count()) === 0) continue;
    const about = await one.evaluate((one: HTMLElement) => ({
      name: `<${one.localName}> ${(one.getAttribute("aria-label") ?? one.textContent ?? "").trim().slice(0, 60)}`,
      href: one instanceof HTMLAnchorElement ? one.getAttribute("href") : undefined,
      full: one instanceof HTMLAnchorElement ? one.href : "",
      off: one.matches(":disabled, [aria-disabled=true]"),
      chosen: one.matches("[aria-checked=true], [aria-selected=true], [aria-pressed=true]"),
      field: one.matches("input:not([type=checkbox], [type=radio]), textarea, select"),
      // A part that scrolls can be reached with Tab, so that the keys can scroll it.
      scrolls:
        one.matches("[tabindex]") &&
        (one.scrollWidth > one.clientWidth || one.scrollHeight > one.clientHeight),
      hand: getComputedStyle(one).cursor === "pointer",
    }));
    const say = (why: string) => dead.push({ what: about.name, why });
    if (about.off) {
      if (about.hand) say("cannot be used, and has the pointer of what can");
      continue;
    }
    // What is chosen already stays as it is, and shows that it is chosen.
    if (about.chosen || about.scrolls) continue;

    if (about.href !== undefined) {
      if (!about.href) {
        say("a link without an address");
        continue;
      }
      const to = new URL(about.full);
      const here = new URL(page.url());
      const same = to.origin === here.origin && to.pathname === here.pathname;
      if (same && to.hash) {
        const found = await page.evaluate(
          (id) => document.getElementById(id) !== null,
          decodeURIComponent(to.hash.slice(1)),
        );
        if (!found) say(`leads to ${to.hash}, which is not there`);
      } else if (to.origin === origin) {
        const path = to.pathname + to.search;
        if (!known.has(path)) known.set(path, (await page.request.get(path)).ok());
        if (!known.get(path)) say(`leads to ${path}, which is not there`);
        // The name of the site leads to the top of its first page, from there as well.
        const home = /^\/(zh\/?)?$/.test(to.pathname);
        if (same && !home && !to.search && !(await one.getAttribute("aria-current")))
          say("leads to the page on which it stands, and does not say so");
      } else if (to.protocol !== "https:") say(`leads to ${to.protocol}`);
      continue;
    }

    await one.scrollIntoViewIfNeeded().catch(() => undefined);
    await page.evaluate(() => window.heard.clear());
    const before = page.url();
    const pressed = await one
      .click({ timeout: 2000 })
      .then(() => true)
      .catch(() => false);
    if (!pressed) {
      say("cannot be reached: something lies over it, or it does not stand still");
      continue;
    }
    if (about.field && (await one.evaluate((one) => one === document.activeElement))) continue;
    const answered = await page
      .waitForFunction(() => window.heard.size > 0, null, { timeout: 600 })
      .then(() => true)
      .catch(() => page.url() !== before);
    if (!answered) say("nothing happens");
    // What was opened is closed again, so that it does not lie over the next one.
    if (await page.locator("[role=menu], [role=listbox], [role=dialog]").count())
      await page.keyboard.press("Escape");
  }
  return { count, dead };
}
