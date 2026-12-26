import { type CommandPaletteProps, commandPalette } from "@openlinkos/livery-spec";
import { createElement, Fragment } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type AnyProps, findParts, getPart, mount, settled } from "../mount.ts";
import { composingCheck } from "../shared/input-method.ts";
import { defineSuite, recorder } from "../suite.ts";
import type { ConformanceTarget } from "../target.ts";
import { poll } from "../wait.ts";

const items: CommandPaletteProps["items"] = [
  { id: "machines", label: "Machines", group: "Pages", icon: "machine", href: "#machines" },
  { id: "settings", label: "Settings", group: "Pages", keywords: ["preferences"] },
  { id: "restart", label: "Restart db-primary", group: "Actions", shortcut: "mod+shift+r" },
  { id: "delete", label: "Delete db-primary", group: "Actions", disabled: true },
];
const base: CommandPaletteProps = { items, defaultOpen: true };

const isOpen = () => findParts(commandPalette, "root").length > 0;
const control = () => getPart(commandPalette, "control") as HTMLInputElement;
const labels = () => findParts(commandPalette, "label").map((label) => label.textContent);
const highlighted = () =>
  findParts(commandPalette, "entry")
    .filter((entry) => "highlighted" in entry.dataset)
    .map((entry) => entry.querySelector('[data-livery="command-palette.label"]')?.textContent)
    .join();

const closed = async (after: string) => {
  await settled();
  await poll(isOpen, { message: `open after ${after}` }).toBe(false);
};
const opened = async (after: string) => {
  await poll(isOpen, { message: `open after ${after}` }).toBe(true);
  await settled();
};
const type = async (text: string) => {
  await userEvent.fill(control(), text);
  await settled();
};
const mod = () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform) ? "Meta" : "Control");
const openKeys = () => userEvent.keyboard(`{${mod()}>}k{/${mod()}}`);

/** Enough to be more than what is shown. */
const machines = Array.from({ length: 250 }, (_, index) => ({
  id: String(index),
  label: `machine-${index}`,
}));

/** The palette after something else that can have the focus. */
const besideInput = (target: ConformanceTarget, props: AnyProps) =>
  mount(target, "CommandPalette", props, {
    around: (element) =>
      createElement(Fragment, null, createElement("input", { "aria-label": "Before" }), element),
  });
const before = () => {
  const input = document.querySelector<HTMLInputElement>('input[aria-label="Before"]');
  if (!input) throw new Error("the input of the check is gone");
  return input;
};

export const commandPaletteSuite = defineSuite(commandPalette, {
  base,
  samples: { error: "Machines could not be loaded." },
  reach: {
    entry: {},
    group: {},
    heading: {},
    mark: {},
    match: { props: { defaultSearch: "mach" } },
    description: { props: { items: [{ id: "a", label: "Ada Lin", description: "SRE" }] } },
    shortcut: { props: { items: [{ id: "a", label: "Restart", shortcut: "mod+r" }] } },
    empty: { props: { defaultSearch: "nothing like this" } },
    rest: { props: { items: machines } },
    highlighted: {},
    disabled: {},
  },
  checks: {
    semantics: {
      requires:
        "is a dialog with a name, with a field that controls a list of options in named groups",
      async run(target) {
        await mount(target, "CommandPalette", base);
        expect(getPart(commandPalette, "root")).toHaveRole("dialog");
        expect(getPart(commandPalette, "root")).toHaveAccessibleName(/\S/);
        expect(control()).toHaveRole("combobox");
        expect(control()).toHaveAccessibleName(/\S/);
        const list = getPart(commandPalette, "list");
        expect(list).toHaveRole("listbox");
        expect(list).toHaveAccessibleName(/\S/);
        expect(control().getAttribute("aria-controls"), "aria-controls").toBe(list.id);
        expect(control().getAttribute("aria-expanded"), "aria-expanded").toBe("true");
        for (const entry of findParts(commandPalette, "entry")) expect(entry).toHaveRole("option");
        const groups = findParts(commandPalette, "group");
        expect(groups, "groups").toHaveLength(2);
        expect(groups[0]).toHaveRole("group");
        expect(groups[0]).toHaveAccessibleName("Pages");
      },
    },
    open: {
      requires:
        "opens with the trigger and with mod+K from anywhere, and closes with both, Escape, the button and a press beside it",
      async run(target) {
        const { IconButton } = target.components;
        const changes = recorder<boolean>();
        const trigger = createElement(IconButton, { icon: "search", label: "Search" });
        const props = { items, trigger, onOpenChange: changes.call };
        await besideInput(target, props);
        expect(isOpen(), "open at first").toBe(false);
        const button = document.querySelector<HTMLElement>("button");
        if (!button) throw new Error("the trigger is not there");
        await userEvent.click(button);
        await opened("a press on the trigger");
        expect(document.activeElement, "focus when open").toBe(control());
        await userEvent.keyboard("{Escape}");
        await closed("Escape");
        expect(document.activeElement, "focus after Escape").toBe(button);

        before().focus();
        await openKeys();
        await opened("mod+K");
        await openKeys();
        await closed("mod+K again");
        expect(document.activeElement, "focus after mod+K").toBe(before());

        await openKeys();
        await opened("mod+K");
        (getPart(commandPalette, "field").querySelector("button") as HTMLElement).click();
        await closed("a press on the close button");
        await openKeys();
        await opened("mod+K");
        await userEvent.click(getPart(commandPalette, "scrim"), { position: { x: 5, y: 5 } });
        await closed("a press beside it");
        const pairs = [true, false, true, false, true, false, true, false];
        expect(changes.values, "onOpenChange").toEqual(pairs);
      },
    },
    "gives-way": {
      requires: "leaves mod+K to what uses it itself, and does not cover a dialog",
      async run(target) {
        await besideInput(target, { items });
        const stop = (event: Event) => event.preventDefault();
        before().addEventListener("keydown", stop);
        before().focus();
        await openKeys();
        await settled();
        expect(isOpen(), "open where the keys mean something else").toBe(false);
        before().removeEventListener("keydown", stop);
        const dialog = document.createElement("div");
        dialog.dataset.family = "dialog";
        document.body.append(dialog);
        try {
          await openKeys();
          await settled();
          expect(isOpen(), "open above a dialog").toBe(false);
        } finally {
          dialog.remove();
        }
      },
    },
    find: {
      requires:
        "finds by name, group, description and other words, in any order, without case and accents, the best first",
      async run(target) {
        const things = [
          { id: "1", label: "Open the settings of the cluster" },
          { id: "2", label: "Settings", keywords: ["preferences"] },
          { id: "3", label: "Café", description: "Third floor" },
          { id: "4", label: "数据库主节点", keywords: ["shujuku"] },
          { id: "5", label: "Reset settings", group: "Actions" },
        ];
        await mount(target, "CommandPalette", { items: things, defaultOpen: true });
        for (const [text, found] of [
          ["", things.map(({ label }) => label)],
          ["settings", ["Settings", "Open the settings of the cluster", "Reset settings"]],
          ["cluster SETT", ["Open the settings of the cluster"]],
          ["preferences", ["Settings"]],
          ["cafe", ["Café"]],
          ["third", ["Café"]],
          ["数据", ["数据库主节点"]],
          ["shujuku", ["数据库主节点"]],
          ["actions reset", ["Reset settings"]],
          ["settings nowhere", []],
        ] as const) {
          await type(text);
          expect(labels(), `typed: “${text}”`).toEqual(found);
        }
        await type("cafe");
        const match = findParts(commandPalette, "match").map((part) => part.textContent);
        expect(match, "letters that were typed").toEqual(["Café"]);
      },
    },
    move: {
      requires:
        "highlights the first entry, also after typing, and moves with the arrows while the focus stays",
      async run(target) {
        await mount(target, "CommandPalette", base);
        await settled();
        expect(highlighted(), "at first").toBe("Machines");
        await userEvent.keyboard("{ArrowDown}");
        expect(highlighted(), "after Down").toBe("Settings");
        const active = control().getAttribute("aria-activedescendant");
        expect(document.getElementById(active ?? "")?.textContent, "spoken").toContain("Settings");
        await userEvent.keyboard("{ArrowUp}");
        expect(highlighted(), "after Up").toBe("Machines");
        await type("rest");
        expect(highlighted(), "after typing").toBe("Restart db-primary");
        expect(document.activeElement, "focus").toBe(control());
      },
    },
    take: {
      requires:
        "does the highlighted action with Enter or a press, once, after it closed, and nothing that is not available",
      async run(target) {
        const calls: string[] = [];
        const onPress = () => {
          const going = findParts(commandPalette, "root").every((r) => "endingStyle" in r.dataset);
          calls.push(going ? "after it closed" : "while it was open");
          before().focus();
        };
        const run = { id: "restart", label: "Restart db-primary", onPress };
        const things = [run, { id: "delete", label: "Delete it", onPress, disabled: true }];
        const { IconButton } = target.components;
        const trigger = createElement(IconButton, { icon: "search", label: "Search" });
        await besideInput(target, { items: things, trigger, defaultOpen: true });
        await settled();
        await userEvent.keyboard("{Enter}");
        expect(calls, "after Enter").toHaveLength(1);
        await closed("Enter");
        expect(document.activeElement, "focus, moved by the action").toBe(before());

        await openKeys();
        await opened("mod+K");
        await userEvent.click(findParts(commandPalette, "entry")[0] as HTMLElement);
        await closed("a press");
        expect(calls, "after a press").toHaveLength(2);

        await openKeys();
        await opened("mod+K");
        await type("delete");
        await userEvent.keyboard("{Enter}");
        findParts(commandPalette, "entry")[0]?.click();
        expect(calls, "after Enter and a press on one that is not available").toHaveLength(2);
        expect(isOpen(), "open after that").toBe(true);
        expect(calls.join(), "called").not.toContain("while");
      },
    },
    fast: {
      requires: "takes what was typed for, however fast the letters and Enter follow the opening",
      async run(target) {
        const calls: string[] = [];
        const things = ["Delete", "Pause", "Restart"].map((label) => ({
          id: label,
          label,
          onPress: () => calls.push(label),
        }));
        await besideInput(target, { items: things });
        before().focus();
        const [down, up] = [`{${mod()}>}k{/${mod()}}`, "restart{Enter}"];
        await userEvent.keyboard(down + up);
        expect(calls, "taken").toEqual(["Restart"]);
        expect(before().value, "letters that went to the page").toBe("");
      },
    },
    space: {
      requires: "does nothing on Space, also when nothing is typed yet",
      async run(target) {
        const presses = recorder();
        const things = [{ id: "restart", label: "Restart", onPress: presses.call }];
        await mount(target, "CommandPalette", { items: things, defaultOpen: true });
        await settled();
        await userEvent.keyboard(" ");
        expect(presses.count, "calls after Space").toBe(0);
      },
    },
    composing: composingCheck(async (target, onPress) => {
      const things = [{ id: "restart", label: "重启", onPress }];
      await mount(target, "CommandPalette", { items: things, defaultOpen: true });
      await settled();
      return control();
    }, "重启"),
    link: {
      requires:
        "makes an entry with an address a link, which Enter follows and a press with mod opens elsewhere",
      async run(target) {
        const { hash } = location;
        try {
          await mount(target, "CommandPalette", base);
          await settled();
          const [entry] = findParts(commandPalette, "entry");
          expect(entry?.tagName, "element").toBe("A");
          expect(entry?.getAttribute("href"), "href").toBe("#machines");
          // The browser would open a tab, which the check does not need.
          const stop = (event: Event) => event.preventDefault();
          document.addEventListener("click", stop, { once: true });
          entry?.dispatchEvent(
            new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }),
          );
          await settled();
          expect(isOpen(), "open after a press with mod").toBe(true);
          await userEvent.keyboard("{Enter}");
          await closed("Enter");
          expect(location.hash, "place after Enter").toBe("#machines");
        } finally {
          history.replaceState(null, "", hash || location.pathname + location.search);
        }
      },
    },
    text: {
      requires: "keeps what is typed when an entry is taken, and starts empty the next time",
      async run(target) {
        const texts = recorder<string>();
        await mount(target, "CommandPalette", { ...base, onSearchChange: texts.call });
        await settled();
        await userEvent.keyboard("sett");
        await settled();
        await userEvent.keyboard("{Enter}");
        await closed("Enter");
        expect(texts.values, "onSearchChange").toEqual(["s", "se", "set", "sett", ""]);
        await openKeys();
        await opened("mod+K");
        expect(control().value, "text the next time").toBe("");
      },
    },
    asking: {
      requires: "gives the words once a person stops typing, and an empty text after it closed",
      async run(target) {
        const words = recorder<string>();
        await mount(target, "CommandPalette", {
          ...base,
          defaultOpen: true,
          onSearchCommit: words.call,
        });
        await settled();
        await userEvent.keyboard("sett");
        expect(words.values, "words before a pause").toEqual([]);
        await poll(() => words.values, { message: "words after a pause" }).toEqual(["sett"]);
        await userEvent.keyboard("{Escape}");
        await poll(() => words.values.at(-1), { message: "words when closed" }).toBe("");
      },
    },
    server: {
      requires:
        "shows entries marked `always` whatever is typed, and keeps the others while it is busy",
      async run(target) {
        const things = [
          { id: "1", label: "Settings" },
          { id: "2", label: "Found by the server", always: true },
        ];
        const props = { items: things, defaultOpen: true, busy: true };
        const { update } = await mount(target, "CommandPalette", props);
        await settled();
        await type("xyz");
        expect(labels(), "typed: “xyz”").toEqual(["Found by the server"]);
        expect(getPart(commandPalette, "list").getAttribute("aria-busy"), "aria-busy").toBe("true");
        await update({ ...props, items: [] });
        await settled();
        expect(findParts(commandPalette, "empty"), "“nothing found” while busy").toHaveLength(0);
      },
    },
    many: {
      requires: "shows a hundred at most, and says how many there are",
      async run(target) {
        await mount(target, "CommandPalette", { items: machines, defaultOpen: true });
        await settled();
        expect(findParts(commandPalette, "entry"), "entries").toHaveLength(100);
        expect(getPart(commandPalette, "rest").textContent, "words").toContain("250");
        await type("machine-249");
        expect(labels(), "the last one").toEqual(["machine-249"]);
      },
    },
    announced: {
      requires:
        "says politely how many were found and that there is nothing, and at once what went wrong",
      async run(target) {
        const props = { items, defaultOpen: true };
        const { update } = await mount(target, "CommandPalette", props);
        await settled();
        const said = () => {
          const region = getPart(commandPalette, "root").querySelector('[role="status"]');
          return region?.getAttribute("aria-live") === "polite" ? region.textContent : "";
        };
        expect(said(), "with four entries").toContain("4");
        await type("xyz");
        expect(said(), "with none").toContain("xyz");
        await update({ ...props, error: "Machines could not be loaded." });
        const alert = getPart(commandPalette, "root").querySelector('[role="alert"]');
        expect(alert?.textContent, "with an error").toContain("Machines could not be loaded.");
      },
    },
  },
});
