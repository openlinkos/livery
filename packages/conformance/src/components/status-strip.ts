import { statusStrip } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, focusByKeyboard, getPart, mount, settled } from "../mount.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const hour = (index: number) =>
  new Date(Date.parse("2026-03-01T00:00:00Z") + index * 3_600_000).toISOString();

const items = (["neutral", "info", "success", "warning", "danger"] as const).map(
  (status, index) => ({
    id: status,
    start: hour(index),
    status,
    ...(status === "danger" && { label: "down for 11 minutes" }),
  }),
);

const base = { label: "Uptime of api-gateway", items };

/** Ninety days, all good but one near the end. */
const many = Array.from({ length: 90 }, (_, index) => ({
  id: String(index),
  start: hour(index * 24),
  status: index === 80 ? "danger" : "success",
}));

const plot = () => getPart(statusStrip, "plot");
const ticks = () => findParts(statusStrip, "tick");
const tips = () => findParts(statusStrip, "tooltip");
const said = () => (plot().getAttribute("aria-valuetext") ?? "").replaceAll(/\s/g, " ");
const text = (element: Element | undefined) => (element?.textContent ?? "").replaceAll(/\s/g, " ");

const read = async () => {
  await focusByKeyboard(plot());
  await poll(() => tips().length, { message: "tooltips with the focus" }).toBe(1);
};

export const statusStripSuite = defineSuite(statusStrip, {
  base,
  reach: {
    tooltip: { act: read },
    gap: { props: { slots: 12 } },
    empty: { props: { items: [] } },
  },
  checks: {
    scale: {
      requires: "says when it begins and ends, but not in every row of a table",
      async run(target) {
        await mount(target, "StatusStrip", base);
        expect(findParts(statusStrip, "moment"), "moments").toHaveLength(2);
        await mount(target, "StatusStrip", base, {
          around: (strip, { Table }) => {
            const columns = [
              { id: "name", label: "Name", cell: () => "api" },
              { id: "uptime", label: "Last 5 hours", cell: () => strip },
            ];
            const props = { label: "Services", rows: ["api"], rowId: () => "api", columns };
            return createElement(Table, props);
          },
        });
        expect(findParts(statusStrip, "tick"), "ticks in a table").toHaveLength(items.length);
        expect(findParts(statusStrip, "moment"), "moments in a table").toHaveLength(0);
      },
    },
    semantics: {
      requires: "is a group with a name, and a text that counts the intervals by status",
      async run(target) {
        await mount(target, "StatusStrip", { label: "Uptime", items: many, slots: 100 });
        const root = getPart(statusStrip, "root");
        expect(root).toHaveRole("group");
        expect(root).toHaveAccessibleName("Uptime");
        expect(plot()).toHaveRole("slider");
        expect(plot()).toHaveAccessibleName("Uptime");
        const description = document.getElementById(plot().getAttribute("aria-describedby") ?? "");
        const counts = (text(description ?? undefined).match(/\d+/g) ?? []).map(Number);
        expect(counts, "counts by status").toEqual([1, 89, 10]);
      },
    },
    words: {
      requires: "says every status in words, with what the project says about it",
      async run(target) {
        await mount(target, "StatusStrip", base);
        await read();
        const seen = new Set<string>();
        await userEvent.keyboard("{Home}");
        for (const { status, label } of items as readonly { status: string; label?: string }[]) {
          const words = text(findParts(statusStrip, "value")[0]);
          expect(words, `words for ${status}`).toMatch(/\w/);
          expect(said(), `spoken for ${status}`).toContain(words);
          seen.add(words);
          if (label) {
            expect(text(tips()[0]), "what is said about it").toContain(label);
            expect(said(), "what is spoken about it").toContain(label);
          }
          await userEvent.keyboard("{ArrowRight}");
        }
        expect(seen.size, "different words").toBe(items.length);
      },
    },
    shapes: {
      requires: "shows the statuses in different shapes, not only in different colours",
      async run(target) {
        await mount(target, "StatusStrip", base);
        await settled();
        const shapes = ticks().map((tick) => {
          const { width, height, top } = tick.getBoundingClientRect();
          const { borderRadius, clipPath, maskImage, backgroundImage } = getComputedStyle(tick);
          const box = [width, height, top].map(Math.round);
          return [...box, borderRadius, clipPath, maskImage, backgroundImage].join(" ");
        });
        expect(new Set(shapes).size, "different shapes").toBe(items.length);
      },
    },
    keyboard: {
      requires: "is one stop for Tab, and reads its intervals with the arrows, Home and End",
      async run(target) {
        await mount(target, "StatusStrip", base);
        await userEvent.tab();
        expect(document.activeElement, "focus").toBe(plot());
        const last = said();
        await userEvent.keyboard("{Home}");
        const first = said();
        expect(first, "after Home").not.toBe(last);
        await userEvent.keyboard("{ArrowLeft}");
        expect(said(), "before the first").toBe(first);
        for (let step = 1; step < items.length; step++) await userEvent.keyboard("{ArrowRight}");
        expect(said(), "after the arrows").toBe(last);
        await userEvent.keyboard("{ArrowLeft}");
        expect(said(), "one back").not.toBe(last);
        await userEvent.keyboard("{End}");
        expect(said(), "after End").toBe(last);
        await userEvent.tab();
        expect(document.activeElement, "focus after another Tab").not.toBe(plot());
      },
    },
    tooltip: {
      requires: "shows what it says at the pointer and with the focus, and hides it with Escape",
      async run(target) {
        await mount(target, "StatusStrip", base);
        await settled();
        await userEvent.hover(ticks()[1] as Element);
        await poll(() => tips().length, { message: "tooltips under the pointer" }).toBe(1);
        expect(getPart(statusStrip, "tooltip").getAttribute("aria-hidden"), "said once").toBe(
          "true",
        );
        await userEvent.keyboard("{Escape}");
        await poll(() => tips().length, { message: "tooltips after Escape" }).toBe(0);
        await read();
        plot().blur();
        await poll(() => tips().length, { message: "tooltips without the focus" }).toBe(0);
      },
    },
    slots: {
      requires: "keeps empty places before the first interval, so that strips line up",
      async run(target) {
        await mount(target, "StatusStrip", { ...base, slots: 20 });
        await settled();
        expect(findParts(statusStrip, "gap"), "empty places").toHaveLength(20 - items.length);
        const box = plot().getBoundingClientRect();
        const first = ticks()[0]?.getBoundingClientRect() ?? new DOMRect();
        const share = (first.left - box.left) / box.width;
        expect(share, "where the first interval begins").toBeCloseTo(15 / 20, 1);
        // What has not been measured cannot be read either.
        expect(plot().getAttribute("aria-valuemax"), "aria-valuemax").toBe(
          String(items.length - 1),
        );
      },
    },
    crowded: {
      requires:
        "puts neighbours together when there is no room for all, and shows the worst of them",
      async run(target) {
        await mount(target, "StatusStrip", { label: "Uptime", items: many }, { narrow: true });
        await settled();
        expect(ticks().length, "ticks").toBeLessThan(many.length);
        for (const tick of ticks()) {
          expect(tick.getBoundingClientRect().width, "width of a tick").toBeGreaterThanOrEqual(2);
        }
        const last = ticks().at(-1)?.getBoundingClientRect().right ?? 0;
        expect(last, "where the last one ends").toBeLessThanOrEqual(
          plot().getBoundingClientRect().right + 1,
        );
        const bad = ticks().filter((tick) => tick.dataset.status === "danger");
        expect(bad, "bad ones").toHaveLength(1);
        await userEvent.hover(bad[0] as Element);
        await poll(() => findParts(statusStrip, "reading").length).toBeGreaterThan(1);
        expect(text(findParts(statusStrip, "reading")[0]), "how many were bad").toContain("1");
      },
    },
    nothing: {
      requires: "says that there is nothing to show, but not before it is loaded",
      async run(target) {
        await mount(target, "StatusStrip", { ...base, items: [] });
        expect(findParts(statusStrip, "plot"), "plots").toHaveLength(0);
        expect(getPart(statusStrip, "empty").textContent).toMatch(/\w+ \w+/);
        const empty = "The first check runs soon.";
        await mount(target, "StatusStrip", { ...base, items: [], empty });
        expect(getPart(statusStrip, "empty").textContent).toBe(empty);
        await mount(target, "StatusStrip", { ...base, items: [], busy: true });
        expect(findParts(statusStrip, "empty"), "“nothing” while loading").toHaveLength(0);
      },
    },
    loading: {
      requires: "keeps the old intervals and the focus while new ones are loaded, and says so",
      async run(target) {
        const { update } = await mount(target, "StatusStrip", base);
        await focusByKeyboard(plot());
        await update({ ...base, busy: true });
        expect(getPart(statusStrip, "root").getAttribute("aria-busy"), "aria-busy").toBe("true");
        expect(ticks(), "old intervals").toHaveLength(items.length);
        expect(document.activeElement, "focus").toBe(plot());
      },
    },
  },
});
