import { durationInput, select } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { controlChecks, fieldStates, lengthCheck } from "../shared/controls.ts";
import { emptiedCheck } from "../shared/emptied.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Interval" };
const control = () => getPart(durationInput, "control") as HTMLInputElement;
const unit = () =>
  (findParts(select, "value")[0] ?? getPart(durationInput, "unit")).textContent?.trim();

/** Opens the list of units and gives what stands in it, or picks one. */
const units = async () => {
  await userEvent.click(getPart(select, "root"));
  await settled();
  return findParts(select, "option");
};
const pick = async (name: string) => {
  const found = (await units()).find((option) => option.textContent?.includes(name));
  if (!found) throw new Error(`there is no unit "${name}"`);
  await userEvent.click(found);
  await settled();
};

export const durationInputSuite = defineSuite(durationInput, {
  base,
  samples: { placeholder: "30" },
  reach: fieldStates,
  checks: {
    length: lengthCheck(durationInput, base),
    ...controlChecks(durationInput, {
      base,
      filled: { defaultValue: 300 },
      sends: ["300"],
      named: control,
    }),
    unit: {
      requires: "shows a length in the largest unit that needs no fraction",
      async run(target) {
        const { update } = await mount(target, "DurationInput", { ...base, value: 90 });
        const shown = () => `${control().value} ${unit()}`;
        for (const [seconds, expected] of [
          [90, "90 seconds"],
          [300, "5 minutes"],
          [3600, "1 hour"],
          [43_200, "12 hours"],
          [604_800, "7 days"],
          [0, "0 seconds"],
        ] as const) {
          await update({ ...base, value: seconds });
          expect(shown()).toBe(expected);
        }
        await update({ ...base, value: null });
        expect(control().value, "after null").toBe("");
      },
    },
    typing: {
      requires: "is reached with Tab, keeps the unit while a person types, and gives seconds",
      async run(target) {
        const given = recorder<number | null>();
        await mount(target, "DurationInput", {
          ...base,
          defaultValue: 120,
          onValueChange: given.call,
        });
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(control());
        await userEvent.keyboard("{End}{Backspace}60");
        expect(given.values, "what it gives").toEqual([360, 3600]);
        expect(unit(), "the unit after typing").toBe("minutes");
        control().blur();
        await settled();
        expect(control().value, "what it shows").toBe("60");
      },
    },
    emptied: emptiedCheck("DurationInput", {
      props: base,
      value: 120,
      shown: () => control().value,
      empty: () => userEvent.fill(control(), ""),
    }),
    picking: {
      requires: "keeps the amount when another unit is picked, and gives the new length",
      async run(target) {
        const given = recorder<number | null>();
        await mount(target, "DurationInput", {
          ...base,
          defaultValue: 300,
          onValueChange: given.call,
        });
        await pick("hours");
        expect(control().value, "the amount").toBe("5");
        expect(given.values, "what it gives").toEqual([18_000]);
      },
    },
    empty: {
      requires: "has the smallest unit when it is empty, and lets a person pick the unit first",
      async run(target) {
        const given = recorder<number | null>();
        await mount(target, "DurationInput", {
          ...base,
          precision: "minute",
          onValueChange: given.call,
        });
        expect(unit(), "the unit at the start").toBe("minutes");
        await pick("days");
        expect(given.values, "after picking a unit").toEqual([]);
        control().focus();
        await userEvent.keyboard("2");
        expect(given.values, "after typing").toEqual([172_800]);
      },
    },
    units: {
      requires: "offers units from `precision` on, and none that is longer than `max`",
      async run(target) {
        await mount(target, "DurationInput", { ...base, precision: "minute", max: 7200 });
        const found = (await units()).map((option) => {
          const off = option.getAttribute("aria-disabled") === "true";
          return `${option.textContent?.trim()} ${off ? "off" : "on"}`;
        });
        expect(found.join(", ")).toBe("minutes on, hours on, days off");
        await mount(target, "DurationInput", { ...base, precision: "day" });
        expect(findParts(select, "root"), "controls for a single unit").toHaveLength(0);
        expect(unit()).toBe("days");
      },
    },
    keys: {
      requires: "changes by one of the unit with the arrow keys, and stops at the ends",
      async run(target) {
        const given = recorder<number | null>();
        await mount(target, "DurationInput", {
          ...base,
          defaultValue: 120,
          max: 180,
          onValueChange: given.call,
        });
        control().focus();
        await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowDown}");
        expect(given.values).toEqual([180, 120]);
      },
    },
    controlled: {
      requires: "shows the length the project gives, whatever is typed or picked",
      async run(target) {
        const props = { ...base, value: 300 };
        const { update } = await mount(target, "DurationInput", props);
        control().focus();
        await userEvent.keyboard("{ArrowUp}");
        expect(control().value, "after an arrow key").toBe("5");
        await update({ ...props, value: 600 });
        expect(control().value, "after a new value").toBe("10");
      },
    },
    names: {
      requires: "has a name for the unit, and has the unit read out with the amount",
      async run(target) {
        await mount(target, "DurationInput", { ...base, defaultValue: 300 });
        expect(getPart(select, "root")).toHaveAccessibleName(/\S/);
        expect(control()).toHaveAccessibleDescription(expect.stringContaining("minutes"));
      },
    },
    unavailable: {
      requires: "cannot be used when disabled; can be focused and not changed when read-only",
      async run(target) {
        const props = { ...base, defaultValue: 300 };
        await mount(target, "DurationInput", { ...props, disabled: true });
        expect(control()).toBeDisabled();
        expect(getPart(select, "root"), "the unit").toBeDisabled();
        await mount(target, "DurationInput", { ...props, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(control());
        await userEvent.keyboard("{ArrowUp}");
        expect(control().value, "after an arrow key when read-only").toBe("5");
      },
    },
  },
});
