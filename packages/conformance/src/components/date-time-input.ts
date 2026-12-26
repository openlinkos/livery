import { dateTimeInput, type FieldProps, field, partSelector } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import {
  type AnyProps,
  type Around,
  findParts,
  focusByKeyboard,
  getPart,
  mount,
  settled,
} from "../mount.ts";
import { checkCalendarKeys, dayOf } from "../shared/calendar.ts";
import { lengthCheck } from "../shared/controls.ts";
import { emptiedCheck } from "../shared/emptied.ts";
import { defineSuite, recorder } from "../suite.ts";
import type { ConformanceTarget } from "../target.ts";
import { poll } from "../wait.ts";

const base = { label: "Starts" };
const day = { ...base, type: "day" };

const inField =
  (props: Partial<FieldProps>): Around =>
  (children, { Field }) =>
    createElement(Field, { label: "Starts", children, ...props });

const root = () => getPart(dateTimeInput, "root");
const segments = () => findParts(dateTimeInput, "segment");
const control = () => getPart(dateTimeInput, "control");
/** The pieces with the signs between them, without the time zone. */
const shown = () => {
  const copy = control().cloneNode(true) as HTMLElement;
  copy.querySelector(partSelector(dateTimeInput, "zone"))?.remove();
  return (copy.textContent ?? "").replaceAll(/[\s\u2066-\u2069]+/g, " ").trim();
};
const button = () => {
  const found = root().querySelector("button");
  if (!found) throw new Error("there is no button for the calendar");
  return found;
};
const isOpen = () => findParts(dateTimeInput, "popup").length > 0;
const open = async () => {
  await userEvent.click(button());
  await poll(isOpen, { message: "the calendar is open" }).toBe(true);
  await settled();
};
const action = (name: RegExp) => {
  const all = [...getPart(dateTimeInput, "actions").querySelectorAll("button")];
  const found = all.find(({ textContent }) => name.test(textContent ?? ""));
  if (!found) throw new Error(`there is no button ${name}`);
  return found;
};

/** The same moment on the clock of whoever runs this, as somebody types it. */
const local = (year: number, month: number, date: number, hour: number, minute = 0) =>
  new Date(year, month - 1, date, hour, minute).toISOString().replace(".000Z", "Z");

/** Renders it with a value that it keeps itself, and records what it gives. */
async function record(target: ConformanceTarget, props: AnyProps, around?: Around) {
  const values = recorder<string | null>();
  await mount(target, "DateTimeInput", { ...props, onValueChange: values.call }, { around });
  return values;
}

export const dateTimeInputSuite = defineSuite(dateTimeInput, {
  base,
  samples: { min: "2026-03-01", max: "2026-03-31T12:00:00Z" },
  reach: {
    // From the fifth on, so that days that cannot be picked stand among the others.
    popup: { props: { value: local(2026, 3, 10, 9), min: local(2026, 3, 5, 0) }, act: open },
    required: { around: inField({ required: true }) },
    invalid: { around: inField({ error: "Choose another day." }) },
    open: { act: open },
    empty: { props: { value: null } },
  },
  checks: {
    length: lengthCheck(dateTimeInput, base),
    semantics: {
      requires: "is a group with a name, and every piece says what it is and what it holds",
      async run(target) {
        await mount(target, "DateTimeInput", { ...day, value: "2026-03-01" });
        expect(control()).toHaveRole("group");
        expect(control()).toHaveAccessibleName("Starts");
        const names = segments().map((segment) => {
          expect(segment).toHaveRole("spinbutton");
          return segment.getAttribute("aria-label")?.toLowerCase().replace(/,.*/, "").trim();
        });
        expect(names, "names of the pieces").toEqual(["month", "day", "year"]);
        expect(shown(), "a day").toBe("3/1/2026");
        await mount(target, "DateTimeInput", { ...base, value: local(2026, 3, 1, 9) });
        expect(shown(), "a moment").toBe("3/1/2026, 9:00 AM");
        expect(control(), "the time zone is said as well").toHaveAccessibleDescription(
          expect.stringContaining(getPart(dateTimeInput, "zone").textContent || "a time zone"),
        );
      },
    },
    field: {
      requires:
        "takes name, help, error and requirement from the field, and the focus from its label",
      async run(target) {
        const around = inField({ help: "In your time.", error: "Too early.", required: true });
        await mount(target, "DateTimeInput", { type: "day" }, { around });
        expect(control(), "name").toHaveAccessibleName("Starts");
        for (const text of ["In your time.", "Too early."]) {
          expect(segments()[0], "description").toHaveAccessibleDescription(
            expect.stringContaining(text),
          );
        }
        for (const segment of segments()) {
          expect(segment.getAttribute("aria-invalid"), "aria-invalid").toBe("true");
          expect(segment.getAttribute("aria-required"), "aria-required").toBe("true");
        }
        await userEvent.click(getPart(field, "label"));
        expect(document.activeElement, "focus after a press on the label").toBe(segments()[0]);
      },
    },
    typing: {
      requires: "is filled in from the keyboard, piece after piece, and gives the day",
      async run(target) {
        const values = await record(target, { ...day, clearable: true });
        await focusByKeyboard(segments()[0] as HTMLElement);
        await userEvent.keyboard("3142026");
        expect(shown(), "what is shown").toBe("3/14/2026");
        expect(values.values.at(-1), "what it gives").toBe("2026-03-14");
        await userEvent.keyboard("{ArrowUp}");
        expect(values.values.at(-1), "after Up in the year").toBe("2027-03-14");
        await userEvent.keyboard("{ArrowLeft}{ArrowDown}");
        expect(values.values.at(-1), "after Down in the day").toBe("2027-03-13");
        await userEvent.keyboard("{Backspace}{Backspace}");
        expect(values.values.at(-1), "after a piece was deleted").toBeNull();
        expect(shown(), "the pieces that are left").toMatch(/^3\/\D+\/2027$/);
        await userEvent.keyboard("1");
        expect(values.values.at(-1), "after it is whole again").toBe("2027-03-01");
        await userEvent.keyboard("{Backspace}1");
        expect(values.values.slice(-2), "after the same piece again").toEqual([null, "2027-03-01"]);
      },
    },
    emptied: emptiedCheck("DateTimeInput", {
      props: day,
      value: "2026-03-04",
      shown,
      async empty() {
        await focusByKeyboard(segments()[1] as HTMLElement);
        await userEvent.keyboard("{Backspace}");
      },
    }),
    moment: {
      requires: "gives a moment in UTC for what the clock of the reader shows",
      async run(target) {
        const values = await record(target, base);
        await focusByKeyboard(segments()[0] as HTMLElement);
        await userEvent.keyboard("3142026");
        expect(values.values, "values before the time is there").toEqual([]);
        await userEvent.keyboard("930p");
        expect(shown(), "what is shown").toBe("3/14/2026, 9:30 PM");
        expect(values.values.at(-1), "what it gives").toBe(local(2026, 3, 14, 21, 30));
        // Through the changes of the clocks in most time zones. The time stays what it is.
        await focusByKeyboard(segments()[0] as HTMLElement);
        await userEvent.keyboard("{ArrowDown}{ArrowDown}");
        expect(values.values.at(-1), "two months earlier").toBe(local(2026, 1, 14, 21, 30));
        await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}");
        expect(values.values.at(-1), "six months later").toBe(local(2026, 7, 14, 21, 30));
        // The same moment, written with another offset.
        await mount(target, "DateTimeInput", { ...base, value: "2026-07-01T02:00:00+02:00" });
        const wanted = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" })
          .format(new Date("2026-07-01T00:00:00Z"))
          .replaceAll(/\s/g, " ");
        expect(shown(), "a moment with an offset").toContain(wanted);
      },
    },
    calendar: {
      requires:
        "opens a calendar on its day, goes through it with the keys, and takes the chosen day",
      async run(target) {
        const values = await record(target, { ...day, defaultValue: "2026-03-10" });
        await focusByKeyboard(segments()[0] as HTMLElement);
        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        await poll(isOpen, { message: "open after Alt and Down" }).toBe(true);
        await settled();
        await checkCalendarKeys(dateTimeInput);
        await userEvent.keyboard("{Escape}");
        await poll(isOpen, { message: "open after Escape" }).toBe(false);
        expect(values.count, "calls after Escape").toBe(0);
        await poll(() => document.activeElement, { message: "the focus afterwards" }).toBe(
          segments()[0],
        );
        await open();
        expect(dayOf(dateTimeInput, 10).hasAttribute("data-selected"), "the day it had").toBe(true);
        await userEvent.keyboard("{ArrowRight}{Enter}");
        await poll(isOpen, { message: "open after a choice" }).toBe(false);
        expect(values.values, "what it gives").toEqual(["2026-03-11"]);
        expect(root().contains(document.activeElement), "the focus after a choice").toBe(true);
      },
    },
    time: {
      requires: "keeps the time when another day is chosen, and goes on with the time afterwards",
      async run(target) {
        const values = await record(target, { ...base, defaultValue: local(2026, 3, 10, 9, 30) });
        await open();
        await userEvent.click(dayOf(dateTimeInput, 20));
        await poll(isOpen, { message: "open after a choice" }).toBe(false);
        expect(values.values, "what it gives").toEqual([local(2026, 3, 20, 9, 30)]);
        await poll(() => document.activeElement?.getAttribute("aria-label"), {
          message: "focus",
        }).toMatch(/hour/);
      },
    },
    limits: {
      requires: "offers no day outside the limits, and marks a value outside them as wrong",
      async run(target) {
        const limits = { ...day, min: "2026-03-05", max: "2026-03-20" };
        const values = await record(target, { ...limits, defaultValue: "2026-03-10" });
        await open();
        for (const number of [4, 21]) {
          const outside = dayOf(dateTimeInput, number);
          expect(outside.getAttribute("aria-disabled"), `day ${number}`).toBe("true");
          await userEvent.click(outside, { force: true });
        }
        expect(values.count, "calls after days outside").toBe(0);
        const offered = getPart(dateTimeInput, "actions").textContent;
        expect(offered, "a button for a day outside").not.toMatch(/today/i);
        await userEvent.click(dayOf(dateTimeInput, 5));
        expect(values.values, "after the first day").toEqual(["2026-03-05"]);
        await mount(target, "DateTimeInput", { ...limits, value: "2026-03-21" });
        expect(root().hasAttribute("data-invalid"), "invalid after the last day").toBe(true);
        expect(segments()[0]?.getAttribute("aria-invalid"), "aria-invalid").toBe("true");
      },
    },
    actions: {
      requires:
        "takes now or today with one press, and has a way to no value when it is `clearable` and not required",
      async run(target) {
        const values = await record(target, {
          ...day,
          clearable: true,
          defaultValue: "2026-03-10",
        });
        await open();
        await userEvent.click(action(/today/i));
        const now = new Date();
        const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
          .map((piece) => String(piece).padStart(2, "0"))
          .join("-");
        expect(values.values, "today").toEqual([today]);
        await poll(isOpen).toBe(false);
        await open();
        await userEvent.click(action(/clear/i));
        expect(values.values.at(-1), "after Clear").toBeNull();
        expect(
          segments().every((segment) => segment.hasAttribute("data-empty")),
          "empty",
        ).toBe(true);
        await mount(
          target,
          "DateTimeInput",
          { ...day, clearable: true, value: "2026-03-10" },
          { around: inField({ required: true }) },
        );
        await open();
        expect(() => action(/clear/i), "Clear when required").toThrow();
        await mount(target, "DateTimeInput", { ...day, value: "2026-03-10" });
        await open();
        expect(() => action(/clear/i), "Clear without `clearable`").toThrow();
      },
    },
    controlled: {
      requires: "shows the value the project gives, whatever is typed",
      async run(target) {
        const props = { ...day, value: "2026-03-10" };
        const { update } = await mount(target, "DateTimeInput", props);
        await focusByKeyboard(segments()[0] as HTMLElement);
        await userEvent.keyboard("{ArrowUp}");
        expect(shown(), "after a key").toBe("3/10/2026");
        await userEvent.keyboard("{Backspace}");
        (document.activeElement as HTMLElement).blur();
        await poll(shown, { message: "after a piece was deleted" }).toBe("3/10/2026");
        await update({ ...props, value: "2026-04-01" });
        expect(shown(), "after a new value").toBe("4/1/2026");
        await update({ ...props, value: null });
        expect(shown(), "without a value").not.toMatch(/\d/);
      },
    },
    unavailable: {
      requires: "cannot be focused when disabled; can be focused and not changed when read-only",
      async run(target) {
        const props = { ...day, defaultValue: "2026-03-10" };
        const values = await record(target, { ...props, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(segments()[0]);
        await userEvent.keyboard("{ArrowUp}5{Alt>}{ArrowDown}{/Alt}");
        await settled();
        expect(shown(), "after keys when read-only").toBe("3/10/2026");
        expect(isOpen(), "a calendar when read-only").toBe(false);
        expect(values.count, "calls when read-only").toBe(0);
        await mount(target, "DateTimeInput", { ...props, disabled: true });
        expect(button(), "the button when disabled").toBeDisabled();
        await userEvent.tab();
        expect(root().contains(document.activeElement), "focus when disabled").toBe(false);
      },
    },
    form: {
      requires: "is sent and reset with a form, unless it is disabled, and is missed when required",
      async run(target) {
        const form = () => {
          const found = document.querySelector("form");
          if (!found) throw new Error("there is no form");
          return found;
        };
        for (const disabled of [false, true]) {
          const props = { ...day, name: "start", defaultValue: "2026-03-10", disabled };
          await mount(target, "DateTimeInput", props, {
            around: (element) => createElement("form", {}, element),
          });
          const wanted = disabled ? [] : [["start", "2026-03-10"]];
          expect([...new FormData(form())], `disabled: ${disabled}`).toEqual(wanted);
          if (disabled) continue;
          await focusByKeyboard(segments()[0] as HTMLElement);
          await userEvent.keyboard("{ArrowUp}");
          expect([...new FormData(form())], "after a key").toEqual([["start", "2026-04-10"]]);
          form().reset();
          await poll(() => [...new FormData(form())], { message: "after a reset" }).toEqual(wanted);
        }
        await mount(
          target,
          "DateTimeInput",
          { type: "day", name: "start" },
          {
            around: (element, components, functions) =>
              createElement(
                "form",
                {},
                inField({ required: true })(element, components, functions),
              ),
          },
        );
        expect(form().checkValidity(), "the form without a value").toBe(false);
      },
    },
  },
});
