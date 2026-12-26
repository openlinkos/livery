import type { Clearable } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { canBeEmptied } from "../../shared/clearable.ts";

export const durationInput = {
  name: "DurationInput",
  summary: "Takes a length of time, such as 90 s or 5 min.",
  props: {
    value: {
      type: "number",
      nullable: true,
      controlled: true,
      description:
        "The length in seconds, whatever unit the person has picked, when the project keeps it. `null` when nothing is entered.",
    },
    defaultValue: {
      type: "number",
      nullable: true,
      description: "The length at the start in seconds, when the input keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: "number or null",
      description:
        "Called with the new length in seconds at every change, also with one outside of `min` and `max`. `null` when a `clearable` one was emptied.",
    },
    clearable: canBeEmptied,
    min: {
      type: "number",
      description:
        "The shortest length in seconds. The arrow keys stop there. A shorter one can still be typed: give the `Field` an `error` then.",
    },
    max: {
      type: "number",
      description:
        "The longest length in seconds, in the same way. Units longer than this cannot be picked.",
    },
    precision: {
      type: "enum",
      values: {
        second: "Seconds matter: intervals, time limits.",
        minute: "Minutes are enough: reminders, sessions.",
        hour: "Hours are enough: maintenance.",
        day: "Whole days: how long something is kept.",
      },
      default: "second",
      description: "The smallest unit that can be picked. An empty input has this unit.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    placeholder: {
      type: "text",
      description:
        "What applies when nothing is entered, in the smallest unit: “30”. Never the label.",
    },
    name: {
      type: "string",
      description: "Its name in the data of a form, which gets the seconds.",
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
    root: { description: "Holds the amount and the unit beside each other." },
    frame: { description: "The frame around the amount.", family: "field" },
    control: { description: "Where one types the amount.", in: "frame", interactive: "focus" },
    unit: {
      description: "The unit: a `Select`, or plain text when no other unit can be picked.",
    },
  },
  states: {
    disabled: { description: "It cannot be used.", when: { disabled: true }, on: "frame" },
    readonly: { description: "It cannot be changed.", when: { readOnly: true }, on: "frame" },
    required: {
      description: "It has to be filled in.",
      when: "it stands in a `Field` with `required`",
      on: "frame",
    },
    invalid: {
      description: "Its value was not accepted.",
      when: "it stands in a `Field` with an `error`",
      on: "frame",
    },
  },
  ownWidth: true,
  ref: { part: "control", element: "HTMLInputElement" },
  messages: {
    amount: {
      description: "What kind of control the amount is, for screen readers.",
      en: "number",
      "zh-CN": "数字",
    },
    unit: {
      description: "The name of the control for the unit.",
      en: "Unit",
      "zh-CN": "单位",
    },
  },
} as const satisfies ComponentDefinition;

export type DurationInputProps = Omit<
  PropsOf<typeof durationInput>,
  "clearable" | "onValueChange"
> &
  Clearable<number>;
