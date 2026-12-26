import type { OnePicked } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const radioGroup = {
  name: "RadioGroup",
  summary: "Picks one of a few options that need an explanation.",
  props: {
    items: {
      type: "items",
      part: "option",
      required: true,
      description: "The options, two to about seven, in an order that helps to compare them.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "The value it stands for. Unique in the list.",
        },
        label: { type: "text", required: true, description: "What a person picks." },
        description: {
          type: "text",
          description: "What picking it leads to. Give it to all of them or to none.",
        },
        icon: { type: "icon", description: "What kind of thing it is, when the kinds differ." },
        disabled: {
          type: "boolean",
          description: "It cannot be picked now. Say in `description` why.",
        },
      },
    },
    emphasis: {
      type: "enum",
      values: {
        normal: "It is one of a few things on the page that a person looks for.",
        quiet: "It is repeated, or stands beside something more important.",
      },
      default: "quiet",
      description:
        "How much it may call for attention. `normal` makes every option a card, for the one choice that a page or dialog is about.",
    },
    value: {
      type: "string",
      nullable: true,
      controlled: true,
      description:
        "The `id` of the option that is picked, when the project keeps it. `null` when none is.",
    },
    defaultValue: {
      type: "string",
      nullable: true,
      description:
        "The option at the start, when the group keeps it itself. Leave it out only when nothing may be assumed.",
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
    root: { description: "Holds the options." },
    option: { description: "One option: the ring and its words.", many: true },
    ring: {
      edge: true,
      description: "The ring that is filled when it is picked.",
      in: "option",
      many: true,
      interactive: "focus",
    },
    icon: { description: "Holds its icon.", in: "option", many: true, when: "it has an `icon`" },
    label: {
      description: "Holds the label. Pressing it picks the option.",
      in: "option",
      many: true,
      when: "there are options",
    },
    description: {
      description: "The line under the label.",
      in: "option",
      many: true,
      when: "it has a `description`",
    },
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
      description: "One has to be picked.",
      when: "it stands in a `Field` with `required`",
    },
    invalid: {
      description: "The answer was not accepted.",
      when: "it stands in a `Field` with an `error`",
    },
  },
  ref: { part: "ring", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof radioGroup>;

/** One option of a `RadioGroup`. */
export interface RadioGroupItem<Id extends string = string>
  extends Omit<Given["items"][number], "id"> {
  readonly id: Id;
}

export interface RadioGroupProps<Id extends string = string, Value extends string = Id>
  extends Omit<Given, "items" | keyof OnePicked<Id, Value>>,
    OnePicked<Id, Value> {
  readonly items: readonly RadioGroupItem<Id>[];
}
