import { pagination } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent, page as window } from "vitest/browser";
import { findParts, getPart, mount, there } from "../mount.ts";
import { slidesCheck } from "../shared/moves.ts";
import { spoken } from "../shared/spoken.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Pages of sign-ins", count: 1204, pageSize: 50 };
const more = { label: "More sign-ins", shown: 50, count: 120 };

/** The words that are heard. */
const pressable = (name: string) => {
  const found = there(getPart(pagination, "root").querySelectorAll<HTMLElement>("button, a")).find(
    (element) => element.getAttribute("aria-label") === name || spoken(element) === name,
  );
  if (!found) throw new Error(`nothing to press named “${name}”`);
  return found;
};
const range = () => getPart(pagination, "range").textContent;
/** The numbers as they stand there, with an underscore for a gap and brackets around the current. */
const numbers = () =>
  there(getPart(pagination, "pages").children)
    .map((entry) => {
      const [words] = spoken(entry).match(/\d+/) ?? ["_"];
      return entry.hasAttribute("data-current") ? `[${words}]` : words;
    })
    .join(" ");

const one = { props: { count: 3, pageSize: 10 } };

export const paginationSuite = defineSuite(pagination, {
  base,
  reach: {
    pages: { props: {} },
    page: { props: {} },
    gap: { props: { defaultPage: 12 } },
    current: { props: { page: 2 } },
  },
  without: { pages: one, page: one, gap: one },
  checks: {
    slides: slidesCheck(pagination, {
      part: "page",
      from: { ...base, page: 1 },
      to: { ...base, page: 2 },
    }),
    semantics: {
      requires: "is a named landmark with named buttons, and says which page is the current one",
      async run(target) {
        await mount(target, "Pagination", { ...base, page: 3 });
        const root = getPart(pagination, "root");
        expect(root).toHaveRole("navigation");
        expect(root).toHaveAccessibleName("Pages of sign-ins");
        expect(pressable("Previous page"), "the button before").toHaveRole("button");
        expect(pressable("Next page"), "the button after").toHaveRole("button");
        const current = there(root.querySelectorAll('[aria-current="page"]'));
        expect(current, "current pages").toHaveLength(1);
        expect(current[0]).toHaveAccessibleName("Page 3");
      },
    },
    range: {
      requires: "says which entries are shown of how many, up to the last page and beyond it",
      async run(target) {
        const { update } = await mount(target, "Pagination", { ...base, page: 2 });
        expect(range(), "on a page").toBe("51–100 of 1,204");
        expect(getPart(pagination, "range")).toHaveRole("status");
        await update({ ...base, page: 25 });
        expect(range(), "on the last page").toBe("1,201–1,204 of 1,204");
        await update({ ...base, count: 60, page: 25 });
        expect(range(), "on a page that is gone").toBe("51–60 of 60");
        await update({ ...base, count: 12, page: 1 });
        expect(range(), "with one page").toBe("1–12 of 12");
        expect(findParts(pagination, "pages"), "numbers of one page").toHaveLength(0);
        await update({ ...base, count: 0, page: 1 });
        expect(range(), "with nothing").toBe("No entries");
      },
    },
    numbers: {
      requires:
        "keeps seven places, with the first, the last and the neighbours of the current page",
      async run(target) {
        const { update } = await mount(target, "Pagination", { ...base, page: 1 });
        for (const [page, wanted] of [
          [1, "[1] 2 3 4 5 _ 25"],
          [4, "1 2 3 [4] 5 _ 25"],
          [5, "1 _ 4 [5] 6 _ 25"],
          [21, "1 _ 20 [21] 22 _ 25"],
          [22, "1 _ 21 [22] 23 24 25"],
          [25, "1 _ 21 22 23 24 [25]"],
        ] as const) {
          await update({ ...base, page });
          expect(numbers(), `on page ${page}`).toBe(wanted);
        }
        await update({ ...base, count: 350, page: 2 });
        expect(numbers(), "with seven pages").toBe("1 [2] 3 4 5 6 7");
      },
    },
    turning: {
      requires: "leads on with buttons, and gives the page once",
      async run(target) {
        const pages = recorder<number>();
        await mount(target, "Pagination", { ...base, onPageChange: pages.call });
        for (const name of ["Next page", "Page 5", "Previous page", "Page 4"]) {
          await userEvent.click(pressable(name));
        }
        expect(pages.values, "what it gives").toEqual([2, 5, 4]);
        expect(numbers(), "where it ends").toBe("1 2 3 [4] 5 _ 25");
      },
    },
    links: {
      requires: "is made of links when pages have addresses, and leads to none that is not there",
      async run(target) {
        const pageHref = (page: number) => `#page-${page}`;
        const props = { ...base, count: 120, pageHref };
        const { update } = await mount(target, "Pagination", { ...props, page: 2 });
        expect(pressable("Page 3")).toHaveRole("link");
        expect(pressable("Page 3").getAttribute("href"), "the address").toBe("#page-3");
        expect(pressable("Next page").getAttribute("href"), "the next").toBe("#page-3");
        await update({ ...props, page: 3 });
        expect(pressable("Next page").hasAttribute("href"), "a page after the last").toBe(false);
      },
    },
    "focus at the end": {
      requires: "keeps the focus in place, also when the button that was pressed leads no further",
      async run(target) {
        const { update } = await mount(target, "Pagination", { ...base, count: 150 });
        pressable("Next page").focus();
        await userEvent.keyboard("{Enter}");
        expect(document.activeElement, "on the way").toBe(pressable("Next page"));
        await userEvent.keyboard("{Enter}");
        const words = getPart(pagination, "range");
        expect(document.activeElement, "on the last page").toBe(words);

        await update({ ...more, onLoadMore: () => {} });
        pressable("Show more").focus();
        await userEvent.keyboard("{Enter}");
        await update({ ...more, shown: 100, onLoadMore: () => {} });
        expect(document.activeElement, "with more to come").toBe(pressable("Show more"));
        await userEvent.keyboard("{Enter}");
        await update({ ...more, shown: 120, onLoadMore: () => {} });
        expect(document.activeElement, "with everything there").toBe(getPart(pagination, "range"));
      },
    },
    "more of the same": {
      requires: "says how many are there, fetches more, and says when that is all",
      async run(target) {
        const calls = recorder<void>();
        const props = { ...more, onLoadMore: calls.call };
        const { update } = await mount(target, "Pagination", props);
        expect(getPart(pagination, "root")).toHaveAccessibleName("More sign-ins");
        expect(range(), "with some").toBe("50 of 120 shown");
        await userEvent.click(pressable("Show more"));
        await update({ ...props, busy: true });
        await userEvent.keyboard("{Enter}");
        expect(calls.count, "times it was called").toBe(1);
        await update({ ...props, count: undefined });
        expect(range(), "when nobody knows how many").toBe("50 shown");
        await update({ ...more, count: undefined, shown: 73 });
        expect(range(), "with all").toBe("All 73 shown");
        const left = getPart(pagination, "root").querySelectorAll("button");
        expect(left, "buttons with all").toHaveLength(0);
      },
    },
    "a narrow place": {
      requires: "leaves the numbers out and keeps the way to the previous and the next page",
      async run(target) {
        await mount(target, "Pagination", { ...base, page: 3 });
        await window.viewport(400, 800);
        const shown = [
          getPart(pagination, "pages"),
          pressable("Previous page"),
          pressable("Next page"),
        ].map((element) => element.checkVisibility());
        expect(shown, "numbers, previous, next").toEqual([false, true, true]);
        const { right } = pressable("Next page").getBoundingClientRect();
        expect(right, "the right edge").toBeLessThanOrEqual(400);
      },
    },
  },
});
