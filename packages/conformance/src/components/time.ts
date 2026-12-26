import { time, tooltip } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, focusByKeyboard, getPart, mount, settled } from "../mount.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

const at = "2026-03-01T08:00:12Z";
const base = { at };

const away = (distance: number) => new Date(Date.now() + distance).toISOString();
const shown = () => (getPart(time, "root").textContent ?? "").replaceAll(/\s/g, " ");
const tips = () => findParts(tooltip, "root");

/** The parts of a moment on the clock of whoever runs this. */
const local = (moment: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en", options).format(new Date(moment)).replaceAll(/\s/g, " ");

export const timeSuite = defineSuite(time, {
  base,
  checks: {
    machine: {
      requires: "is an element `time` that computers can read as well",
      async run(target) {
        for (const format of Object.keys(time.props.format.values)) {
          await mount(target, "Time", { at, format });
          const root = getPart(time, "root");
          expect(root.tagName, format).toBe("TIME");
          expect(root.getAttribute("datetime"), format).toBe(at);
        }
      },
    },
    relative: {
      requires: "says how long ago a moment was or how far it is, and from a week on its day",
      async run(target) {
        for (const [distance, text] of [
          [-2 * second, "now"],
          [2 * second, "now"],
          [-34.5 * second, "30 seconds ago"],
          [-3 * minute - 5 * second, "3 minutes ago"],
          [3 * minute + 5 * second, "in 3 minutes"],
          [-23 * hour - 5 * minute, "23 hours ago"],
        ] as const) {
          await mount(target, "Time", { at: away(distance) });
          expect(shown(), `${distance / second} seconds away`).toBe(text);
        }
        const before = away(-20 * day);
        await mount(target, "Time", { at: before });
        expect(shown(), "20 days ago").toContain(local(before, { month: "short", day: "numeric" }));
      },
    },
    goes: {
      requires: "changes by itself while time goes on, and at once when it is another moment",
      async run(target) {
        const { update } = await mount(target, "Time", { at: away(-58.5 * second) });
        expect(shown(), "at first").toBe("50 seconds ago");
        await poll(shown, { message: "after two seconds", turns: 80 }).toBe("1 minute ago");
        await update({ at: away(-5 * minute - 1 * second) });
        expect(shown(), "for another moment").toBe("5 minutes ago");
      },
    },
    zone: {
      requires: "writes a moment in the time zone of the reader, and a day as the same everywhere",
      async run(target) {
        for (const [format, options] of [
          ["exact", { dateStyle: "medium", timeStyle: "short" }],
          ["day", { dateStyle: "medium" }],
          ["time", { timeStyle: "short" }],
        ] as const) {
          await mount(target, "Time", { at, format });
          expect(shown(), format).toBe(local(at, options));
        }
        for (const format of ["exact", "day", "time"]) {
          await mount(target, "Time", { at: "2026-03-01", format });
          expect(shown(), `a day as ${format}`).toBe("Mar 1, 2026");
        }
      },
    },
    exact: {
      requires:
        "has the exact moment with its time zone in a tooltip, for pointer, keyboard and screen reader",
      async run(target) {
        await mount(target, "Time", base);
        await settled();
        const root = getPart(time, "root");
        const wanted = local(at, { dateStyle: "full", timeStyle: "long" });
        await userEvent.hover(root);
        await poll(() => tips().length, { message: "tooltips under the pointer" }).toBe(1);
        const text = (tips()[0]?.textContent ?? "").replaceAll(/\s/g, " ");
        expect(text, "the exact moment").toBe(wanted);
        await userEvent.unhover(root);
        await poll(() => tips().length, { message: "tooltips without a pointer" }).toBe(0);
        await focusByKeyboard(root);
        await poll(() => tips().length, { message: "tooltips with the focus" }).toBe(1);
        await userEvent.keyboard("{Escape}");
        await poll(() => tips().length, { message: "tooltips after Escape" }).toBe(0);
        const described = document.getElementById(root.getAttribute("aria-describedby") ?? "");
        expect(
          (described?.textContent ?? "").replaceAll(/\s/g, " "),
          "what a screen reader says",
        ).toBe(wanted);
        // What is already exact is no stop on the way through the page.
        await mount(target, "Time", { at, format: "exact" });
        expect(getPart(time, "root").tabIndex, "tabindex of an exact one").toBe(-1);
      },
    },
    touch: {
      requires: "shows the exact moment to a finger as well, which cannot point without pressing",
      async run(target) {
        await mount(target, "Time", base);
        const tap = (element: Element) => {
          const { left, top } = element.getBoundingClientRect();
          const options = { bubbles: true, clientX: left + 2, clientY: top + 2 };
          const touch = { ...options, pointerType: "touch", pointerId: 7, isPrimary: true };
          element.dispatchEvent(new PointerEvent("pointerdown", touch));
          element.dispatchEvent(new PointerEvent("pointerup", touch));
          for (const type of ["mousedown", "mouseup", "click"]) {
            element.dispatchEvent(new MouseEvent(type, options));
          }
        };
        tap(getPart(time, "root"));
        await poll(() => tips().length, { message: "tooltips after a tap" }).toBe(1);
        await settled();
        tap(document.body);
        await poll(() => tips().length, { message: "after a tap elsewhere" }).toBe(0);
      },
    },
    unreadable: {
      requires: "shows what it was given when that is no moment, and goes on working",
      async run(target) {
        for (const text of ["", "soon", "2026-13-45", "2026-02-31"]) {
          await mount(target, "Time", { at: text });
          expect(shown(), `for “${text}”`).toBe(text);
        }
      },
    },
  },
});
