import { type FieldProps, field, timeRangeInput } from "@openlinkos/livery-spec";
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
import { dayOf } from "../shared/calendar.ts";
import { lengthCheck } from "../shared/controls.ts";
import { defineSuite, recorder } from "../suite.ts";
import type { ConformanceTarget } from "../target.ts";
import { poll } from "../wait.ts";

const base = { label: "Time" };

const inField =
  (props: Partial<FieldProps>): Around =>
  (children, { Field }) =>
    createElement(Field, { label: "Time", children, ...props });

const root = () => getPart(timeRangeInput, "root");
const control = () => getPart(timeRangeInput, "control");
const plain = (element: Element) =>
  (element.textContent ?? "").replaceAll(/[\s\u2066-\u2069]+/g, " ").trim();
const isOpen = () => findParts(timeRangeInput, "popup").length > 0;
const whenOpen = async (wanted: boolean, after: string) => {
  await poll(isOpen, { message: `open after ${after}` }).toBe(wanted);
  await settled();
};
const open = async () => {
  await userEvent.click(control());
  await whenOpen(true, "a press");
};
const pieces = (bound: 0 | 1) => {
  const frame = findParts(timeRangeInput, "frame")[bound];
  return findParts(timeRangeInput, "segment").filter((piece) => frame?.contains(piece));
};
/** The pieces of an end with the signs between them, without the time zone. */
const shown = (bound: 0 | 1) => {
  const frame = findParts(timeRangeInput, "frame")[bound] as HTMLElement;
  const zone = findParts(timeRangeInput, "zone").find((element) => frame.contains(element));
  return plain(frame).slice(0, zone ? -plain(zone).length : undefined);
};
const type = async (bound: 0 | 1, keys: string) => {
  await focusByKeyboard(pieces(bound)[0] as HTMLElement);
  await userEvent.keyboard(keys);
};
const action = (name: RegExp) => {
  const all = [...getPart(timeRangeInput, "actions").querySelectorAll("button")];
  const found = all.find(({ textContent }) => name.test(textContent ?? ""));
  if (!found) throw new Error(`there is no button ${name}`);
  return found;
};

/** A moment on the clock of whoever runs this, in March 2026, as the value writes it. */
const march = (date: number, hour = 0, minute = 0) =>
  new Date(2026, 2, date, hour, minute).toISOString().replace(".000Z", "Z");
const week = `${march(3)}/${march(6)}`;

/** Renders it with a value that it keeps itself, and records what it gives. */
async function record(target: ConformanceTarget, props: AnyProps, around?: Around) {
  const values = recorder<string | null>();
  const all = { ...base, ...props, onValueChange: values.call };
  await mount(target, "TimeRangeInput", all, { around });
  return values;
}

export const timeRangeInputSuite = defineSuite(timeRangeInput, {
  base,
  samples: {
    value: "PT24H",
    choices: ["PT1H", "PT24H", "P7D"],
    min: "2026-01-01",
    max: "2026-12-31",
  },
  reach: {
    popup: { props: { value: week, min: march(2) }, act: open },
    choices: { props: { value: "PT24H" }, act: open },
    error: {
      act: async () => {
        await open();
        await userEvent.click(action(/apply/i));
      },
    },
    required: { around: inField({ required: true }) },
    invalid: { around: inField({ error: "Choose a shorter time." }) },
    open: { act: open },
    empty: { act: open },
  },
  checks: {
    length: lengthCheck(timeRangeInput, base),
    semantics: {
      requires: "is a combobox with a name that says its value, and names everything that it opens",
      async run(target) {
        await mount(target, "TimeRangeInput", { ...base, value: "PT24H" });
        expect(control()).toHaveRole("combobox");
        expect(control()).toHaveAccessibleName("Time");
        expect(control()).toHaveTextContent("Last 24 hours");
        expect(control().getAttribute("aria-expanded"), "expanded at first").toBe("false");
        await open();
        expect(control().getAttribute("aria-expanded"), "expanded when open").toBe("true");
        expect(control().getAttribute("aria-haspopup"), "what it opens").toBe("dialog");
        expect(getPart(timeRangeInput, "popup")).toHaveRole("dialog");
        expect(getPart(timeRangeInput, "popup")).toHaveAccessibleName();
        expect(getPart(timeRangeInput, "choices")).toHaveRole("group");
        expect(getPart(timeRangeInput, "choices")).toHaveAccessibleName();
        for (const [index, name] of ["From", "To"].entries()) {
          const frame = findParts(timeRangeInput, "frame")[index];
          expect(frame).toHaveRole("group");
          expect(frame).toHaveAccessibleName(name);
          const zone = findParts(timeRangeInput, "zone")[index]?.textContent || "a time zone";
          expect(frame, "the zone").toHaveAccessibleDescription(expect.stringContaining(zone));
        }
      },
    },
    field: {
      requires:
        "takes name, help, error and requirement from the field, and the focus from its label",
      async run(target) {
        const around = inField({ help: "In your time.", error: "Too long.", required: true });
        await mount(target, "TimeRangeInput", {}, { around });
        expect(control(), "name").toHaveAccessibleName("Time");
        for (const text of ["In your time.", "Too long."]) {
          expect(control()).toHaveAccessibleDescription(expect.stringContaining(text));
        }
        expect(control().getAttribute("aria-invalid"), "aria-invalid").toBe("true");
        expect(control().getAttribute("aria-required"), "aria-required").toBe("true");
        await userEvent.click(getPart(field, "label"));
        expect(document.activeElement, "focus after a press on the label").toBe(control());
      },
    },
    words: {
      requires:
        "says the value in words: a length, days, moments, and nothing for what it cannot read",
      async run(target) {
        const cases = [
          ["PT1H", /^Last 1 hour$/],
          ["P1DT12H", /^Last 1 day,? 12 hours$/],
          [week, /^Mar 3 – 5, 2026$/],
          [`${march(3)}/${march(4)}`, /^\w+, Mar 3, 2026$/],
          [`${march(3, 9)}/${march(3, 17, 30)}`, /^Mar 3, 2026, 9:00 AM – 5:30 PM$/],
        ] as const;
        const { update } = await mount(target, "TimeRangeInput", { ...base, value: null });
        for (const [value, words] of cases) {
          await update({ ...base, value });
          expect(plain(getPart(timeRangeInput, "value")), value).toMatch(words);
        }
        for (const value of [null, "", "yesterday", "PT0S", `${march(4)}/${march(3)}`]) {
          await update({ ...base, value, placeholder: "Any time" });
          expect(plain(control()), `for ${value}`).toBe("Any time");
        }
      },
    },
    ready: {
      requires:
        "opens on the choice that is the value, goes through the choices with the arrows, and takes one",
      async run(target) {
        const values = await record(target, { defaultValue: "PT24H" });
        const choices = () => findParts(timeRangeInput, "option");
        await focusByKeyboard(control());
        await userEvent.keyboard("{ArrowDown}");
        await whenOpen(true, "Down");
        expect(choices().map(plain), "the usual choices").toEqual([
          "Last 1 hour",
          "Last 24 hours",
          "Last 7 days",
          "Last 30 days",
        ]);
        expect(document.activeElement, "focus at first").toBe(choices()[1]);
        const pressed = choices().map((choice) => choice.getAttribute("aria-pressed"));
        expect(pressed, "aria-pressed").toEqual(["false", "true", "false", "false"]);
        await userEvent.keyboard("{ArrowDown}");
        expect(document.activeElement, "focus after Down").toBe(choices()[2]);
        await userEvent.keyboard("{Enter}");
        await whenOpen(false, "a choice");
        expect(values.values, "what it gives").toEqual(["P7D"]);
        expect(plain(control()), "what is shown").toBe("Last 7 days");
        await poll(() => document.activeElement, { message: "focus" }).toBe(control());
        await open();
        await userEvent.click(choices()[2] as HTMLElement);
        await whenOpen(false, "the same choice");
        expect(values.count, "calls after the same choice").toBe(1);
      },
    },
    typed: {
      requires:
        "takes two moments from the keyboard, and gives them when they are applied, not before",
      async run(target) {
        const values = await record(target, { choices: [] });
        await userEvent.click(control());
        await whenOpen(true, "a press");
        expect(document.activeElement, "focus without choices").toBe(pieces(0)[0]);
        await type(0, "3032026900a");
        await type(1, "3032026530p");
        expect([shown(0), shown(1)], "the two ends").toEqual([
          "3/3/2026, 9:00 AM",
          "3/3/2026, 5:30 PM",
        ]);
        expect(values.values, "values before it is applied").toEqual([]);
        await userEvent.keyboard("{Enter}");
        await whenOpen(false, "Enter");
        expect(values.values, "what it gives").toEqual([`${march(3, 9)}/${march(3, 17, 30)}`]);
      },
    },
    days: {
      requires: "takes whole days from the calendar, up to the end of the last",
      async run(target) {
        const values = await record(target, { defaultValue: `${march(10)}/${march(11)}` });
        await open();
        expect(shown(1), "the end of a day").toBe("3/10/2026, 11:59 PM");
        const has = (day: number, state: string) =>
          dayOf(timeRangeInput, day).hasAttribute(`data-${state}`);
        expect(has(10, "start") && has(10, "end"), "both ends on one day").toBe(true);
        await userEvent.click(dayOf(timeRangeInput, 3));
        await userEvent.click(dayOf(timeRangeInput, 5));
        await poll(() => shown(0), { message: "the start" }).toBe("3/3/2026, 12:00 AM");
        expect(shown(1), "the end").toBe("3/5/2026, 11:59 PM");
        const within = [2, 3, 4, 5, 6].filter((day) => has(day, "within"));
        expect(within, "the days that belong to it").toEqual([3, 4, 5]);
        expect(values.count, "calls before it is applied").toBe(0);
        await userEvent.click(action(/apply/i));
        await whenOpen(false, "Apply");
        expect(values.values, "what it gives").toEqual([week]);
        expect(plain(control()), "what is shown").toBe("Mar 3 – 5, 2026");
      },
    },
    wrong: {
      requires: "says what is wrong with the two ends, leads there, and gives nothing",
      async run(target) {
        const limits = { min: "2026-03-03", max: "2026-03-20" };
        const values = await record(target, limits);
        await open();
        const refuses = async (keys: readonly [string, string], words: RegExp, end: 0 | 1) => {
          if (keys[0]) await type(0, keys[0]);
          if (keys[1]) await type(1, keys[1]);
          await userEvent.click(action(/apply/i));
          const error = getPart(timeRangeInput, "error");
          expect(error, "how it is said").toHaveRole("alert");
          expect(plain(error), "what is said").toMatch(words);
          const piece = document.activeElement as HTMLElement;
          expect(pieces(end), "focus on the end that is wrong").toContain(piece);
          expect(piece.getAttribute("aria-invalid"), "aria-invalid").toBe("true");
          return piece;
        };
        await refuses(["", ""], /both/, 0);
        const missing = await refuses(["3102026900a", "3"], /both/, 1);
        expect(missing, "focus on what is missing").toBe(pieces(1)[1]);
        await refuses(["", "3102026800a"], /after/, 1);
        await refuses(["3022026900a", ""], /before Mar 3, 2026/, 0);
        await refuses(["3102026900a", "3212026800a"], /after Mar 20, 2026/, 1);
        expect(values.count, "calls").toBe(0);
        await userEvent.keyboard("{ArrowDown}");
        await poll(() => findParts(timeRangeInput, "error").length, {
          message: "errors after a change",
        }).toBe(0);
        await type(1, "3202026");
        await type(1, "3202026115900p");
        expect(dayOf(timeRangeInput, 21).getAttribute("aria-disabled"), "the 21st").toBe("true");
        await userEvent.keyboard("{Enter}");
        await whenOpen(false, "the last day");
        expect(values.values, "up to the limit").toEqual([`${march(10, 9)}/${march(21)}`]);
      },
    },
    leaving: {
      requires:
        "closes with Escape and changes nothing, and has a way to no value when it is `clearable` and not required",
      async run(target) {
        const values = await record(target, { clearable: true, defaultValue: "PT24H" });
        await open();
        await type(0, "3");
        await userEvent.keyboard("{Escape}");
        await whenOpen(false, "Escape");
        expect(values.count, "calls after Escape").toBe(0);
        await poll(() => document.activeElement, { message: "focus" }).toBe(control());
        await open();
        await userEvent.click(action(/clear/i));
        await whenOpen(false, "Clear");
        expect(values.values, "after Clear").toEqual([null]);
        await mount(
          target,
          "TimeRangeInput",
          { clearable: true, value: "PT24H" },
          { around: inField({ required: true }) },
        );
        await open();
        expect(() => action(/clear/i), "Clear when required").toThrow();
        await mount(target, "TimeRangeInput", { ...base, value: "PT24H" });
        await open();
        expect(() => action(/clear/i), "Clear without `clearable`").toThrow();
      },
    },
    controlled: {
      requires: "shows the value the project gives, whatever is chosen",
      async run(target) {
        const props = { ...base, value: "PT24H" };
        const { update } = await mount(target, "TimeRangeInput", props);
        await open();
        await userEvent.click(findParts(timeRangeInput, "option")[0] as HTMLElement);
        await whenOpen(false, "a choice");
        expect(plain(control()), "after a choice").toBe("Last 24 hours");
        await update({ ...props, value: "P7D" });
        expect(plain(control()), "after a new value").toBe("Last 7 days");
      },
    },
    unavailable: {
      requires: "cannot be focused when disabled; can be focused and does not open when read-only",
      async run(target) {
        await mount(target, "TimeRangeInput", { ...base, value: "PT24H", readOnly: true });
        await focusByKeyboard(control());
        expect(control().getAttribute("aria-readonly"), "aria-readonly").toBe("true");
        await userEvent.keyboard("{Enter}{ArrowDown}");
        await userEvent.click(control());
        await settled();
        expect(isOpen(), "open when read-only").toBe(false);
        await mount(target, "TimeRangeInput", { ...base, value: "PT24H", disabled: true });
        expect(control(), "when disabled").toBeDisabled();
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
        const sent = () => [...new FormData(form())];
        for (const disabled of [true, false]) {
          const props = { ...base, name: "range", defaultValue: "PT24H", disabled };
          await mount(target, "TimeRangeInput", props, {
            around: (element) => createElement("form", {}, element),
          });
          expect(sent(), `disabled: ${disabled}`).toEqual(disabled ? [] : [["range", "PT24H"]]);
        }
        await open();
        await userEvent.click(findParts(timeRangeInput, "option")[0] as HTMLElement);
        await whenOpen(false, "a choice");
        expect(sent(), "after a choice").toEqual([["range", "PT1H"]]);
        form().reset();
        await poll(sent, { message: "after a reset" }).toEqual([["range", "PT24H"]]);
        await mount(
          target,
          "TimeRangeInput",
          { name: "range" },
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
