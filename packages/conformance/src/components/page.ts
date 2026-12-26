import { page } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { page as browser } from "vitest/browser";
import { type Around, getPart, mount } from "../mount.ts";
import { blocks, placesIn, room, things } from "../shared/boxes.ts";
import { defineSuite } from "../suite.ts";

const block = { blockSize: 20 };

/** What a page stands in when it has a height of its own, as in an `AppShell`. */
const high: Around = (element) => {
  const style = { display: "flex", flexDirection: "column", blockSize: 800 } as const;
  return createElement("div", { style }, element);
};
const places = () => placesIn(getPart(page, "root"));

export const pageSuite = defineSuite(page, {
  base: { children: "Nothing has happened yet." },
  apart: {
    width: {
      props: { children: blocks() },
      around: room(2400),
      // A style can begin all pages at one line. Then they differ at the other end.
      act: () => browser.viewport(2400, 800),
    },
  },
  checks: {
    width: {
      requires: "makes the content wider from `narrow` to `full`, and keeps it off the edges",
      async run(target) {
        let before = 0;
        for (const width of Object.keys(page.props.width.values)) {
          await mount(target, "Page", { width, children: things(block) }, { around: room(2400) });
          const [content] = places();
          expect(content?.width, width).toBeGreaterThan(before);
          expect(content?.start, `${width}, room at the start`).toBeGreaterThan(0);
          expect(content?.end, `${width}, room at the end`).toBeGreaterThan(0);
          before = content?.width ?? 0;
        }
        expect(before, "full, share of the room").toBeGreaterThan(0.9 * 2400);
      },
    },
    room: {
      requires: "is never wider than its room, and gives most of a narrow window to the content",
      async run(target) {
        for (const width of Object.keys(page.props.width.values)) {
          await mount(target, "Page", { width, children: things(block) }, { around: room(320) });
          const [content] = places();
          const { width: found } = getPart(page, "root").getBoundingClientRect();
          expect(found, `${width}, the page`).toBeCloseTo(320, 0);
          expect(content?.width, `${width}, the content`).toBeGreaterThanOrEqual(256);
          expect(content?.end, `${width}, room at the end`).toBeGreaterThan(0);
        }
      },
    },
    order: {
      requires: "puts the head first and everything under each other, with the same distance",
      async run(target) {
        await mount(target, "Page", { header: "Machines", children: things(block, block, block) });
        const [head, first, second, third] = places();
        const distance = (one = head, other = head) => (other?.top ?? 0) - (one?.bottom ?? 0);
        const { firstElementChild } = getPart(page, "root");
        expect(firstElementChild, "what comes first").toBe(getPart(page, "header"));
        expect(distance(head, first), "after the head").toBeGreaterThan(0);
        expect(distance(first, second), "after the first").toBeGreaterThan(0);
        expect(distance(second, third), "after the second").toBeCloseTo(distance(first, second), 0);
      },
    },
    height: {
      requires: "with `full`, gives the height that is left to the last thing",
      async run(target) {
        const last = () => places().at(-1)?.height ?? 0;
        for (const [width, wanted] of [
          ["wide", 40],
          ["full", 400],
        ] as const) {
          await mount(
            target,
            "Page",
            { width, children: things(block, { minBlockSize: 40 }) },
            { around: high },
          );
          if (width === "full") expect(last(), width).toBeGreaterThan(wanted);
          else expect(last(), width).toBeCloseTo(wanted, 0);
        }
      },
    },
    alone: {
      requires: "with a `brand`, is the main part of the document and fills the window",
      async run(target) {
        await mount(target, "Page", { children: things(block) });
        expect(getPart(page, "root"), "inside a frame, which has the main part").not.toHaveRole(
          "main",
        );
        await mount(target, "Page", {
          brand: "Beacon",
          header: "Sign in",
          children: things(block),
        });
        const root = getPart(page, "root");
        expect(root, "alone").toHaveRole("main");
        expect(root.firstElementChild, "first").toBe(getPart(page, "brand"));
        expect(root.getBoundingClientRect().height, "height").toBeGreaterThanOrEqual(
          window.innerHeight,
        );
      },
    },
  },
});
