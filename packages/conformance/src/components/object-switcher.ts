import { type ObjectSwitcherProps, objectSwitcher } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { composingCheck } from "../shared/input-method.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const items: ObjectSwitcherProps["items"] = [
  { id: "acme", label: "Acme" },
  { id: "globex", label: "Globex", description: "Test workspace" },
  { id: "initech", label: "Initech", disabled: true },
];
const base = { label: "Workspace", items, defaultValue: "acme" };

const root = () => getPart(objectSwitcher, "root");
const control = () => getPart(objectSwitcher, "control") as HTMLInputElement;
const isOpen = () => findParts(objectSwitcher, "popup").length > 0;
const nameIn = (element: Element | undefined) =>
  element?.querySelector('[data-livery="identity.label"]')?.textContent;
const entries = () => findParts(objectSwitcher, "option");
const names = () => entries().map(nameIn);
const withState = (state: string) =>
  entries()
    .filter((entry) => state in entry.dataset)
    .map(nameIn);

const open = async () => {
  await userEvent.click(root());
  await poll(isOpen, { message: "open after a press" }).toBe(true);
  await settled();
};
const closed = async (after: string) => {
  await settled();
  await poll(isOpen, { message: `open after ${after}` }).toBe(false);
};
const type = async (text: string) => {
  await userEvent.fill(control(), text);
  await settled();
};

const machines = Array.from({ length: 250 }, (_, index) => ({
  id: String(index),
  label: `machine-${index}`,
}));
const grouped = items.map((item) => ({ ...item, group: "Production" }));

export const objectSwitcherSuite = defineSuite(objectSwitcher, {
  base,
  reach: {
    value: {},
    loading: { props: { busy: true, items: [] } },
    open: { act: open },
    popup: { act: open },
    field: { act: open },
    icon: { act: open },
    control: { act: open },
    list: { act: open },
    group: { props: { items: grouped }, act: open },
    heading: { props: { items: grouped }, act: open },
    option: { act: open },
    check: { act: open },
    empty: { props: { items: [] }, act: open },
    rest: { props: { items: machines }, act: open },
    actions: { props: { actions: "Create a workspace" }, act: open },
    highlighted: { act: open },
    selected: { act: open },
    disabled: { act: open },
  },
  checks: {
    semantics: {
      requires:
        "is a button named by what it changes and the object, that opens a field with a list of options",
      async run(target) {
        await mount(target, "ObjectSwitcher", base);
        expect(root()).toHaveRole("button");
        expect(root()).toHaveAccessibleName("Workspace: Acme");
        expect(root().getAttribute("aria-expanded"), "aria-expanded").toBe("false");
        await open();
        expect(root().getAttribute("aria-expanded"), "aria-expanded when open").toBe("true");
        expect(control()).toHaveRole("combobox");
        expect(control()).toHaveAccessibleName(/^Workspace/);
        expect(getPart(objectSwitcher, "list")).toHaveRole("listbox");
        expect(getPart(objectSwitcher, "list")).toHaveAccessibleName("Workspace");
        const said = entries().map((entry) => `${entry.role} ${entry.ariaSelected}`);
        expect(said, "options").toEqual(["option true", "option false", "option false"]);
      },
    },
    unnamed: {
      requires:
        "says when there is none, when it is loading, and the ID of one that it does not know",
      async run(target) {
        await mount(target, "ObjectSwitcher", { ...base, defaultValue: null });
        expect(nameIn(root()), "words without a value").toBeTruthy();
        expect(root()).toHaveAccessibleName(/^Workspace: \S/);
        await mount(target, "ObjectSwitcher", { ...base, value: "hooli" });
        expect(nameIn(root()), "one that is not in the list").toBe("hooli");
        await mount(target, "ObjectSwitcher", { ...base, items: [], busy: true });
        expect(root().getAttribute("aria-busy"), "aria-busy").toBe("true");
        expect(root()).not.toHaveAccessibleName(/acme/i);
      },
    },
    pick: {
      requires:
        "opens and picks with the keyboard alone, starting at the current one, and gives the focus back",
      async run(target) {
        const picks = recorder<string>();
        await mount(target, "ObjectSwitcher", { ...base, onValueChange: picks.call });
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        await poll(isOpen, { message: "open after Enter" }).toBe(true);
        await settled();
        expect(document.activeElement, "focus when open").toBe(control());
        expect(withState("highlighted"), "highlighted at first").toEqual(["Acme"]);
        expect(withState("selected"), "marked as the current one").toEqual(["Acme"]);
        await userEvent.keyboard("{ArrowDown}{Enter}");
        await closed("Enter");
        expect(picks.values, "after Down and Enter").toEqual(["globex"]);
        expect(nameIn(root()), "shown").toBe("Globex");
        expect(document.activeElement, "focus afterwards").toBe(root());
      },
    },
    press: {
      requires:
        "picks on a press, says nothing when it is the current one, and leaves what is not available",
      async run(target) {
        const picks = recorder<string>();
        await mount(target, "ObjectSwitcher", { ...base, onValueChange: picks.call });
        await open();
        entries()[2]?.click();
        await settled();
        expect(picks.count, "calls after a press on one that is not available").toBe(0);
        await userEvent.click(entries()[0] as HTMLElement);
        await closed("a press on the current one");
        expect(picks.count, "calls after a press on the current one").toBe(0);
        expect(nameIn(root()), "shown after a press on the current one").toBe("Acme");
        await open();
        await userEvent.click(entries()[1] as HTMLElement);
        await closed("a press on another one");
        expect(picks.values, "after a press on another one").toEqual(["globex"]);
      },
    },
    controlled: {
      requires: "shows what the project says until the project says otherwise",
      async run(target) {
        const { update } = await mount(target, "ObjectSwitcher", { ...base, value: "acme" });
        await open();
        await userEvent.click(entries()[1] as HTMLElement);
        await closed("a press");
        expect(nameIn(root()), "shown after a press").toBe("Acme");
        await update({ ...base, value: null });
        expect(nameIn(root()), "shown for null").not.toBe("Acme");
      },
    },
    find: {
      requires:
        "finds by name, description and other words, highlights the first, and starts anew the next time",
      async run(target) {
        const things = [...items, { id: "umbrella", label: "雨伞", keywords: ["yusan"] }];
        await mount(target, "ObjectSwitcher", { ...base, items: things });
        await open();
        for (const [text, found] of [
          ["glo", ["Globex"]],
          ["test", ["Globex"]],
          ["YUSAN", ["雨伞"]],
          ["雨", ["雨伞"]],
          ["nothing like this", []],
        ] as const) {
          await type(text);
          expect(names(), `typed: “${text}”`).toEqual(found);
        }
        expect(getPart(objectSwitcher, "empty").textContent, "words").toContain("nothing like");
        await type("glo");
        expect(withState("highlighted"), "highlighted after typing").toEqual(["Globex"]);
        await userEvent.keyboard("{Escape}");
        await closed("Escape");
        expect(nameIn(root()), "shown after Escape").toBe("Acme");
        expect(document.activeElement, "focus after Escape").toBe(root());
        await open();
        expect(control().value, "text the next time").toBe("");
      },
    },
    space: {
      requires: "types on Space and never picks",
      async run(target) {
        const picks = recorder<string>();
        const props = { ...base, defaultValue: null, onValueChange: picks.call };
        await mount(target, "ObjectSwitcher", props);
        await open();
        await userEvent.keyboard("{ArrowDown} ");
        await settled();
        expect(picks.count, "calls after Space").toBe(0);
      },
    },
    composing: composingCheck(async (target, onValueChange) => {
      const cities = ["北京", "北京南"].map((label) => ({ id: label, label }));
      const props = { ...base, items: cities, defaultValue: null, onValueChange };
      await mount(target, "ObjectSwitcher", props);
      await open();
      return control();
    }),
    link: {
      requires: "makes an entry with an address a link, and stays when it opens in another tab",
      async run(target) {
        const { hash } = location;
        const picks = recorder<string>();
        const linked = items.map((item) => ({ ...item, href: `#${item.id}` }));
        try {
          const props = { ...base, items: linked, onValueChange: picks.call };
          await mount(target, "ObjectSwitcher", props);
          await open();
          const entry = entries()[1];
          expect(entry?.tagName, "element").toBe("A");
          expect(entry?.getAttribute("href"), "href").toBe("#globex");
          expect(entries()[2]?.hasAttribute("href"), "address when not available").toBe(false);
          // The browser would open a tab, which the check does not need.
          const stop = (event: Event) => event.preventDefault();
          document.addEventListener("click", stop, { once: true });
          entry?.dispatchEvent(
            new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }),
          );
          await settled();
          expect(picks.count, "calls after a press with mod").toBe(0);
          await userEvent.click(entries()[1] as HTMLElement);
          await closed("a press");
          expect(location.hash, "place after a press").toBe("#globex");
          expect(picks.values, "after a press").toEqual(["globex"]);
        } finally {
          history.replaceState(null, "", hash || location.pathname + location.search);
        }
      },
    },
    actions: {
      requires: "reaches the actions with Tab, and closes when one is pressed",
      async run(target) {
        const presses = recorder();
        const { IconButton } = target.components;
        const actions = createElement(IconButton, {
          icon: "add",
          label: "Create a workspace",
          onPress: presses.call,
        });
        await mount(target, "ObjectSwitcher", { ...base, actions });
        await open();
        await userEvent.tab();
        const holder = getPart(objectSwitcher, "actions");
        expect(holder.contains(document.activeElement), "focus after Tab").toBe(true);
        await userEvent.keyboard("{Enter}");
        await closed("Enter on an action");
        expect(presses.count, "calls").toBe(1);
      },
    },
    many: {
      requires: "shows a hundred at most, says how many there are, and finds the others",
      async run(target) {
        await mount(target, "ObjectSwitcher", { ...base, items: machines, defaultValue: "249" });
        expect(nameIn(root()), "shown").toBe("machine-249");
        await open();
        expect(entries(), "entries").toHaveLength(100);
        expect(getPart(objectSwitcher, "rest").textContent, "words").toContain("250");
        await type("249");
        expect(names(), "the last one").toEqual(["machine-249"]);
      },
    },
  },
});
