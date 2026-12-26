import type { ComponentDefinition, FieldProps } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type AnyProps, type Around, getPart, mount, settled } from "../mount.ts";
import { recorder, type Scenario } from "../suite.ts";
import type { Check, ConformanceTarget } from "../target.ts";
import { room } from "./boxes.ts";

/** What the controls of this group have in common, for their suites. */

type Checks<Key extends string> = Record<Key, Omit<Check, "id">>;

export const inField =
  (props: Partial<FieldProps> = {}): Around =>
  (children, { Field }) =>
    createElement(Field, { label: "Name", children, ...props });

/** How to reach the states that a control has from the `Field` around it. */
export const fieldStates = {
  required: { around: inField({ required: true }), props: { label: undefined } },
  invalid: { around: inField({ error: "This does not fit." }), props: { label: undefined } },
} as const satisfies Record<string, Scenario>;

export interface Control {
  /** The least props with which it stands alone. */
  readonly base: AnyProps & { readonly label: string };
  /** Props that give it a value, and what a form sends for it. */
  readonly filled: AnyProps;
  readonly sends: readonly string[];
  /** The element that a screen reader names: the control or the group. */
  readonly named: () => HTMLElement;
  /** Whether ARIA lets this element say that an answer is required. */
  readonly saysRequired?: boolean;
}

/** What holds for everything that takes a value in a form. */
export function controlChecks(
  definition: ComponentDefinition,
  { base, filled, sends, named, saysRequired = true }: Control,
): Checks<"label" | "form"> {
  const { name } = definition;
  return {
    label: {
      requires: "is named by its label, or by the `Field`, whose help and error describe it",
      async run(target) {
        await mount(target, name, base);
        expect(named(), "alone").toHaveAccessibleName(base.label);
        const around = inField({
          label: "Name in the field",
          help: "Help of the field.",
          error: "Error of the field.",
          required: true,
        });
        await mount(target, name, { ...base, label: undefined }, { around });
        await settled();
        expect(named(), "in a field").toHaveAccessibleName("Name in the field");
        for (const words of ["Help of the field.", "Error of the field."]) {
          expect(named(), "in a field").toHaveAccessibleDescription(expect.stringContaining(words));
        }
        if (!saysRequired) return;
        // `toBeRequired` does not know the role "switch".
        const says = named().ariaRequired === "true" || "required" in named().attributes;
        expect(says, "in a field, whether it says that it is required").toBe(true);
      },
    },
    form: {
      requires: "is sent with a form under its name, unless it is disabled",
      async run(target) {
        for (const disabled of [false, true]) {
          const props = { ...base, ...filled, name: "sent", disabled };
          expect(await sentBy(target, name, props), disabled ? "when disabled" : "").toEqual(
            disabled ? [] : sends.map((value) => ["sent", value]),
          );
        }
      },
    },
  };
}

/** What a form sends that has only this control in it. */
export async function sentBy(
  target: ConformanceTarget,
  name: string,
  props: AnyProps,
  act?: () => Promise<void>,
): Promise<[string, FormDataEntryValue][]> {
  await mount(target, name, props, {
    around: (element) => createElement("form", { "data-conformance-form": "" }, element),
  });
  await act?.();
  await settled();
  const form = document.querySelector<HTMLFormElement>("[data-conformance-form]");
  if (!form) throw new Error("the form is gone");
  return [...new FormData(form)];
}

type TextControl = HTMLInputElement | HTMLTextAreaElement;

/** What holds for a control with a text as its value, typed into the part `control`. */
export function textChecks(
  definition: ComponentDefinition,
  base: AnyProps,
  { canBeReadOnly = true } = {},
): Checks<"typing" | "controlled" | "unavailable"> {
  const { name } = definition;
  const control = () => getPart(definition, "control") as TextControl;
  return {
    typing: {
      requires: "is reached with Tab, takes what is typed and gives it to onValueChange",
      async run(target) {
        const given = recorder<string>();
        const props = { ...base, defaultValue: "a", onValueChange: given.call };
        await mount(target, name, props);
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(control());
        await userEvent.keyboard("{End}bc");
        expect(control().value, "what it shows").toBe("abc");
        expect(given.values, "what it gives").toEqual(["ab", "abc"]);
      },
    },
    controlled: {
      requires: "shows the value the project gives, whatever is typed",
      async run(target) {
        const props = { ...base, value: "kept" };
        const { update } = await mount(target, name, props);
        control().focus();
        await userEvent.keyboard("x");
        expect(control().value, "after typing").toBe("kept");
        await update({ ...props, value: "new" });
        expect(control().value, "after a new value").toBe("new");
      },
    },
    unavailable: {
      requires: canBeReadOnly
        ? "cannot be focused when disabled; can be focused and not changed when read-only"
        : "cannot be focused when disabled",
      async run(target) {
        const value = { ...base, defaultValue: "a" };
        await mount(target, name, { ...value, disabled: true });
        expect(control()).toBeDisabled();
        if (!canBeReadOnly) return;
        await mount(target, name, { ...value, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(control());
        await userEvent.keyboard("b");
        expect(control().value, "after typing into it").toBe("a");
      },
    },
  };
}

/** For a control whose answers all have about the same, known length. */
export function lengthCheck(definition: ComponentDefinition, base: AnyProps): Omit<Check, "id"> {
  return {
    requires: "is as wide as an answer needs, not as the form, and never wider than its place",
    async run(target) {
      const widthIn = async (place: number) => {
        await mount(target, definition.name, base, { around: room(place) });
        return getPart(definition, "root").getBoundingClientRect().width;
      };
      expect(await widthIn(900), "in a wide form").toBeLessThan(450);
      expect(await widthIn(160), "in a narrow place").toBeLessThanOrEqual(160.5);
    },
  };
}
