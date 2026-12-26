import { card } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { title: "api-gateway" };
const full = { ...base, href: "#conformance", description: "Every 1 min", children: "142 ms" };

/** What a press hits at a point of an element, given as shares of its width and height. */
function hit(element: Element, across: number, down: number): Element | null {
  const { left, top, width, height } = element.getBoundingClientRect();
  return document.elementFromPoint(left + width * across, top + height * down);
}

export const cardSuite = defineSuite(card, {
  base,
  samples: { href: "#conformance", description: "Every 1 min, from Frankfurt", children: "142 ms" },
  checks: {
    name: {
      requires: "is an article with the name of its title, which is a heading",
      async run(target) {
        await mount(target, "Card", full);
        const root = getPart(card, "root");
        expect(root).toHaveRole("article");
        expect(root).toHaveAccessibleName(base.title);
        expect(getPart(card, "title").localName, "heading").toBe("h2");
        await mount(target, "Card", base, {
          around: (element, { Section }) => {
            const props = { title: "Services", children: element };
            return createElement(Section, props);
          },
        });
        expect(getPart(card, "title").localName, "heading in a section").toBe("h3");
      },
    },
    press: {
      requires: "with an address, is one link with the name of the object, pressed anywhere",
      async run(target) {
        await mount(target, "Card", full);
        const link = getPart(card, "link");
        expect(link).toHaveRole("link");
        expect(link, "the name of the link").toHaveAccessibleName(base.title);
        expect(link.getAttribute("href")).toBe(full.href);
        for (const part of ["root", "description", "content"] as const) {
          for (const share of [0.05, 0.5, 0.95]) {
            const found = hit(getPart(card, part), share, share);
            expect(found, `what is pressed in ${part}`).toBe(link);
          }
        }
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(link);
      },
    },
    inside: {
      requires: "leaves a press on what can be pressed by itself to that",
      async run(target) {
        const pressed = recorder<string>();
        const button = (name: string) =>
          createElement("button", { type: "button", onClick: () => pressed.call(name) }, name);
        const props = { ...full, children: button("content"), actions: button("actions") };
        await mount(target, "Card", props);
        const before = location.hash;
        for (const part of ["actions", "content"] as const) {
          const [element] = getPart(card, part).children;
          if (!element) throw new Error(`nothing in ${part}`);
          expect(hit(element, 0.5, 0.5), `what is pressed in ${part}`).toBe(element);
          await userEvent.click(element);
        }
        expect(pressed.values).toEqual(["actions", "content"]);
        expect(location.hash, "the address afterwards").toBe(before);
      },
    },
    still: {
      requires: "without an address, is nothing to press",
      async run(target) {
        await mount(target, "Card", { ...full, href: undefined });
        const found = getPart(card, "root").querySelectorAll("a, button, [tabindex]");
        expect(found, "things to press").toHaveLength(0);
      },
    },
    status: {
      requires: "shows the condition in a word and a mark, and nothing without a word",
      async run(target) {
        for (const status of Object.keys(card.props.status.values)) {
          await mount(target, "Card", { ...base, status, statusLabel: "Paused" });
          const badge = getPart(card, "badge");
          expect(badge.textContent, status).toBe("Paused");
          expect(badge.querySelector("svg"), `mark of ${status}`).not.toBeNull();
        }
        await mount(target, "Card", base);
        expect(findParts(card, "badge"), "badges without a word").toHaveLength(0);
      },
    },
  },
});
