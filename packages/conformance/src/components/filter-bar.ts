import { type FilterValue, filterBar } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { endsOfWords, enterWord, typeAndEnter } from "../shared/input-method.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const regions = ["Frankfurt", "Virginia", "Singapore", "São Paulo", "Tokyo", "Sydney", "Mumbai"];

const items = [
  {
    id: "region",
    label: "Region",
    options: [...regions, "Ohio"].map((label, index) => ({
      id: label.toLowerCase(),
      label,
      count: index * 3,
      disabled: label === "Ohio",
    })),
  },
  {
    id: "state",
    label: "State",
    single: true,
    options: [
      { id: "up", label: "Up" },
      { id: "down", label: "Down" },
    ],
  },
];

const base = { label: "Filter machines" };
const searchLabel = "Search names";

const input = () => {
  const found = getPart(filterBar, "search").querySelector("input");
  if (!found) throw new Error("no field to search in");
  return found;
};
const buttonOf = (name: string) => {
  const found = findParts(filterBar, "filter")
    .map((filter) => filter.querySelector("button"))
    .find((button) => button?.textContent?.startsWith(name));
  if (!found) throw new Error(`no filter “${name}”`);
  return found;
};
const clearButton = () =>
  [...getPart(filterBar, "root").querySelectorAll("button")].find(
    ({ textContent }) => textContent === "Clear",
  );
const open = async (name: string) => {
  await userEvent.click(buttonOf(name));
  await settled();
};
const optionNamed = (name: string) => {
  const found = findParts(filterBar, "option").find(({ textContent }) =>
    textContent?.startsWith(name),
  );
  if (!found) throw new Error(`no option “${name}”`);
  return found;
};
/** Whether the list of a filter can be seen. It may stay in the document when it closes. */
const isOpen = () => findParts(filterBar, "popup").some((popup) => popup.checkVisibility());
/** Region, or whatever it is called where names are long. */
const openFirst = async () => {
  await userEvent.click(getPart(filterBar, "filter").querySelector("button") as HTMLElement);
  await settled();
};

export const filterBarSuite = defineSuite(filterBar, {
  base,
  samples: { items, searchLabel, count: 12 },
  reach: {
    value: { props: { items, value: { region: ["tokyo", "sydney"], state: ["up"] } } },
    popup: { props: { items }, act: openFirst },
    find: { props: { items }, act: openFirst },
    option: { props: { items }, act: openFirst },
    check: { props: { items }, act: openFirst },
    amount: { props: { items }, act: openFirst },
    open: { props: { items }, act: openFirst },
    disabled: { props: { items }, act: openFirst },
    selected: { props: { items, value: { region: ["tokyo"] } }, act: openFirst },
    empty: {
      props: { items },
      act: async () => {
        await openFirst();
        await userEvent.keyboard("xyz");
        await settled();
      },
    },
    highlighted: {
      props: { items },
      act: async () => {
        await openFirst();
        await userEvent.keyboard("{ArrowDown}");
      },
    },
  },
  checks: {
    semantics: {
      requires: "is a search region, with a named field, filters named by their label",
      async run(target) {
        const value = { region: ["tokyo"] };
        await mount(target, "FilterBar", { ...base, items, searchLabel, value });
        expect(getPart(filterBar, "root")).toHaveRole("search");
        expect(getPart(filterBar, "root")).toHaveAccessibleName("Filter machines");
        expect(input()).toHaveAccessibleName(searchLabel);
        expect(buttonOf("Region"), "a filter").toHaveAccessibleName("Region");
        expect(buttonOf("Region").textContent, "what is chosen").toContain("Tokyo");
      },
    },
    search: {
      requires:
        "gives every change at once, and the words when a person stops typing, presses Enter or Escape",
      async run(target) {
        const changes = recorder<string>();
        const commits = recorder<string>();
        await mount(target, "FilterBar", {
          ...base,
          searchLabel,
          onSearchChange: changes.call,
          onSearchCommit: commits.call,
        });
        await userEvent.click(input());
        await userEvent.keyboard("db");
        expect(changes.values, "while typing").toEqual(["d", "db"]);
        expect(commits.values, "before a pause").toEqual([]);
        await poll(() => commits.values, { message: "after a pause" }).toEqual(["db"]);
        await typeAndEnter(input(), "-1");
        expect(commits.values, "after Enter").toEqual(["db", "db-1"]);
        await userEvent.keyboard("{Escape}");
        expect(input().value, "after Escape").toBe("");
        expect(commits.values, "after Escape").toEqual(["db", "db-1", ""]);
        await new Promise((resolve) => setTimeout(resolve, 400));
        expect(commits.count, "it gives nothing twice").toBe(3);
      },
    },
    composing: {
      requires: "waits for the word, not for the letters that an input method shows on the way",
      async run(target) {
        const pause = () => new Promise((resolve) => setTimeout(resolve, 400));
        for (const first of endsOfWords) {
          const committed = recorder<string>();
          await mount(target, "FilterBar", {
            ...base,
            searchLabel,
            onSearchCommit: committed.call,
          });
          const field = input();
          field.focus();
          field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
          await userEvent.keyboard("shuju");
          await pause();
          expect(committed.values, "while composing").toEqual([]);
          await enterWord(field, "数据", first);
          expect(committed.values, `right after Enter, ${first}`).toEqual([]);
          await poll(() => committed.values, { message: "the word" }).toEqual(["数据"]);
          await pause();
          expect(committed.values, "a pause after the word").toEqual(["数据"]);
        }
      },
    },
    choosing: {
      requires: "adds up the options of a filter, stays open for the next, and closes with Escape",
      async run(target) {
        const values = recorder<FilterValue>();
        await mount(target, "FilterBar", { ...base, items, onValueChange: values.call });
        await open("Region");
        await userEvent.click(optionNamed("Tokyo"));
        const stillOpen = getPart(filterBar, "filter").hasAttribute("data-open");
        expect(stillOpen, "open after the first choice").toBe(true);
        await userEvent.click(optionNamed("Sydney"));
        expect(values.values, "what it gives").toEqual([
          { region: ["tokyo"] },
          { region: ["tokyo", "sydney"] },
        ]);
        await userEvent.click(optionNamed("Tokyo"));
        await userEvent.click(optionNamed("Sydney"));
        expect(values.values.at(-1), "with nothing chosen").toEqual({});
        await userEvent.keyboard("{Escape}");
        await poll(isOpen, { message: "open after Escape" }).toBe(false);
        expect(document.activeElement, "focus after Escape").toBe(buttonOf("Region"));
      },
    },
    "one at a time": {
      requires: "has one choice in a filter with `single`, and an option that takes it away",
      async run(target) {
        const values = recorder<FilterValue>();
        await mount(target, "FilterBar", { ...base, items, onValueChange: values.call });
        for (const name of ["Up", "Down", "Any"]) {
          await open("State");
          await userEvent.click(optionNamed(name));
          await poll(isOpen, { message: "open after a choice" }).toBe(false);
        }
        expect(values.values).toEqual([{ state: ["up"] }, { state: ["down"] }, {}]);
      },
    },
    finding: {
      requires:
        "finds an option among many by typing, whatever its accents, with the keyboard alone",
      async run(target) {
        const values = recorder<FilterValue>();
        await mount(target, "FilterBar", { ...base, items, onValueChange: values.call });
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        await poll(() => findParts(filterBar, "find").length, {
          message: "a field to type in",
        }).toBe(1);
        await poll(() => document.activeElement === getPart(filterBar, "find"), {
          message: "focus",
        }).toBe(true);
        await userEvent.keyboard("sao");
        await poll(() => findParts(filterBar, "option").length, { message: "options left" }).toBe(
          1,
        );
        await userEvent.keyboard("{Enter}");
        expect(values.values, "after Enter").toEqual([{ region: ["são paulo"] }]);
      },
    },
    clearing: {
      requires:
        "empties the search and all filters with one button, and goes on with the first control",
      async run(target) {
        const values = recorder<FilterValue>();
        const commits = recorder<string>();
        await mount(target, "FilterBar", {
          ...base,
          items,
          searchLabel,
          defaultSearch: "db",
          defaultValue: { region: ["tokyo"] },
          onValueChange: values.call,
          onSearchCommit: commits.call,
        });
        const button = clearButton();
        if (!button) throw new Error("no button that clears");
        await userEvent.click(button);
        expect(input().value, "the search").toBe("");
        expect(commits.values, "the search it gives").toEqual([""]);
        expect(values.values, "the filters it gives").toEqual([{}]);
        expect(clearButton(), "the button when nothing is set").toBeUndefined();
        expect(document.activeElement, "the focus").toBe(input());
      },
    },
    controlled: {
      requires: "shows what the project gives, whatever a person does",
      async run(target) {
        const props = { ...base, items, searchLabel, search: "db", value: { region: ["tokyo"] } };
        const { update } = await mount(target, "FilterBar", props);
        await userEvent.click(input());
        await userEvent.keyboard("x");
        expect(input().value, "after typing").toBe("db");
        await open("Region");
        await userEvent.click(optionNamed("Sydney"));
        expect(buttonOf("Region").textContent, "after choosing").toContain("Tokyo");
        await update({ ...props, search: "", value: {} });
        expect(input().value, "after a new search").toBe("");
        expect(findParts(filterBar, "value"), "after a new value").toHaveLength(0);
      },
    },
    count: {
      requires: "announces how many things are left",
      async run(target) {
        const { update } = await mount(target, "FilterBar", { ...base, count: 1204 });
        expect(getPart(filterBar, "count")).toHaveRole("status");
        expect(getPart(filterBar, "count")).toHaveTextContent("Results: 1,204");
        await update({ ...base, count: 0 });
        expect(getPart(filterBar, "count")).toHaveTextContent("Results: 0");
      },
    },
  },
});
