import { numberInput } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount } from "../mount.ts";
import { controlChecks, fieldStates, lengthCheck } from "../shared/controls.ts";
import { emptiedCheck } from "../shared/emptied.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Port" };
const control = () => getPart(numberInput, "control") as HTMLInputElement;
const steppers = () => [
  ...getPart(numberInput, "steppers").querySelectorAll<HTMLButtonElement>("button"),
];

export const numberInputSuite = defineSuite(numberInput, {
  base,
  samples: { unit: "GB", placeholder: "8080" },
  reach: fieldStates,
  checks: {
    length: lengthCheck(numberInput, base),
    ...controlChecks(numberInput, {
      base,
      filled: { defaultValue: 2.5 },
      sends: ["2.5"],
      named: control,
    }),
    typing: {
      requires: "is reached with Tab, takes digits and gives numbers",
      async run(target) {
        const given = recorder<number>();
        await mount(target, "NumberInput", { ...base, onValueChange: given.call });
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(control());
        await userEvent.keyboard("4x2");
        expect(control().value, "what it shows").toBe("42");
        await userEvent.keyboard("{Backspace}");
        expect(given.values, "what it gives").toEqual([4, 42, 4]);
      },
    },
    emptied: emptiedCheck("NumberInput", {
      props: base,
      value: 42,
      shown: () => control().value,
      empty: () => userEvent.fill(control(), ""),
    }),
    controlled: {
      requires: "shows the number the project gives, whatever is typed",
      async run(target) {
        const props = { ...base, value: 7 };
        const { update } = await mount(target, "NumberInput", props);
        control().focus();
        await userEvent.keyboard("{ArrowUp}");
        expect(control().value, "after an arrow key").toBe("7");
        await update({ ...props, value: 12 });
        expect(control().value, "after a new value").toBe("12");
        await update({ ...props, value: null });
        expect(control().value, "after null").toBe("");
      },
    },
    exact: {
      requires: "shows a number without rounding it and without marks between the thousands",
      async run(target) {
        const { update } = await mount(target, "NumberInput", { ...base, value: 65_535 });
        expect(control().value).toBe("65535");
        await update({ ...base, value: 0.000125 });
        expect(control().value).toBe("0.000125");
      },
    },
    keys: {
      requires: "changes by a step with the arrow keys, by ten with Shift, and stops at the ends",
      async run(target) {
        const given = recorder<number | null>();
        await mount(target, "NumberInput", {
          ...base,
          defaultValue: 0.1,
          min: 0,
          max: 3,
          step: 0.1,
          onValueChange: given.call,
        });
        control().focus();
        await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowDown}");
        expect(given.values, "after arrow keys").toEqual([0.2, 0.3, 0.2]);
        await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
        expect(given.values.at(-1), "with Shift").toBe(1.2);
        await userEvent.keyboard("{End}{ArrowUp}{Home}{ArrowDown}");
        expect(given.values.slice(4), "after End and Home").toEqual([3, 0]);
      },
    },
    buttons: {
      requires:
        "has two buttons with names that change it by a step, are skipped by Tab, and stop at the ends",
      async run(target) {
        const given = recorder<number | null>();
        await mount(target, "NumberInput", {
          ...base,
          defaultValue: 2,
          max: 3,
          onValueChange: given.call,
        });
        const [less, more] = steppers() as [HTMLButtonElement, HTMLButtonElement];
        for (const button of [less, more]) expect(button).toHaveAccessibleName();
        await userEvent.click(more);
        expect(given.values, "after a press").toEqual([3]);
        expect(document.activeElement, "focus after a press").toBe(control());
        expect(more, "at the end").toBeDisabled();
        await userEvent.click(less);
        expect(given.values).toEqual([3, 2]);
        control().focus();
        await userEvent.tab();
        expect(steppers(), "focus after Tab").not.toContain(document.activeElement);
      },
    },
    range: {
      requires: "keeps a number that is too large, so that the project can say what is wrong",
      async run(target) {
        const given = recorder<number | null>();
        await mount(target, "NumberInput", { ...base, max: 10, onValueChange: given.call });
        control().focus();
        await userEvent.keyboard("99");
        control().blur();
        expect(control().value).toBe("99");
        expect(given.values.at(-1), "what it gives").toBe(99);
      },
    },
    unit: {
      requires: "has its unit read out with it",
      async run(target) {
        await mount(target, "NumberInput", { ...base, unit: "GB" });
        expect(control()).toHaveAccessibleDescription("GB");
      },
    },
    unavailable: {
      requires: "cannot be focused when disabled; can be focused and not changed when read-only",
      async run(target) {
        const props = { ...base, defaultValue: 5 };
        await mount(target, "NumberInput", { ...props, disabled: true });
        expect(control()).toBeDisabled();
        for (const button of steppers()) expect(button, "its buttons").toBeDisabled();
        await mount(target, "NumberInput", { ...props, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(control());
        await userEvent.keyboard("{ArrowUp}");
        expect(control().value, "after an arrow key when read-only").toBe("5");
      },
    },
  },
});
