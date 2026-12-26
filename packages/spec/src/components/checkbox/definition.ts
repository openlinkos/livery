import type { Handed, Picked, SeveralPicked } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const checkbox = {
  name: "Checkbox",
  summary: "Says yes or no to one thing, or to each of a few.",
  props: {
    label: {
      type: "text",
      description:
        "What it says yes to: “Send a copy to me”. It stands beside the box. With `items` it is the name of the group when that does not stand in a `Field`, and is spoken, not shown.",
    },
    description: {
      type: "text",
      description: "A line under the label, if the label alone does not say enough.",
    },
    labelHidden: {
      type: "boolean",
      description:
        "The label is spoken and not shown. Only where the page says beside the box what it is for, as in the rows of a table.",
    },
    items: {
      type: "items",
      part: "option",
      description: "Several boxes that answer one question. The value is then a list.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "The value it stands for. Unique in the list.",
        },
        label: { type: "text", required: true, description: "What it says yes to." },
        description: {
          type: "text",
          description: "A line under the label, if the label alone does not say enough.",
        },
        disabled: {
          type: "boolean",
          description: "It cannot be changed now. Say in `description` why.",
        },
      },
    },
    value: {
      type: "typed",
      typescript: "boolean | readonly string[]",
      controlled: true,
      description:
        "Whether it is ticked; with `items` the `id` of each that is. When the project keeps it.",
    },
    defaultValue: {
      type: "typed",
      typescript: "boolean | readonly string[]",
      description: "What is ticked at the start, when it keeps that itself.",
    },
    onValueChange: {
      type: "event",
      gives: { typescript: "boolean | readonly string[]" },
      description:
        "Called with `true` or `false`; with `items` with all that are ticked, in the order of `items`.",
    },
    mixed: {
      type: "boolean",
      description:
        "It stands for several things, and only some of them are ticked. For the box that ticks a whole list. Not with `items`.",
    },
    name: {
      type: "string",
      description:
        "Its name in the data of a form, which gets `on` when it is ticked, or one entry with the `id` for each of `items`.",
    },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
    readOnly: { type: "boolean", description: "It can be read and focused, and not changed." },
  },
  parts: {
    root: { description: "Holds one or several." },
    option: {
      description: "A box and its words.",
      many: true,
      when: "always: one for each of `items`, or a single one",
    },
    box: { edge: true, description: "The box.", in: "option", many: true, interactive: "focus" },
    mark: {
      description: "Holds the icon in it.",
      in: "box",
      many: true,
      when: "it is ticked or `mixed`",
    },
    label: {
      description: "Holds the label. Pressing it ticks the box.",
      in: "option",
      many: true,
      when: { labelHidden: false },
    },
    description: {
      description: "The line under the label.",
      in: "option",
      many: true,
      when: "it has a `description`",
    },
  },
  states: {
    checked: { shownBy: "mark", description: "It is ticked.", when: "it is ticked", on: "box" },
    mixed: {
      shownBy: "mark",
      description: "Some of what it stands for is ticked.",
      when: { mixed: true, items: false },
      on: "box",
    },
    readonly: { description: "It cannot be changed.", when: { readOnly: true }, on: "box" },
    required: {
      description: "It has to be ticked, or one of the group.",
      when: "it stands in a `Field` with `required`",
      on: "box",
    },
    invalid: {
      description: "The answer was not accepted.",
      when: "it stands in a `Field` with an `error`",
      on: "box",
    },
    disabled: {
      description: "It cannot be used.",
      when: "`disabled` is set, for all or for one of the `items`",
      on: "option",
    },
  },
  ownWidth: true,
  ref: { part: "box", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof checkbox>;

/** One entry of a list of checkboxes. */
export interface CheckboxItem<Id extends string = string>
  extends Omit<NonNullable<Given["items"]>[number], "id"> {
  readonly id: Id;
}

/** One thing for a single box, another for a list. `any` stands for either. */
type For<Id, One, List> = 0 extends 1 & Id ? One | List : [Id] extends [never] ? One : List;

/**
 * `Id` are the IDs of the `items`. Without items it is `never`, and the value is a boolean. It is no
 * union of two kinds of props, because TypeScript would not know what a function in `onValueChange`
 * is given.
 */
export interface CheckboxProps<
  // biome-ignore lint/suspicious/noExplicitAny: stands for either kind
  Id extends string = any,
  // biome-ignore lint/suspicious/noExplicitAny: stands for either kind
  Value extends string = any,
> extends Omit<
    Given,
    "label" | "items" | "description" | "labelHidden" | "mixed" | keyof SeveralPicked<Id, Value>
  > {
  readonly label?: For<Id, string, string | undefined>;
  readonly items?: readonly CheckboxItem<Id>[] | undefined;
  readonly value?: For<Id, boolean, never> | readonly Picked<Value, Id>[] | undefined;
  readonly defaultValue?: For<Id, boolean, never> | readonly Picked<Value, Id>[] | undefined;
  readonly onValueChange?: ((value: For<Id, boolean, Handed<Value, Id>[]>) => void) | undefined;
  readonly description?: For<Id, string, never> | undefined;
  readonly labelHidden?: For<Id, boolean, never> | undefined;
  readonly mixed?: For<Id, boolean, never> | undefined;
}
