import { partSelector, tree } from "@openlinkos/livery-spec";
import { createElement, Fragment, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { inEachLook } from "../looks.ts";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { changedPixels, picture } from "../picture.ts";
import { room } from "../shared/boxes.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const items = [
  { id: "eu", label: "Europe" },
  { id: "eu-1", label: "eu-central", parent: "eu" },
  { id: "db", label: "db-primary", parent: "eu-1" },
  { id: "api", label: "api gateway", parent: "eu-1" },
  { id: "eu-2", label: "api proxy", parent: "eu", container: true },
  { id: "us", label: "United States", disabled: true },
  { id: "us-1", label: "us-east", parent: "us" },
  { id: "archive", label: "Archive" },
];
const base = { label: "Clusters", items };

const words = (element: Element | null) =>
  element?.querySelector('[data-livery="tree.label"]')?.textContent;
const shown = () => findParts(tree, "entry").map(words);
const top = ["Europe", "United States", "Archive"];

function entry(label: string): HTMLElement {
  const found = findParts(tree, "entry").find((element) => words(element) === label);
  if (!found) throw new Error(`"${label}" is not shown`);
  return found;
}
const toggleOf = (label: string) => {
  const toggle = entry(label).querySelector('[data-livery="tree.toggle"]');
  if (!toggle) throw new Error(`"${label}" has no toggle`);
  return toggle;
};
/** The name of the entry that has the focus. */
const focused = () =>
  findParts(tree, "entry")
    .filter((element) => element === document.activeElement)
    .map(words)[0];

type Item = (typeof items)[number];
/** Buttons for an entry, with a sign that is seen and the name that a project gives them. */
const itemActions = ({ label }: Item) =>
  ["Star", "Rename"].map((what) =>
    createElement(
      "button",
      {
        key: what,
        type: "button",
        "aria-label": `${what} ${label}`,
        style: { inlineSize: 26, blockSize: 26, padding: 0 },
      },
      createElement("span", { "aria-hidden": true }, what === "Star" ? "★" : "…"),
    ),
  );
const nameOf = (element: Element | null) =>
  element?.getAttribute("aria-label") ?? element?.textContent;
const named = (name: string) => {
  const found = [...document.querySelectorAll("button")].find((one) => nameOf(one) === name);
  if (!found) throw new Error(`There is no button "${name}"`);
  return found;
};
/** Two groups, one in the other, and a machine that cannot be chosen. */
const fleet = {
  label: "Machines",
  selectable: true,
  items: [
    { id: "eu", label: "Europe" },
    { id: "eu-1", label: "eu-central", parent: "eu" },
    { id: "db", label: "db-primary", parent: "eu-1" },
    { id: "api", label: "api-gateway", parent: "eu-1" },
    { id: "edge", label: "edge", parent: "eu" },
    { id: "us", label: "United States" },
    { id: "us-1", label: "us-east", parent: "us" },
    { id: "us-2", label: "us-west", parent: "us", disabled: true },
    { id: "spare", label: "spare" },
  ],
  defaultOpenItems: ["eu", "eu-1", "us"],
};
const pickerOf = (label: string) => {
  const picker = entry(label).querySelector('[data-livery="tree.picker"]');
  if (!picker) throw new Error(`"${label}" has no box`);
  return picker;
};
/** What each entry says about itself, and the box in it as well: the two must not differ. */
const ticked = () => {
  const said = findParts(tree, "entry").map((element) => {
    const { checked, mixed } = (element.querySelector('[data-livery="tree.picker"]') as HTMLElement)
      .dataset;
    const seen = mixed === undefined ? String(checked !== undefined) : "mixed";
    const spoken = element.getAttribute("aria-checked");
    return [words(element), spoken === seen ? seen : `says ${spoken}, shows ${seen}`];
  });
  return Object.fromEntries(said) as Record<string, string>;
};

export const treeSuite = defineSuite(tree, {
  base,
  reach: {
    guide: { props: { defaultOpenItems: ["eu"] } },
    toggle: {},
    icon: { props: { items: [{ id: "a", label: "Archive", icon: "archive" }] } },
    count: { props: { items: [{ id: "a", label: "Archive", count: 12 }] } },
    badge: {
      props: {
        items: [{ id: "a", label: "Archive", status: "info", statusLabel: "Terminal open" }],
      },
    },
    actions: { props: { itemActions: itemActions as never } },
    empty: { props: { defaultOpenItems: ["eu", "eu-2"] } },
    loading: {
      props: {
        items: [{ id: "a", label: "Archive", container: true, busy: true }],
        defaultOpenItems: ["a"],
      },
    },
    open: { props: { defaultOpenItems: ["eu"] } },
    selected: { props: { defaultValue: "archive" } },
    checked: { props: { ...fleet, defaultSelected: ["db", "api"] } },
    mixed: { props: { ...fleet, defaultSelected: ["db"] } },
    disabled: {},
  },
  checks: {
    condition: {
      requires:
        "says the condition and the number of an entry with its name, and not what can be done with it",
      async run(target) {
        const machine = {
          id: "db",
          label: "db-primary",
          status: "info",
          statusLabel: "Terminal open",
          count: 3,
        };
        for (const more of [{}, { itemActions: itemActions as never }]) {
          await mount(target, "Tree", { label: "Machines", items: [machine], ...more });
          const what = "itemActions" in more ? "with buttons" : "without buttons";
          expect(entry("db-primary"), `the name ${what}`).toHaveAccessibleName(
            /^db-primary\s+(\S+ )?Terminal open\s+3$/,
          );
          expect(getPart(tree, "badge").textContent, "the words").toContain("Terminal open");
          // Somebody who speaks to the computer says what is seen, and that has to be the name.
          const seen = entry("db-primary").cloneNode(true) as HTMLElement;
          for (const buttons of seen.querySelectorAll(partSelector(tree, "actions"))) {
            buttons.remove();
          }
          expect(seen.textContent.trim().split(/\s+/), `the words that are seen ${what}`).toEqual([
            "db-primary",
            "Terminal",
            "open",
            "3",
          ]);
        }
      },
    },
    actions: {
      requires:
        "leads with Tab from an entry to what can be done with it and on out of the tree, and does not pick or open when that is pressed",
      async run(target) {
        const picks = recorder<string>();
        const opens = recorder<readonly string[]>();
        const props = {
          ...base,
          itemActions: itemActions as never,
          defaultOpenItems: ["eu"],
          defaultValue: "eu-1",
          onValueChange: picks.call,
          onOpenItemsChange: opens.call,
        };
        const around = (tested: ReactElement) =>
          createElement(
            Fragment,
            null,
            createElement("button", { type: "button" }, "Before"),
            tested,
            createElement("button", { type: "button" }, "After"),
          );
        await mount(target, "Tree", props, { around });
        const at = () => focused() ?? nameOf(document.activeElement);
        named("Before").focus();
        for (const [key, wanted] of [
          ["{Tab}", "eu-central"],
          ["{Tab}", "Star eu-central"],
          ["{Tab}", "Rename eu-central"],
          ["{Tab}", "After"],
          ["{Shift>}{Tab}{/Shift}", "eu-central"],
          ["{Shift>}{Tab}{/Shift}", "Before"],
          ["{Tab}", "eu-central"],
          ["{Tab}", "Star eu-central"],
          ["{Shift>}{Tab}{/Shift}", "eu-central"],
          ["{Tab}", "Star eu-central"],
          ["{ArrowRight}", "Rename eu-central"],
          ["{ArrowRight}", "Rename eu-central"],
          ["{ArrowLeft}", "Star eu-central"],
          ["{ArrowLeft}", "eu-central"],
          ["{Tab}", "Star eu-central"],
          ["{ArrowDown}", "api proxy"],
          ["{Tab}", "Star api proxy"],
          ["{ArrowUp}", "eu-central"],
        ] as const) {
          await userEvent.keyboard(key);
          expect(at(), `focus after ${key}, wanted ${wanted}`).toBe(wanted);
        }
        const pressed = recorder<string>();
        const hear = ({ target: button }: Event) => {
          const name = button instanceof Element && nameOf(button.closest("button"));
          if (name) pressed.call(name);
        };
        document.addEventListener("click", hear);
        try {
          await userEvent.click(named("Rename Europe"));
          named("Star Archive").focus();
          await userEvent.keyboard("{Enter}");
          await userEvent.keyboard(" ");
        } finally {
          document.removeEventListener("click", hear);
        }
        expect(pressed.values, "pressed").toEqual([
          "Rename Europe",
          "Star Archive",
          "Star Archive",
        ]);
        expect(picks.values, "picked by a press on a button").toEqual([]);
        expect(opens.values, "opened by a press on a button").toEqual([]);
        // Whoever pressed one goes on from there.
        await userEvent.keyboard("{ArrowLeft}{ArrowUp}");
        expect(focused(), "focus after a press and two arrows").toBe("United States");
      },
    },
    choosing: {
      requires:
        "chooses by a press: a container stands for all that is in it, is mixed when that is chosen in part, and leaves out what is not available",
      async run(target) {
        const chosen = recorder<readonly string[]>();
        const picks = recorder<string>();
        const events = { onSelectedChange: chosen.call, onValueChange: picks.call };
        await mount(target, "Tree", { ...fleet, ...events });
        const root = getPart(tree, "root");
        expect(root.getAttribute("aria-multiselectable"), "aria-multiselectable").toBe("true");
        await userEvent.click(entry("db-primary"));
        expect(chosen.values.at(-1), "after a press on a machine").toEqual(["db"]);
        expect(ticked(), "the boxes after a press on a machine").toMatchObject({
          Europe: "mixed",
          "eu-central": "mixed",
          "db-primary": "true",
          "api-gateway": "false",
          "United States": "false",
        });
        await userEvent.click(pickerOf("Europe"));
        expect(chosen.values.at(-1), "after a press on a box in part").toEqual([
          "db",
          "api",
          "edge",
        ]);
        expect(ticked(), "the boxes after that").toMatchObject({
          Europe: "true",
          "eu-central": "true",
          edge: "true",
        });
        await userEvent.click(pickerOf("eu-central"));
        expect(chosen.values.at(-1), "after a press on a box that is ticked").toEqual(["edge"]);
        await userEvent.click(pickerOf("United States"));
        expect(chosen.values.at(-1), "with one that is not available").toEqual(["edge", "us-1"]);
        expect(ticked()["United States"], "the box around it").toBe("mixed");
        const { count } = chosen;
        await userEvent.click(entry("Europe"));
        expect(shown(), "a press on the name of a container closes it").not.toContain("edge");
        entry("us-west").click();
        pickerOf("us-west").dispatchEvent(new MouseEvent("click", { bubbles: true }));
        expect(chosen.count, "chosen by a press on neither").toBe(count);
        expect(picks.count, "picked").toBe(0);
      },
    },
    "choosing by keyboard": {
      requires:
        "chooses with Space, with Shift all since the last one, and all with Ctrl and A; Enter opens",
      async run(target) {
        const chosen = recorder<readonly string[]>();
        await mount(target, "Tree", { ...fleet, onSelectedChange: chosen.call });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}{ArrowDown} ");
        expect(chosen.values.at(-1), "after Space").toEqual(["db"]);
        await userEvent.keyboard("{ArrowDown}{ArrowDown}{Shift>} {/Shift}");
        expect(chosen.values.at(-1), "after Shift and Space").toEqual(["db", "api", "edge"]);
        await userEvent.keyboard("{Home} ");
        expect(chosen.values.at(-1), "after Space on a container").toEqual([]);
        await userEvent.keyboard("{Enter}");
        expect(shown(), "after Enter on a container").not.toContain("edge");
        await userEvent.keyboard("{Control>}a{/Control}");
        expect(chosen.values.at(-1), "after Ctrl and A").toEqual([
          "db",
          "api",
          "edge",
          "us-1",
          "spare",
        ]);
        await userEvent.keyboard("{Control>}a{/Control}");
        expect(chosen.values.at(-1), "after Ctrl and A again").toEqual([]);
      },
    },
    "chosen by the project": {
      requires:
        "shows what the project says is chosen, takes the ID of a container for all in it, and keeps what is not in the list",
      async run(target) {
        const chosen = recorder<readonly string[]>();
        const props = { ...fleet, onSelectedChange: chosen.call };
        const { update } = await mount(target, "Tree", { ...props, selected: ["eu-1", "gone"] });
        expect(ticked(), "the boxes").toMatchObject({
          Europe: "mixed",
          "eu-central": "true",
          "db-primary": "true",
        });
        await userEvent.click(entry("db-primary"));
        expect(chosen.values, "given").toEqual([["api", "gone"]]);
        expect(ticked()["db-primary"], "until the project says otherwise").toBe("true");
        await update({ ...props, selected: [] });
        expect(new Set(Object.values(ticked())), "with nothing").toEqual(new Set(["false"]));

        const closed = { ...props, defaultOpenItems: undefined, openItems: [] };
        await inEachLook(async (look) => {
          const seen: [string, ImageData][] = [];
          for (const [what, selected] of Object.entries({
            nothing: [],
            some: ["db"],
            all: ["eu-1", "edge"],
          })) {
            await update({ ...closed, selected });
            await settled();
            seen.push([what, await picture()]);
          }
          for (const [index, [what, one]] of seen.entries()) {
            for (const [other, two] of seen.slice(index + 1)) {
              expect(
                changedPixels(one, two, { contrast: 3 }),
                `${look}, pixels that tell a box with ${what} from one with ${other}`,
              ).toBeGreaterThan(4);
            }
          }
        });
      },
    },
    steps: {
      requires:
        "moves an entry in as far as the toggle beside it is wide, and less only where names would have no room",
      async run(target) {
        const deep = Array.from({ length: 12 }, (_, level) => ({
          id: `${level}`,
          label: `Level ${level}`,
          ...(level > 0 && { parent: `${level - 1}` }),
        }));
        const start = (label: string) => {
          const words = entry(label).querySelector('[data-livery="tree.label"]');
          return words?.getBoundingClientRect().left ?? 0;
        };
        const around = room(220);
        const open = ["eu"];
        await mount(target, "Tree", { ...base, defaultOpenItems: open }, { around });
        const step = start("eu-central") - start("Europe");
        const { width } = toggleOf("Europe").getBoundingClientRect();
        expect(step, "a step in a narrow place").toBeGreaterThanOrEqual(width - 1);
        const props = { ...base, items: deep, defaultOpenItems: deep.map(({ id }) => id) };
        await mount(target, "Tree", props, { around });
        expect(start("Level 11") - start("Level 0"), "eleven steps").toBeLessThan(110);
      },
    },
    semantics: {
      requires:
        "is a tree with a name, whose entries say where they stand and whether they are open",
      async run(target) {
        await mount(target, "Tree", { ...base, defaultOpenItems: ["eu"], defaultValue: "eu-1" });
        expect(getPart(tree, "root")).toHaveRole("tree");
        expect(getPart(tree, "root")).toHaveAccessibleName("Clusters");
        const said = findParts(tree, "entry").map((element) =>
          ["role", "aria-level", "aria-posinset", "aria-setsize", "aria-expanded", "aria-selected"]
            .map((name) => String(element.getAttribute(name)))
            .join(" "),
        );
        expect(said, "role, level, place, size, open, picked").toEqual([
          "treeitem 1 1 3 true false",
          "treeitem 2 1 2 false true",
          "treeitem 2 2 2 false false",
          "treeitem 1 2 3 false null",
          "treeitem 1 3 3 null false",
        ]);
        expect(entry("United States").getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      },
    },
    stop: {
      requires: "is one stop for Tab: the picked entry, or else the first one",
      async run(target) {
        for (const [defaultValue, wanted] of [
          [null, "Europe"],
          ["archive", "Archive"],
        ]) {
          // With something after it, so that the focus does not leave the page.
          const after = createElement("button", { type: "button" }, "After it");
          const around = (tested: ReactElement) => createElement(Fragment, null, tested, after);
          await mount(target, "Tree", { ...base, defaultValue }, { around });
          await userEvent.tab();
          expect(focused(), `focus after Tab, picked: ${defaultValue}`).toBe(wanted);
          await userEvent.tab();
          expect(
            getPart(tree, "root").contains(document.activeElement),
            "focus after Tab again",
          ).toBe(false);
        }
      },
    },
    keys: {
      requires:
        "moves with the arrows, Home and End; Right opens and goes in, Left closes and goes out",
      async run(target) {
        await mount(target, "Tree", base);
        await userEvent.tab();
        for (const [key, wanted, visible] of [
          ["{ArrowUp}", "Europe", 3],
          ["{ArrowRight}", "Europe", 5],
          ["{ArrowRight}", "eu-central", 5],
          ["{ArrowRight}", "eu-central", 7],
          ["{ArrowDown}", "db-primary", 7],
          ["{ArrowRight}", "db-primary", 7],
          ["{ArrowDown}", "api gateway", 7],
          ["{ArrowLeft}", "eu-central", 7],
          ["{ArrowLeft}", "eu-central", 5],
          ["{ArrowLeft}", "Europe", 5],
          ["{End}", "Archive", 5],
          ["{ArrowDown}", "Archive", 5],
          ["{ArrowUp}", "United States", 5],
          ["{Home}", "Europe", 5],
          ["{ArrowLeft}", "Europe", 3],
          // Opens all that stand beside each other.
          ["*", "Europe", 6],
        ] as const) {
          await userEvent.keyboard(key);
          expect(focused(), `focus after ${key}`).toBe(wanted);
          expect(shown(), `entries after ${key}`).toHaveLength(visible);
        }
      },
    },
    direction: {
      requires: "opens with Left and closes with Right where text runs from right to left",
      async run(target) {
        await mount(target, "Tree", base, {
          around: (element) => createElement("div", { dir: "rtl" }, element),
        });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowLeft}");
        expect(shown(), "entries after Left").toHaveLength(5);
        await userEvent.keyboard("{ArrowRight}");
        expect(shown(), "entries after Right").toHaveLength(3);
      },
    },
    find: {
      requires: "goes to the entry that starts with what is typed, also with a space in it",
      async run(target) {
        await mount(target, "Tree", { ...base, defaultOpenItems: ["eu", "eu-1"] });
        await userEvent.tab();
        await userEvent.keyboard("api p");
        expect(focused(), "typed: api p").toBe("api proxy");
        await mount(target, "Tree", { ...base, defaultOpenItems: ["eu", "eu-1"] });
        await userEvent.tab();
        // The same letter again goes on to the next one.
        await userEvent.keyboard("a");
        expect(focused(), "typed: a").toBe("api gateway");
        await userEvent.keyboard("a");
        expect(focused(), "typed: a a").toBe("api proxy");
      },
    },
    pick: {
      requires: "picks with Enter, Space and a press, once, and not what is not available",
      async run(target) {
        const picks = recorder<string>();
        const props = { ...base, defaultOpenItems: ["eu"], onValueChange: picks.call };
        await mount(target, "Tree", props);
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        expect(picks.values, "after Enter").toEqual(["eu"]);
        await userEvent.keyboard("{ArrowDown} ");
        expect(picks.values, "after Space").toEqual(["eu", "eu-1"]);
        await userEvent.click(entry("Archive"));
        await userEvent.click(entry("Archive"));
        expect(picks.values, "after two presses").toEqual(["eu", "eu-1", "archive"]);
        const selected = findParts(tree, "entry").filter((one) => "selected" in one.dataset);
        expect(selected.map(words), "picked").toEqual(["Archive"]);
        entry("United States").click();
        await poll(shown, { message: "it can be opened" }).toContain("us-east");
        expect(picks.count, "after a press on one that is not available").toBe(3);
      },
    },
    toggle: {
      requires: "opens and closes on the toggle without picking, and on a press of the entry",
      async run(target) {
        const picks = recorder<string>();
        const opens = recorder<readonly string[]>();
        const props = { ...base, onValueChange: picks.call, onOpenItemsChange: opens.call };
        await mount(target, "Tree", props);
        await userEvent.click(toggleOf("Europe"));
        expect(opens.values, "after a press on the toggle").toEqual([["eu"]]);
        await userEvent.click(toggleOf("Europe"));
        expect(opens.values.at(-1), "after a second press on the toggle").toEqual([]);
        expect(picks.count, "picked by the toggle").toBe(0);
        // So that a screen reader on a phone, which has no arrows, can open it.
        await userEvent.click(entry("Europe"));
        expect(opens.values.at(-1), "after a press on the entry").toEqual(["eu"]);
        await userEvent.click(entry("Europe"));
        expect(opens.values.at(-1), "after a press on the picked entry").toEqual([]);
        expect(picks.values, "picked by the entry").toEqual(["eu"]);
      },
    },
    controlled: {
      requires: "shows what the project says is picked and open, until the project says otherwise",
      async run(target) {
        const none = { ...base, defaultValue: "archive", value: null, openItems: [] };
        const { update } = await mount(target, "Tree", none);
        expect(entry("Archive").dataset, "picked with null").not.toHaveProperty("selected");
        await userEvent.click(entry("Europe"));
        expect(shown(), "entries").toEqual(top);
        expect(entry("Europe").dataset, "picked by a press").not.toHaveProperty("selected");
        await update({ ...base, value: "eu-1", openItems: ["eu"] });
        expect(entry("eu-central").dataset, "picked by the project").toHaveProperty("selected");
      },
    },
    reveal: {
      requires: "opens what leads to the picked entry at first, and leaves it open afterwards",
      async run(target) {
        await mount(target, "Tree", { ...base, defaultValue: "db" });
        expect(shown(), "entries").toContain("db-primary");
        await userEvent.click(entry("Archive"));
        expect(shown(), "entries after another was picked").toContain("db-primary");
      },
    },
    focus: {
      requires: "keeps the focus in the tree when the entry that has it is gone",
      async run(target) {
        const open = { ...base, openItems: ["eu", "eu-1"] };
        const { update } = await mount(target, "Tree", open);
        entry("db-primary").focus();
        await update({ ...open, openItems: [] });
        expect(focused(), "focus after its branch was closed").toBe("Europe");
        await update(open);
        entry("db-primary").focus();
        await update({ ...open, items: items.filter(({ id }) => id !== "db") });
        expect(focused(), "focus after it was deleted").toBe("api gateway");
      },
    },
    loading: {
      requires:
        "says of an open entry that it is loading or empty, and keeps the entries it has while busy",
      async run(target) {
        const folder = { id: "a", label: "Backups", container: true };
        const open = { label: "Folders", openItems: ["a"] };
        const { update } = await mount(target, "Tree", {
          ...open,
          items: [{ ...folder, busy: true }],
        });
        expect(entry("Backups").getAttribute("aria-busy"), "aria-busy of the entry").toBe("true");
        expect(findParts(tree, "empty"), "the empty line while busy").toHaveLength(0);
        await update({ ...open, items: [folder] });
        expect(entry("Backups").getAttribute("aria-busy"), "aria-busy afterwards").toBeNull();
        const line = getPart(tree, "empty").textContent;
        expect(line, "words when empty").not.toBe("");
        expect(entry("Backups"), "description").toHaveAccessibleDescription(line);
        await update({ ...open, items: [folder], busy: true });
        expect(getPart(tree, "root").getAttribute("aria-busy"), "aria-busy of the tree").toBe(
          "true",
        );
        expect(shown(), "entries while busy").toEqual(["Backups"]);
      },
    },
  },
});
