import type { ComponentDefinition } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type AnyProps, findParts, getPart, mount } from "../mount.ts";
import { recorder } from "../suite.ts";
import type { Check } from "../target.ts";
import { inField } from "./controls.ts";

/** What holds for a group in which one of several options is picked, all of them in view. */
export function choiceChecks(
  definition: ComponentDefinition,
  /** The part with the role of a radio button. */
  part: string,
  { label, ids }: { readonly label: string; readonly ids: readonly [string, string, string] },
): Record<"picking" | "controlled" | "unavailable" | "disabled-option", Omit<Check, "id">> {
  const { name } = definition;
  const [one, two, three] = ids;
  const items = ids.map((id) => ({ id, label: `Option ${id}` }));
  const base: AnyProps = { label, items };
  const radios = () => findParts(definition, part);
  const radio = (index: number) => {
    const found = radios()[index];
    if (!found) throw new Error(`there is no option ${index + 1}`);
    return found;
  };
  const picked = () =>
    radios().flatMap((element, index) => (element.ariaChecked === "true" ? [ids[index]] : []));

  return {
    picking: {
      requires:
        "is a group of radio buttons in one stop for Tab; the arrow keys pick the next one and go around, a press picks any",
      async run(target) {
        const given = recorder<string>();
        await mount(target, name, { ...base, defaultValue: two, onValueChange: given.call });
        expect(getPart(definition, "root")).toHaveRole("radiogroup");
        for (const element of radios()) expect(element).toHaveRole("radio");
        expect(radio(0)).toHaveAccessibleName(`Option ${one}`);
        expect(picked(), "aria-checked").toEqual([two]);
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(radio(1));
        await userEvent.keyboard("{ArrowDown}");
        expect(document.activeElement, "focus after an arrow key").toBe(radio(2));
        expect(given.values, "after an arrow key").toEqual([three]);
        await userEvent.keyboard("{ArrowRight}");
        expect(given.values, "after the last one").toEqual([three, one]);
        await userEvent.keyboard("{ArrowUp}");
        expect(given.values, "after going back").toEqual([three, one, three]);
        await userEvent.click(radio(0));
        expect(given.values.at(-1), "after a press").toBe(one);
        expect(picked()).toEqual([one]);
        // The label of a field is no option.
        const alone = { ...base, label: undefined, defaultValue: two };
        await mount(target, name, alone, { around: inField({ label }) });
        const words = [...document.querySelectorAll("label")].find(
          ({ textContent }) => textContent === label,
        );
        if (!words) throw new Error("the field has no label");
        await userEvent.click(words);
        expect(picked(), "after a press on the label of the field").toEqual([two]);
      },
    },
    controlled: {
      requires: "shows the option the project gives, whatever is picked",
      async run(target) {
        const { update } = await mount(target, name, { ...base, value: one });
        await userEvent.click(radio(1));
        expect(picked(), "after picking").toEqual([one]);
        await update({ ...base, value: three });
        expect(picked(), "after a new value").toEqual([three]);
      },
    },
    "disabled-option": {
      requires: "does not pick an option that is not available",
      async run(target) {
        const given = recorder<string>();
        const list = items.map((item, index) => ({ ...item, disabled: index === 1 }));
        await mount(target, name, {
          ...base,
          items: list,
          defaultValue: one,
          onValueChange: given.call,
        });
        expect(radio(1).getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        await userEvent.click(radio(1), { force: true });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}");
        expect(given.values, "what was picked").not.toContain(two);
      },
    },
    unavailable: {
      requires: "can be focused and not changed when read-only; cannot be focused when disabled",
      async run(target) {
        const props = { ...base, defaultValue: two };
        await mount(target, name, { ...props, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(radio(1));
        await userEvent.keyboard("{ArrowDown}");
        expect(picked(), "after an arrow key when read-only").toEqual([two]);
        await userEvent.click(radio(0));
        expect(picked(), "after a press when read-only").toEqual([two]);
        await mount(target, name, { ...props, disabled: true });
        await userEvent.tab();
        expect(radios(), "focus when disabled").not.toContain(document.activeElement);
      },
    },
  };
}
