import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const field = {
  name: "Field",
  summary: "Puts a question to a person: label, control, help and error.",
  props: {
    children: {
      type: "node",
      required: true,
      description: "One control, such as a `TextInput`. The field names and describes it.",
    },
    label: {
      type: "text",
      required: true,
      description: "What is asked for, as a noun: “Name”, “Check interval”. No colon.",
    },
    help: {
      type: "node",
      description:
        "One sentence that is needed to answer: the format, or what the choice leads to. It stays when there is an error.",
    },
    error: {
      type: "text",
      description:
        "What is wrong and how to put it right: “Enter a port from 1 to 65535.” Leave it out or empty when nothing is wrong.",
    },
    required: {
      type: "boolean",
      description: "The question has to be answered. The control says so to assistive technology.",
    },
    labelPosition: {
      type: "enum",
      values: {
        above: "In a form: label, control and error under each other.",
        beside: "In settings: label and help on one side, control and error on the other.",
      },
      default: "above",
      description: "Where the label stands. All fields of one group have the same.",
    },
  },
  parts: {
    root: { description: "The whole field." },
    words: { description: "Holds the label and the help." },
    label: { description: "Holds the label. Pressing it leads to the control.", in: "words" },
    mark: {
      description: "Shows that an answer is required.",
      in: "label",
      when: { required: true },
    },
    help: { description: "Holds the help.", in: "words", when: { help: true } },
    answer: { description: "Holds the control and what is wrong with it." },
    control: { description: "Holds the control.", in: "answer" },
    error: { description: "Holds the error.", in: "answer", when: { error: true } },
  },
  states: {
    required: { description: "An answer is required.", when: { required: true } },
    invalid: {
      shownBy: "error",
      description: "The answer was not accepted.",
      when: { error: true },
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
} as const satisfies ComponentDefinition;

export interface FieldProps extends PropsOf<typeof field> {}
