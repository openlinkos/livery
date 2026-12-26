import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const textInput = {
  name: "TextInput",
  summary: "Takes one line of text.",
  props: {
    value: {
      type: "string",
      controlled: true,
      description: "The text, when the project keeps it.",
    },
    defaultValue: {
      type: "string",
      description: "The text at the start, when the input keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description: "Called with the new text at every change.",
    },
    type: {
      type: "enum",
      alike: "It decides how the browser helps with typing.",
      values: {
        text: "Any text.",
        email: "An e-mail address.",
        url: "A web address.",
        tel: "A phone number.",
      },
      default: "text",
      description:
        "What is typed, which decides the keyboard on a phone. For numbers, secrets, searches and dates there are other components.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    placeholder: {
      type: "text",
      description:
        "An example of an answer. Never the label or a rule: it is gone when typing starts.",
    },
    icon: { type: "icon", description: "An icon at the start, for what kind of thing is typed." },
    prefix: {
      type: "text",
      description: "Fixed text before what is typed: “https://”. Not part of the value.",
    },
    suffix: {
      type: "text",
      description: "Fixed text after what is typed: “.example.com”, a unit. Not part of the value.",
    },
    name: { type: "string", description: "Its name in the data of a form." },
    autoComplete: {
      type: "string",
      description:
        "What a browser may fill in, in the words of HTML: `email`, `username`, `organization`, `off`.",
    },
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
    icon: { description: "Holds the icon.", when: { icon: true } },
    prefix: { description: "Holds the text before.", when: { prefix: true } },
    control: { description: "Where one types.", interactive: "focus" },
    suffix: { description: "Holds the text after.", when: { suffix: true } },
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
  ref: { part: "control", element: "HTMLInputElement" },
} as const satisfies ComponentDefinition;

export interface TextInputProps extends PropsOf<typeof textInput> {}
