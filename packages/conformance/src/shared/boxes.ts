// What the suites of the layout components share: things to lay out, and where they ended up.

import { stack } from "@openlinkos/livery-spec";
import { type CSSProperties, createElement, Fragment, type ReactElement } from "react";
import { expect } from "vitest";
import { type Around, getPart, mount } from "../mount.ts";
import type { ConformanceTarget } from "../target.ts";

/** Plain things of the given sizes. */
export const things = (...sizes: readonly CSSProperties[]): ReactElement[] =>
  sizes.map((style, index) => createElement("div", { key: index, style }, index + 1));

/** Three with an edge and of different sizes, so that a picture shows where they are. */
export const blocks = (): ReactElement[] =>
  things(
    ...[
      { minInlineSize: 40, minBlockSize: 20 },
      { minInlineSize: 80, minBlockSize: 60, paddingBlockStart: 12 },
      { minInlineSize: 60, minBlockSize: 40 },
    ].map((size) => ({ ...size, border: "1px solid" })),
  );

/** Where the children of an element are, by the direction of the text around the element. */
export function placesIn(element: Element) {
  const rightToLeft = getComputedStyle(element.parentElement ?? element).direction === "rtl";
  const outer = element.getBoundingClientRect();
  return [...element.children].map((child) => {
    const { left, right, top, bottom, width, height } = child.getBoundingClientRect();
    return {
      start: rightToLeft ? outer.right - right : left - outer.left,
      end: rightToLeft ? left - outer.left : outer.right - right,
      top: top - outer.top,
      bottom: bottom - outer.top,
      width,
      height,
    };
  });
}

/** Room of a given width, in a text that runs in a given direction, or in that of the page. */
export const room =
  (inlineSize: number | string, dir?: "ltr" | "rtl"): Around =>
  (element) =>
    createElement("div", { dir, style: { inlineSize } }, element);

/** That the distances of the words, in their order, never become smaller, and that `none` is none. */
export function expectGrowing(distances: Readonly<Record<string, number>>): void {
  let before: readonly [word: string, distance: number] | undefined;
  for (const [word, distance] of Object.entries(distances)) {
    if (word === "none") expect(distance, "none").toBeCloseTo(0, 0);
    else expect(distance, word).toBeGreaterThan(0);
    if (before) {
      const [less, smaller] = before;
      expect(distance, `${word}, after ${less}`).toBeGreaterThanOrEqual(smaller - 0.5);
    }
    before = [word, distance];
  }
}

/** That a component without anything in it, between two things in a stack, leaves no second gap. */
export async function expectNoGapWhenEmpty(target: ConformanceTarget, name: string) {
  const [before, after] = things({ blockSize: 20 }, { blockSize: 20 });
  const distance = () => {
    const places = placesIn(getPart(stack, "root"));
    return (places.at(-1)?.top ?? 0) - (places[0]?.bottom ?? 0);
  };
  await mount(target, "Stack", { gap: "wide", children: [before, after] });
  const wanted = distance();
  await mount(
    target,
    name,
    { children: [false, null] },
    {
      around: (element, { Stack }) => {
        const empty = createElement(Fragment, { key: "empty" }, element);
        const props = { gap: "wide", children: [before, empty, after] } as const;
        return createElement(Stack, props);
      },
    },
  );
  expect(distance(), "distance around an empty one").toBe(wanted);
}
