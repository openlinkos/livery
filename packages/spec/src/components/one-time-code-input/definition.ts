import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const oneTimeCodeInput = {
  name: "OneTimeCodeInput",
  summary: "Takes the digits of a second factor.",
  props: {
    value: {
      type: "string",
      controlled: true,
      description:
        "The digits so far, when the project keeps them. Set it to an empty text after a wrong code.",
    },
    defaultValue: {
      type: "string",
      description: "The digits at the start, when the input keeps them itself.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description: "Called with the digits so far at every change.",
    },
    onValueCommit: {
      type: "event",
      gives: "string",
      description:
        "Called once with the whole code as soon as the last digit is there. Check it then, without waiting for a button.",
    },
    length: {
      type: "number",
      description: "How many digits the code has. 6 when it is left out, as almost all codes have.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    name: { type: "string", description: "Its name in the data of a form." },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, while the code is being checked for instance.",
    },
  },
  parts: {
    root: { description: "Holds the digits." },
    digit: {
      description: "The box for one digit.",
      many: true,
      family: "field",
      interactive: "focus",
    },
  },
  states: {
    disabled: { description: "It cannot be used.", when: { disabled: true }, on: "digit" },
    required: {
      description: "It has to be filled in.",
      when: "it stands in a `Field` with `required`",
      on: "digit",
    },
    invalid: {
      description: "The code was not accepted.",
      when: "it stands in a `Field` with an `error`",
      on: "digit",
    },
  },
  ownWidth: true,
  ref: { part: "digit", element: "HTMLInputElement" },
  messages: {
    digit: {
      description: "The name of every box but the first, which has the name of the whole.",
      en: "Digit {number} of {count}",
      "zh-CN": "第 {number} 位，共 {count} 位",
    },
  },
} as const satisfies ComponentDefinition;

export interface OneTimeCodeInputProps extends PropsOf<typeof oneTimeCodeInput> {}
