import { collapsible } from "@openlinkos/livery-spec";
import { createElement, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount, settled } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Advanced settings", children: createElement("span", null, "Port 8080") };
const field = createElement("input", { name: "port", "aria-label": "Port" });

const trigger = () => getPart(collapsible, "trigger");
const content = () => getPart(collapsible, "content");
/** Of what is in it, because an element that skips its content counts as visible itself. */
const isShown = () => content().firstElementChild?.checkVisibility() ?? false;

export const collapsibleSuite = defineSuite(collapsible, {
  base,
  checks: {
    semantics: {
      requires: "is a button named by the label that says whether it is open, and what it opens",
      async run(target) {
        for (const defaultOpen of [false, true]) {
          await mount(target, "Collapsible", { ...base, defaultOpen });
          expect(trigger()).toHaveRole("button");
          expect(trigger().getAttribute("type"), "type").toBe("button");
          expect(trigger()).toHaveAccessibleName("Advanced settings");
          expect(trigger().getAttribute("aria-expanded"), "aria-expanded").toBe(`${defaultOpen}`);
          expect(isShown(), "details shown").toBe(defaultOpen);
        }
        const opened = trigger().getAttribute("aria-controls");
        expect(opened, "aria-controls").toBe(content().id);
      },
    },
    press: {
      requires: "opens and closes on a press, Enter and Space, says which, and keeps the focus",
      async run(target) {
        const changes = recorder<boolean>();
        await mount(target, "Collapsible", { ...base, onOpenChange: changes.call });
        await userEvent.click(trigger());
        expect(changes.values, "after a press").toEqual([true]);
        await settled();
        expect(isShown(), "details shown after a press").toBe(true);
        await userEvent.keyboard("{Enter}");
        expect(changes.values, "after Enter").toEqual([true, false]);
        await userEvent.keyboard(" ");
        expect(changes.values, "after Space").toEqual([true, false, true]);
        expect(document.activeElement, "focus").toBe(trigger());
      },
    },
    controlled: {
      requires: "stays as the project says",
      async run(target) {
        const { update } = await mount(target, "Collapsible", { ...base, open: false });
        await userEvent.click(trigger());
        await settled();
        expect(isShown(), "details shown after a press").toBe(false);
        await update({ ...base, open: true });
        await settled();
        expect(isShown(), "details shown by the project").toBe(true);
      },
    },
    kept: {
      requires:
        "keeps what was typed when it closes, sends it with the form, and lets nobody get to it",
      async run(target) {
        const around = (element: ReactElement) => createElement("form", null, element);
        const props = { ...base, children: field, defaultOpen: true };
        await mount(target, "Collapsible", props, { around });
        const input = content().querySelector("input");
        const form = document.querySelector("form");
        if (!input || !form) throw new Error("the details are not there");
        await userEvent.fill(input, "8080");
        await userEvent.click(trigger());
        await settled();
        expect(isShown(), "details shown").toBe(false);
        expect(new FormData(form).get("port"), "sent with the form").toBe("8080");
        await userEvent.keyboard("{Tab}");
        expect(content().contains(document.activeElement), "focus in what is closed").toBe(false);
        trigger().click();
        await settled();
        expect(content().querySelector("input"), "the same field").toBe(input);
      },
    },
    found: {
      requires: "opens when the browser finds words in it",
      async run(target) {
        // Browsers without this search do not look into what is closed.
        if (!("onbeforematch" in document.body)) return;
        const changes = recorder<boolean>();
        await mount(target, "Collapsible", { ...base, onOpenChange: changes.call });
        expect(content().getAttribute("hidden"), "hidden").toBe("until-found");
        content().dispatchEvent(new Event("beforematch", { bubbles: true }));
        await settled();
        expect(isShown(), "details shown").toBe(true);
        expect(changes.values, "onOpenChange").toEqual([true]);
      },
    },
  },
});
