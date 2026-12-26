import { switchControl } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount } from "../mount.ts";
import { controlChecks, fieldStates } from "../shared/controls.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Nightly backup" };
const track = () => getPart(switchControl, "track");
const isOn = () => track().getAttribute("aria-checked");

export const switchControlSuite = defineSuite(switchControl, {
  base,
  reach: { ...fieldStates, checked: { props: { defaultValue: true } } },
  checks: {
    ...controlChecks(switchControl, {
      base,
      filled: { defaultValue: true },
      sends: ["on"],
      named: track,
    }),
    turning: {
      requires:
        "turns with a press on it or its words, with Space and with Enter, and gives true or false",
      async run(target) {
        const given = recorder<boolean>();
        const description = "At two o’clock, to the machine in the other room.";
        await mount(target, "Switch", { ...base, description, onValueChange: given.call });
        expect(track()).toHaveRole("switch");
        expect(track(), "its description").toHaveAccessibleDescription(description);
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(track());
        await userEvent.keyboard(" ");
        expect(given.values, "after Space").toEqual([true]);
        expect(isOn(), "aria-checked").toBe("true");
        await userEvent.keyboard("{Enter}");
        expect(given.values, "after Enter").toEqual([true, false]);
        await userEvent.click(track());
        expect(given.values, "after a press").toEqual([true, false, true]);
        await userEvent.click(getPart(switchControl, "label"));
        expect(given.values, "after a press on the label").toEqual([true, false, true, false]);
      },
    },
    "label-hidden": {
      requires: "keeps its name when the label is hidden",
      async run(target) {
        await mount(target, "Switch", { ...base, labelHidden: true });
        expect(track()).toHaveAccessibleName(base.label);
        const { width } = getPart(switchControl, "root").getBoundingClientRect();
        expect(width, "its width").toBeLessThan(60);
      },
    },
    busy: {
      requires:
        "keeps the focus while a change is carried out, says so, and cannot be pressed again",
      async run(target) {
        const given = recorder<boolean>();
        const props = { ...base, value: false, onValueChange: given.call };
        const { update } = await mount(target, "Switch", props);
        track().focus();
        await userEvent.keyboard(" ");
        await update({ ...props, value: true, busy: true });
        expect(document.activeElement, "focus while busy").toBe(track());
        expect(track().getAttribute("aria-busy"), "aria-busy").toBe("true");
        await userEvent.keyboard(" ");
        await userEvent.click(track(), { force: true });
        expect(given.values, "after pressing it again").toEqual([true]);
        await update({ ...props, value: true });
        await userEvent.keyboard(" ");
        expect(given.values, "when it is done").toEqual([true, false]);
      },
    },
    controlled: {
      requires: "shows the value the project gives, whatever is pressed",
      async run(target) {
        const { update } = await mount(target, "Switch", { ...base, value: false });
        await userEvent.click(track());
        expect(isOn(), "after a press").toBe("false");
        await update({ ...base, value: true });
        expect(isOn(), "after a new value").toBe("true");
      },
    },
    unavailable: {
      requires: "can be focused and not changed when read-only; cannot be focused when disabled",
      async run(target) {
        await mount(target, "Switch", { ...base, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(track());
        await userEvent.keyboard(" ");
        expect(isOn(), "after Space when read-only").toBe("false");
        await userEvent.click(getPart(switchControl, "label"));
        expect(isOn(), "after a press when read-only").toBe("false");
        await mount(target, "Switch", { ...base, disabled: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when disabled").not.toBe(track());
        expect(track().getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      },
    },
  },
});
