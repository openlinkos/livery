import type { OnePicked } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const segmentedControl = {
  name: "SegmentedControl",
  summary: "Picks one of two to five short options that are all in view.",
  props: {
    items: {
      type: "items",
      part: "option",
      required: true,
      description:
        "The options, two to five, in their natural order: from short to long, from few to many.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "The value it stands for. Unique in the list.",
        },
        label: { type: "text", required: true, description: "One or two words." },
        icon: {
          type: "icon",
          description: "Stands before the label. Give one to all options or to none.",
        },
        count: {
          type: "number",
          description: "How many things there are of it, when the options filter a list.",
        },
        disabled: { type: "boolean", description: "It cannot be picked now." },
      },
    },
    value: {
      type: "string",
      controlled: true,
      description: "The `id` of the option that is picked, when the project keeps it.",
    },
    defaultValue: {
      type: "string",
      description:
        "The option at the start, when the control keeps it itself. The first one when it is left out, since one is always picked.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description: "Called with the `id` of the option that a person picks.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    name: { type: "string", description: "Its name in the data of a form, which gets the `id`." },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
    readOnly: { type: "boolean", description: "It can be read and focused, and not changed." },
  },
  parts: {
    root: { description: "The frame around the options." },
    option: { description: "One option.", many: true, interactive: "focus" },
    icon: { description: "Holds its icon.", in: "option", many: true, when: "it has an `icon`" },
    label: { description: "Its label.", in: "option", many: true, when: "there are options" },
    count: { description: "Its count.", in: "option", many: true, when: "it has a `count`" },
  },
  states: {
    checked: { description: "It is picked.", when: "it is picked", on: "option" },
    disabled: {
      description: "It cannot be picked.",
      when: "`disabled` is set, for all or for this one",
      on: "option",
    },
    readonly: { description: "It cannot be changed.", when: { readOnly: true } },
    required: {
      description: "One has to be picked, which is always so.",
      when: "it stands in a `Field` with `required`",
    },
    invalid: {
      description: "The answer was not accepted.",
      when: "it stands in a `Field` with an `error`",
    },
  },
  ownWidth: true,
  ref: { part: "option", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof segmentedControl>;

/** One option of a `SegmentedControl`. */
export interface SegmentedControlItem<Id extends string = string>
  extends Omit<Given["items"][number], "id"> {
  readonly id: Id;
}

export interface SegmentedControlProps<Id extends string = string, Value extends string = Id>
  extends Omit<Given, "items" | keyof OnePicked<Id, Value>>,
    OnePicked<Id, Value, never> {
  readonly items: readonly SegmentedControlItem<Id>[];
}
