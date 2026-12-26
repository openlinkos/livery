import type { Implementation } from "@openlinkos/livery-spec";
import { confirmDialog, type MenuProps, menu } from "@openlinkos/livery-spec";
import { createElement, Fragment, type ReactElement, useState } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { buttonNamed, closed, element, eventually, opened, opener } from "../shared/overlays.ts";
import { baseProps, defineSuite, recorder } from "../suite.ts";
import type { ConformanceTarget } from "../target.ts";

type Items = MenuProps["items"];

const items: Items = [
  { id: "restart", label: "Restart" },
  { id: "rename", label: "Rename" },
  { id: "delete", label: "Delete", intent: "danger" },
];

const full: Items = [
  { id: "open", label: "Open", icon: "external", href: "#open", group: "Machine" },
  {
    id: "restart",
    label: "Restart",
    icon: "refresh",
    description: "Takes about a minute.",
    shortcut: "mod+r",
    group: "Machine",
  },
  { id: "pin", label: "Pin to the top", toggle: "on", group: "List" },
  { id: "mute", label: "Mute", toggle: "off", group: "List" },
  {
    id: "delete",
    label: "Delete",
    intent: "danger",
    disabled: true,
    description: "Only owners can do this.",
  },
];

const entry = (index: number) => findParts(menu, "entry")[index] as HTMLElement;
const reached = () =>
  findParts(menu, "entry").findIndex((found) => found.dataset.highlighted === "");

/** Waits until it is open and listens to the keyboard. */
async function ready() {
  const root = await opened(menu);
  await eventually(() => root.contains(document.activeElement), "focus inside").toBe(true);
}

export const menuSuite = defineSuite(menu, {
  base: (components): MenuProps => ({ trigger: opener(components), items, defaultOpen: true }),
  reach: {
    heading: { props: { items: full } },
    check: { props: { items: full } },
    icon: { props: { items: full } },
    description: { props: { items: full } },
    shortcut: { props: { items: full } },
    disabled: { props: { items: full } },
    highlighted: {
      async act() {
        await ready();
        await userEvent.keyboard("{ArrowDown}");
      },
    },
  },
  checks: {
    name: {
      requires:
        "is a menu named by its trigger, which says that it opens one and whether it is open",
      async run(target) {
        await mount(target, "Menu", props(target));
        const root = await opened(menu);
        const trigger = buttonNamed("Open it");
        expect(root).toHaveRole("menu");
        expect(root).toHaveAccessibleName("Open it");
        expect(entry(0)).toHaveRole("menuitem");
        expect(trigger.getAttribute("aria-haspopup"), "aria-haspopup").toBe("menu");
        expect(trigger.getAttribute("aria-expanded"), "aria-expanded, open").toBe("true");
        await userEvent.keyboard("{Escape}");
        await closed(menu);
        expect(trigger.getAttribute("aria-expanded"), "aria-expanded, closed").toBe("false");
      },
    },
    keyboard: {
      requires:
        "opens with Enter on its first entry, moves with the arrows, Home, End and first letters, and closes with Escape",
      async run(target) {
        const changes = recorder<boolean>();
        await mount(target, "Menu", {
          ...props(target),
          defaultOpen: false,
          onOpenChange: changes.call,
        });
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        await opened(menu);
        for (const [key, index] of [
          [undefined, 0],
          ["{ArrowDown}", 1],
          ["{End}", 2],
          ["{Home}", 0],
          ["{ArrowUp}", 2],
          ["{ArrowDown}", 0],
          ["ren", 1],
        ] as const) {
          if (key) await userEvent.keyboard(key);
          await eventually(reached, `the entry reached with ${key ?? "Enter"}`).toBe(index);
          expect(document.activeElement, "focus").toBe(entry(index));
        }
        // The letters typed before would still count as the start of a word.
        await userEvent.keyboard("{Escape}");
        await closed(menu);
        await eventually(() => document.activeElement, "focus after it closed").toBe(
          buttonNamed("Open it"),
        );
        expect(changes.values, "what onOpenChange gave").toEqual([true, false]);
      },
    },
    press: {
      requires: "calls onPress once for Enter and for a click, and closes with the focus back",
      async run(target) {
        for (const [way, act] of [
          ["Enter", () => userEvent.keyboard("{Enter}")],
          ["a click", () => userEvent.click(entry(0))],
        ] as const) {
          const presses = recorder();
          const pressed: Items = [{ id: "restart", label: "Restart", onPress: presses.call }];
          await mount(target, "Menu", { ...props(target), items: pressed, defaultOpen: false });
          await userEvent.tab();
          await userEvent.keyboard("{Enter}");
          await opened(menu);
          await eventually(reached, "the entry reached").toBe(0);
          await act();
          await closed(menu);
          expect(presses.values, `what onPress gave after ${way}`).toEqual([undefined]);
          await eventually(() => document.activeElement, `focus after ${way}`).toBe(
            buttonNamed("Open it"),
          );
        }
      },
    },
    toggle: {
      requires: "says whether an entry is on, and stays open when it is pressed",
      async run(target) {
        const presses = recorder();
        const wanted = (toggle: "on" | "off") => ({
          ...props(target),
          items: [{ id: "pin", label: "Pin", toggle, onPress: presses.call }],
        });
        const { update } = await mount(target, "Menu", wanted("off"));
        await opened(menu);
        expect(entry(0)).toHaveRole("menuitemcheckbox");
        expect(entry(0).getAttribute("aria-checked"), "aria-checked, off").toBe("false");
        await userEvent.click(entry(0));
        expect(presses.values, "what onPress gave").toEqual([undefined]);
        await settled();
        expect(findParts(menu, "root").length, "open after it was pressed").toBe(1);
        await update(wanted("on"));
        expect(entry(0).getAttribute("aria-checked"), "aria-checked, on").toBe("true");
      },
    },
    disabled: {
      requires: "reaches an entry that is disabled, so that it can be read, and does not press it",
      async run(target) {
        const presses = recorder();
        await mount(target, "Menu", {
          ...props(target),
          items: [
            { id: "one", label: "Restart" },
            {
              id: "two",
              label: "Delete",
              description: "Only owners can do this.",
              disabled: true,
              onPress: presses.call,
            },
            { id: "three", label: "Open", disabled: true, href: "#open", onPress: presses.call },
          ],
        });
        await ready();
        await userEvent.keyboard("{End}{ArrowUp}");
        await eventually(reached, "the entry reached").toBe(1);
        expect(entry(1).getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        expect(entry(1)).toHaveAccessibleDescription("Only owners can do this.");
        await userEvent.keyboard("{Enter}");
        await userEvent.click(entry(1), { force: true });
        await userEvent.click(entry(2), { force: true });
        await settled();
        expect(presses.count, "presses").toBe(0);
        expect(findParts(menu, "root").length, "still open").toBe(1);
        expect(entry(2).getAttribute("href"), "its address").toBeNull();
      },
    },
    address: {
      requires: "makes an entry with an address a link, and closes when it is pressed",
      async run(target) {
        const presses = recorder();
        await mount(target, "Menu", {
          ...props(target),
          items: [{ id: "open", label: "Open", href: "#conformance", onPress: presses.call }],
        });
        await opened(menu);
        expect(entry(0).tagName, "the element").toBe("A");
        expect(entry(0)).toHaveRole("menuitem");
        expect(entry(0).getAttribute("href"), "its address").toBe("#conformance");
        await userEvent.click(entry(0));
        await closed(menu);
        expect(location.hash, "where it led").toBe("#conformance");
        expect(presses.count, "presses").toBe(1);
        history.replaceState(null, "", location.pathname + location.search);
      },
    },
    words: {
      requires:
        "names an entry by its label alone, with the description and the keys read beside it",
      async run(target) {
        await mount(target, "Menu", { ...props(target), items: full });
        await opened(menu);
        expect(entry(1)).toHaveAccessibleName("Restart");
        expect(entry(1)).toHaveAccessibleDescription("Takes about a minute.");
        expect(entry(1).getAttribute("aria-keyshortcuts") ?? "", "the keys").toMatch(
          /^(Meta|Control)\+R$/,
        );
        expect(entry(0).getAttribute("aria-keyshortcuts"), "keys of another").toBeNull();
      },
    },
    groups: {
      requires: "puts entries with the same group under its name, and the others apart",
      async run(target) {
        await mount(target, "Menu", { ...props(target), items: full });
        await opened(menu);
        const groups = findParts(menu, "group");
        const sizes = groups.map((group) => group.querySelectorAll("[role^=menuitem]").length);
        expect(sizes, "entries in each group").toEqual([2, 2, 1]);
        expect(groups[0]).toHaveRole("group");
        expect(groups[0], "the first group").toHaveAccessibleName("Machine");
        expect(findParts(menu, "heading").length, "headings").toBe(2);
      },
    },
    empty: {
      requires: "says so when there is nothing to choose from",
      async run(target) {
        await mount(target, "Menu", { ...props(target), items: [] });
        const root = await opened(menu);
        const empty = getPart(menu, "empty");
        expect(empty.textContent, "the words").not.toBe("");
        expect(empty.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        await userEvent.keyboard("{Escape}");
        await closed(menu);
        expect(root.isConnected, "still there").toBe(false);
      },
    },
    page: {
      requires: "leaves the page beside it in use, and closes when that is pressed",
      async run(target) {
        const presses = recorder();
        const around = (tested: ReactElement, { Button }: Implementation) =>
          createElement(
            Fragment,
            null,
            tested,
            element(Button, { children: "Next", onPress: presses.call }),
          );
        await mount(target, "Menu", props(target), { around });
        await opened(menu);
        const next = buttonNamed("Next");
        const hidden = next.closest('[aria-hidden="true"], [inert]') !== null;
        expect(hidden, "the page is hidden").toBe(false);
        await userEvent.click(next);
        await closed(menu);
        expect(presses.count, "presses that reach the page").toBe(1);
      },
    },
    dialog: {
      requires: "stands above a dialog that it is opened in, and Escape closes it alone",
      async run(target) {
        const around = (tested: ReactElement, { Dialog }: Implementation) =>
          element(Dialog, { title: "A dialog", defaultOpen: true, children: tested });
        await mount(target, "Menu", { ...props(target), defaultOpen: false }, { around });
        await eventually(() => document.querySelectorAll("[role=dialog]").length, "dialog").toBe(1);
        await settled();
        await userEvent.click(buttonNamed("Open it"));
        const root = await opened(menu);
        const { left, top, width, height } = root.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        expect(root.contains(hit), "what is seen in its middle").toBe(true);
        await userEvent.keyboard("{Escape}");
        await closed(menu);
        expect(document.querySelectorAll("[role=dialog]").length, "the dialog").toBe(1);
      },
    },
    question: {
      requires: "can open a question, after which the focus is back on the trigger",
      async run(target) {
        const { Menu, ConfirmDialog } = target.components;
        const trigger = opener(target.components);
        function Row() {
          const [asking, setAsking] = useState(false);
          return createElement(
            Fragment,
            null,
            element(Menu, {
              trigger,
              items: [{ id: "delete", label: "Delete", onPress: () => setAsking(true) }],
            }),
            element(ConfirmDialog, {
              title: "Delete api-gateway?",
              description: "Its records are gone for good.",
              action: "Delete machine",
              open: asking,
              onOpenChange: setAsking,
              onConfirm: () => {},
            }),
          );
        }
        // The row is rendered beside the menu of the mount, which stays closed.
        await mount(
          target,
          "Menu",
          { ...props(target), trigger: opener(target.components, "Another"), defaultOpen: false },
          { around: (tested) => createElement(Fragment, null, createElement(Row), tested) },
        );
        await userEvent.click(buttonNamed("Open it"));
        await opened(menu);
        await userEvent.click(entry(0));
        const root = await opened(confirmDialog);
        await closed(menu);
        await eventually(() => root.contains(document.activeElement), "focus inside").toBe(true);
        await userEvent.keyboard("{Escape}");
        await closed(confirmDialog);
        await eventually(() => document.activeElement, "focus after the question").toBe(
          buttonNamed("Open it"),
        );
      },
    },
  },
});

function props(target: ConformanceTarget) {
  return baseProps(menuSuite, target);
}
