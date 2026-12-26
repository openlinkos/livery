import { card, section } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { type Around, findParts, getPart, mount } from "../mount.ts";
import { room, things } from "../shared/boxes.ts";
import { defineSuite } from "../suite.ts";

const base = { title: "Notifications", children: "Nobody is told about anything yet." };
const button = createElement("button", { type: "button" }, "Add a channel");

const inCard: Around = (element, { Card }) => {
  const props = { title: "Backups", children: element };
  return createElement(Card, props);
};

export const sectionSuite = defineSuite(section, {
  base,
  samples: { description: "Who is told when a check fails.", actions: button },
  reach: { nested: { around: inCard } },
  checks: {
    name: {
      requires: "is a landmark with the name of its title",
      async run(target) {
        await mount(target, "Section", base);
        const root = getPart(section, "root");
        expect(root).toHaveRole("region");
        expect(root).toHaveAccessibleName(base.title);
      },
    },
    levels: {
      requires: "has a heading of level 2, and one level more in every section around it, up to 6",
      async run(target) {
        const nest = (depth: number): Record<string, unknown> => ({
          title: `Depth ${depth}`,
          children:
            depth < 7
              ? createElement(target.components.Section, nest(depth + 1) as typeof base)
              : "The last one",
        });
        await mount(target, "Section", nest(2));
        const levels = findParts(section, "title").map(({ localName }) => localName);
        expect(levels).toEqual(["h2", "h3", "h4", "h5", "h6", "h6"]);
      },
    },
    distance: {
      requires: "keeps the same distance between all things in it",
      async run(target) {
        const block = { blockSize: 20 };
        await mount(target, "Section", { ...base, children: things(block, block, block) });
        const { children } = getPart(section, "content");
        const [first, second, third] = [...children].map((one) => one.getBoundingClientRect());
        const distance = (second?.top ?? 0) - (first?.bottom ?? 0);
        expect(distance, "distance").toBeGreaterThan(0);
        expect((third?.top ?? 0) - (second?.bottom ?? 0), "the next").toBeCloseTo(distance, 0);
      },
    },
    "in another": {
      requires:
        "has a title that is smaller than that of the section, the card or the dialog around it",
      async run(target) {
        const sizeOf = (element: Element | undefined) =>
          Number.parseFloat(element ? getComputedStyle(element).fontSize : "");
        const inner = createElement(target.components.Section, base);
        await mount(target, "Section", { title: "Outer", children: inner });
        const [outer, nested] = findParts(section, "title").map(sizeOf);
        expect(nested, "in a section").toBeLessThan(outer ?? 0);
        await mount(target, "Section", base, { around: inCard });
        const size = sizeOf(getPart(section, "title"));
        expect(size, "in a card").toBeLessThan(sizeOf(getPart(card, "title")));
      },
    },
    line: {
      requires:
        "has its title at the same height as the section beside it, whatever each of them has",
      async run(target) {
        const { Button } = target.components;
        const range = document.createRange();
        for (const [what, props] of Object.entries({
          actions: { actions: createElement(Button, null, "Add a channel") },
          "a second line": { description: "Who is told when a check fails." },
        })) {
          await mount(target, "Section", base, {
            around: (element, { Grid, Section }) => {
              const other = { ...base, ...props };
              const pair = [element, createElement(Section, { key: "other", ...other })];
              const grid = { columns: "2", children: pair } as const;
              const style = { inlineSize: 720 };
              return createElement("div", { style }, createElement(Grid, grid));
            },
          });
          const [one, other] = findParts(section, "title").map((title) => {
            range.selectNodeContents(title);
            const { top, height } = range.getBoundingClientRect();
            return top + height / 2;
          });
          expect(other, `beside one with ${what}`).toBeCloseTo(one ?? 0, 0);
        }
      },
    },
    alone: {
      requires: "is as high as its head when there is nothing under it",
      async run(target) {
        await mount(target, "Section", { ...base, children: undefined, actions: button });
        const height = (part: "root" | "head") =>
          getPart(section, part).getBoundingClientRect().height;
        expect(height("root"), "height").toBeCloseTo(height("head"), 0);
      },
    },
    words: {
      requires: "leaves the words enough room beside the actions, and puts these below otherwise",
      async run(target) {
        const long = "Wiederherstellungsschlüssel und Benachrichtigungen";
        const actions = createElement(
          "button",
          { type: "button", style: { inlineSize: 180 } },
          "Add",
        );
        const props = { ...base, title: long, actions };
        const beside = async (width: number) => {
          await mount(target, "Section", props, { around: room(width) });
          const words = getPart(section, "words").getBoundingClientRect();
          const { left, top } = getPart(section, "actions").getBoundingClientRect();
          expect(words.width, `room for the words at ${width} pixels`).toBeGreaterThan(150);
          return left >= words.right && top < words.bottom;
        };
        expect(await beside(600), "beside each other at 600 pixels").toBe(true);
        expect(await beside(280), "beside each other at 280 pixels").toBe(false);
      },
    },
  },
});
