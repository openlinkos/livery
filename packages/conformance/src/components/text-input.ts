import type { FieldProps } from "@openlinkos/livery-spec";
import { textInput } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type Around, getPart, mount } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Name" };

const inField =
  (props: Partial<FieldProps>): Around =>
  (children, { Field }) =>
    createElement(Field, { label: "Name", children, ...props });

const input = () => {
  const control = getPart(textInput, "control");
  if (!(control instanceof HTMLInputElement)) throw new Error("the control is not an input");
  return control;
};

export const textInputSuite = defineSuite(textInput, {
  base,
  samples: { placeholder: "api-gateway", prefix: "https://", suffix: ".example.com" },
  reach: {
    required: { around: inField({ required: true }) },
    invalid: { around: inField({ error: "Enter a name." }) },
  },
  checks: {
    semantics: {
      requires: "is a text box of the right type, named by its label",
      async run(target) {
        for (const type of Object.keys(textInput.props.type.values)) {
          await mount(target, "TextInput", { ...base, type });
          expect(input()).toHaveRole("textbox");
          expect(input()).toHaveAccessibleName("Name");
          expect(input().type).toBe(type);
        }
      },
    },
    typing: {
      requires: "is reached with Tab, takes what is typed and gives it to onValueChange",
      async run(target) {
        const values = recorder<string>();
        await mount(target, "TextInput", {
          ...base,
          defaultValue: "a",
          onValueChange: values.call,
        });
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(input());
        await userEvent.keyboard("{End}bc");
        expect(input().value).toBe("abc");
        expect(values.values).toEqual(["ab", "abc"]);
      },
    },
    controlled: {
      requires: "shows the value the project gives, whatever is typed",
      async run(target) {
        const props = { ...base, value: "kept" };
        const { update } = await mount(target, "TextInput", props);
        input().focus();
        await userEvent.keyboard("x");
        expect(input().value, "after typing").toBe("kept");
        await update({ ...props, value: "new" });
        expect(input().value, "after a new value").toBe("new");
      },
    },
    frame: {
      requires: "takes the focus when its frame is pressed beside the text",
      async run(target) {
        await mount(target, "TextInput", { ...base, prefix: "https://" });
        await userEvent.click(getPart(textInput, "prefix"));
        expect(document.activeElement).toBe(input());
      },
    },
    unavailable: {
      requires: "cannot be focused when disabled; can be focused and not changed when read-only",
      async run(target) {
        const value = { ...base, defaultValue: "a" };
        await mount(target, "TextInput", { ...value, disabled: true });
        expect(input()).toBeDisabled();
        await mount(target, "TextInput", { ...value, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(input());
        await userEvent.keyboard("b");
        expect(input().value, "after typing into it").toBe("a");
      },
    },
    form: {
      requires: "is sent with a form under its name, unless it is disabled",
      async run(target) {
        for (const disabled of [false, true]) {
          const props = { ...base, name: "host", defaultValue: "a", disabled };
          await mount(target, "TextInput", props, {
            around: (element) => createElement("form", {}, element),
          });
          const { form } = input();
          if (!form) throw new Error("the control does not belong to the form");
          expect([...new FormData(form)]).toEqual(disabled ? [] : [["host", "a"]]);
        }
      },
    },
  },
});
