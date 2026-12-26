import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const switchControl = {
  name: "Switch",
  summary: "Turns something on or off at once, without saving.",
  props: {
    label: {
      type: "text",
      description:
        "What is on or off: “Nightly backup”. It stands beside the switch. Leave it out in a `Field`, which has one.",
    },
    description: {
      type: "text",
      description: "A line under the label: what happens while it is on.",
    },
    labelHidden: {
      type: "boolean",
      description:
        "The label is spoken and not shown. Only where the page says beside the switch what it is for, as in the rows of a table.",
    },
    value: {
      type: "boolean",
      controlled: true,
      description: "Whether it is on, when the project keeps it.",
    },
    defaultValue: {
      type: "boolean",
      description: "Whether it is on at the start, when the switch keeps that itself.",
    },
    onValueChange: {
      type: "event",
      gives: "boolean",
      description: "Called with `true` or `false`. The change has to take effect now.",
    },
    busy: {
      type: "boolean",
      description:
        "The change is being carried out. The switch keeps the focus and cannot be pressed again until it is done.",
    },
    name: {
      type: "string",
      description:
        "Its name in the data of a form, which gets `on` while it is on. In a form that is sent with a button a `Checkbox` is the better choice.",
    },
    disabled: { type: "boolean", description: "It cannot be used now." },
    readOnly: { type: "boolean", description: "It can be read and focused, and not changed." },
  },
  parts: {
    root: { description: "Holds the switch and its words." },
    track: { edge: true, description: "The switch itself.", interactive: "focus" },
    thumb: { description: "What moves in it.", in: "track" },
    indicator: {
      description: "Shows that the change is being carried out.",
      in: "thumb",
      when: { busy: true },
    },
    label: {
      description: "Holds the label. Pressing it turns the switch.",
      when: { label: true, labelHidden: false },
    },
    description: { description: "The line under the label.", when: { description: true } },
  },
  states: {
    checked: { description: "It is on.", when: "it is on" },
    busy: { description: "The change is being carried out.", when: { busy: true } },
    disabled: { description: "It cannot be used.", when: { disabled: true } },
    readonly: { description: "It cannot be changed.", when: { readOnly: true } },
    required: {
      description: "It has to be on.",
      when: "it stands in a `Field` with `required`",
    },
    invalid: {
      description: "The change was not accepted.",
      when: "it stands in a `Field` with an `error`",
    },
  },
  ownWidth: true,
  ref: { part: "track", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

export interface SwitchProps extends PropsOf<typeof switchControl> {}
