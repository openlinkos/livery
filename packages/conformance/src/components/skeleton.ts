import { type SkeletonProps, skeleton } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { eventually } from "../shared/overlays.ts";
import { defineSuite } from "../suite.ts";

const shapes = Object.keys(skeleton.props.shape.values) as NonNullable<SkeletonProps["shape"]>[];

/** How much one sees of an element, from 0 to 1. */
function visibility(element: Element | null): number {
  if (!element) return 1;
  const { opacity, visibility: shown } = getComputedStyle(element);
  return shown === "hidden" ? 0 : Number(opacity) * visibility(element.parentElement);
}

/** What a screen reader reads of it. */
function words(): string {
  const root = getPart(skeleton, "root").cloneNode(true) as HTMLElement;
  for (const hidden of root.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return root.textContent?.trim() ?? "";
}

export const skeletonSuite = defineSuite(skeleton, {
  base: {},
  samples: { count: 2 },
  checks: {
    words: {
      requires: "says that something is loading, and what, and keeps the bars to itself",
      async run(target) {
        const { update } = await mount(target, "Skeleton", {});
        const root = getPart(skeleton, "root");
        expect(root).toHaveRole("status");
        expect(words(), "what is read").not.toBe("");
        await update({ label: "Machines" });
        expect(words(), "what is read").toContain("Machines");
        for (const entry of findParts(skeleton, "entry")) {
          expect(entry.closest('[aria-hidden="true"]'), "a hidden entry").not.toBe(null);
        }
        expect(root.querySelectorAll("a, button, [tabindex]").length, "stops for Tab").toBe(0);
      },
    },
    count: {
      requires: "shows as many entries as it is told, at least one, and a few when it is not",
      async run(target) {
        for (const shape of shapes) {
          const { update } = await mount(target, "Skeleton", { shape, count: 7 });
          expect(findParts(skeleton, "entry").length, `entries of ${shape}`).toBe(7);
          await update({ shape, count: 0 });
          expect(findParts(skeleton, "entry").length, `entries of ${shape} for 0`).toBe(1);
          await update({ shape });
          const usual = findParts(skeleton, "entry").length;
          expect(usual, `usual entries of ${shape}`).toBeGreaterThan(0);
          expect(usual, `usual entries of ${shape}`).toBeLessThan(10);
        }
      },
    },
    wait: {
      requires: "is not seen at first and then is, and keeps its place from the start",
      async run(target) {
        await mount(target, "Skeleton", { shape: "rows" });
        const [bar] = findParts(skeleton, "bar");
        expect(visibility(bar as Element), "seen at once").toBe(0);
        const { height } = getPart(skeleton, "root").getBoundingClientRect();
        expect(height, "the height at the start").toBeGreaterThan(100);
        await eventually(() => visibility(bar as Element), "seen after a second").toBeGreaterThan(
          0.4,
        );
        const after = getPart(skeleton, "root").getBoundingClientRect().height;
        expect(after, "the height after it appeared").toBe(height);
      },
    },
  },
});
