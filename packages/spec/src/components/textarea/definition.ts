import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const textarea = {
  name: "Textarea",
  summary: "Takes several lines of text.",
  props: {
    value: {
      type: "string",
      controlled: true,
      description: "The text, when the project keeps it.",
    },
    defaultValue: {
      type: "string",
      description: "The text at the start, when the control keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description: "Called with the new text at every change.",
    },
    type: {
      type: "enum",
      values: {
        text: "Sentences for people.",
        code: "Text for machines: a key, a certificate, JSON, a list of addresses. Nothing in it is corrected, and its columns line up.",
      },
      default: "text",
      description:
        "What is typed. Programs and long files are written in an editor for code, which Livery does not have.",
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
    root: { description: "The frame. It grows with the text.", family: "field" },
    control: { description: "Where one types.", interactive: "focus" },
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
  ref: { part: "control", element: "HTMLTextAreaElement" },
} as const satisfies ComponentDefinition;

export interface TextareaProps extends PropsOf<typeof textarea> {}
