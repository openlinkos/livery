import type { Clearable } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { canBeEmptied } from "../../shared/clearable.ts";

export const numberInput = {
  name: "NumberInput",
  summary: "Takes a number, with its unit.",
  props: {
    value: {
      type: "number",
      nullable: true,
      controlled: true,
      description: "The number, when the project keeps it. `null` when nothing is entered.",
    },
    defaultValue: {
      type: "number",
      nullable: true,
      description: "The number at the start, when the input keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: "number or null",
      description:
        "Called with the new number at every change, also with one outside of `min` and `max`. `null` when a `clearable` one was emptied.",
    },
    clearable: canBeEmptied,
    min: {
      type: "number",
      description:
        "The smallest number. The arrow keys and the buttons stop there. A smaller one can still be typed: give the `Field` an `error` then.",
    },
    max: { type: "number", description: "The largest number, in the same way." },
    step: {
      type: "number",
      description:
        "How much an arrow key or a button changes. 1 when it is left out. Numbers between two steps can be typed.",
    },
    unit: {
      type: "text",
      description:
        "What is counted: `GB`, `%`, `days`. For a length of time that a person measures in different units there is `DurationInput`.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    placeholder: {
      type: "text",
      description: "What applies when nothing is entered: “8080”, “No limit”. Never the label.",
    },
    name: { type: "string", description: "Its name in the data of a form." },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
    readOnly: {
      type: "boolean",
      description: "It can be read, focused and copied, and not changed.",
    },
  },
  parts: {
    root: { description: "The frame. Pressing it leads to the control.", family: "field" },
    control: { description: "Where one types.", interactive: "focus" },
    unit: { description: "Holds the unit.", when: { unit: true } },
    steppers: {
      description: "Holds the two buttons that make the number smaller and larger.",
      when: { readOnly: false },
    },
  },
  states: {
    disabled: { description: "It cannot be used.", when: { disabled: true } },
    readonly: { description: "It cannot be changed.", when: { readOnly: true } },
    required: {
      description: "It has to be filled in.",
      when: "it stands in a `Field` with `required`",
    },
    invalid: {
      description: "Its value was not accepted.",
      when: "it stands in a `Field` with an `error`",
    },
  },
  ownWidth: true,
  ref: { part: "control", element: "HTMLInputElement" },
  messages: {
    kind: {
      description: "What kind of control it is, for screen readers.",
      en: "number",
      "zh-CN": "数字",
    },
    decrease: {
      description: "The button that makes the number smaller.",
      en: "Decrease",
      "zh-CN": "减少",
    },
    increase: {
      description: "The button that makes the number larger.",
      en: "Increase",
      "zh-CN": "增加",
    },
  },
} as const satisfies ComponentDefinition;

export type NumberInputProps = Omit<PropsOf<typeof numberInput>, "clearable" | "onValueChange"> &
  Clearable<number>;
