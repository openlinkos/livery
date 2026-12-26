import type { OnePicked } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const select = {
  name: "Select",
  summary: "Picks one of up to about fifteen options that need no search.",
  props: {
    items: {
      type: "items",
      part: "option",
      required: true,
      description:
        "The options, in the order in which a person looks for them. An empty list is allowed: the control then says that there is nothing to pick.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "The value it stands for. Unique in the list.",
        },
        label: { type: "text", required: true, description: "What a person reads." },
        description: {
          type: "text",
          description: "A line under the label, if the label alone does not say enough.",
        },
        icon: { type: "icon", description: "What kind of thing it is, when the kinds differ." },
        disabled: {
          type: "boolean",
          description:
            "It cannot be picked now. Leave out what can never be picked, and say in `description` why this one cannot.",
        },
        group: {
          type: "text",
          description:
            "The heading that it stands under: “Europe”. Entries with the same one stand together, where the first of them is.",
        },
      },
    },
    value: {
      type: "string",
      nullable: true,
      controlled: true,
      description:
        "The `id` of the option that is picked, when the project keeps it. `null` when none is. One that is not in the list is shown as it is.",
    },
    defaultValue: {
      type: "string",
      nullable: true,
      description:
        "The option at the start, when the control keeps it itself. Give one whenever there is a usual answer.",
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
    placeholder: {
      type: "text",
      description:
        "What stands there while nothing is picked: “No group”, “Any region”. When it is left out, a request to choose.",
    },
    name: { type: "string", description: "Its name in the data of a form, which gets the `id`." },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
    readOnly: { type: "boolean", description: "It can be read and focused, and not changed." },
    busy: { type: "boolean", description: "The options are being loaded." },
  },
  parts: {
    root: {
      description: "The control. Pressing it opens the list.",
      family: "field",
      interactive: "focus",
    },
    symbol: { description: "Holds the icon of what is picked.", when: "the option has an `icon`" },
    value: { description: "What is picked, or the words for nothing." },
    mark: { description: "Holds the icon that says that it opens.", when: { busy: false } },
    indicator: { description: "Shows that options are being loaded.", when: { busy: true } },
    popup: {
      description: "The options.",
      in: "document",
      when: "it is open",
      family: "overlay",
    },
    heading: { description: "The name of a group.", in: "popup", when: "an option has a `group`" },
    option: {
      description: "One option.",
      in: "popup",
      when: "it is open",
      many: true,
      family: "option",
      interactive: "pointer",
    },
    icon: { description: "Holds its icon.", in: "option", when: "it has an `icon`" },
    label: { description: "Its label.", in: "option", when: "it is open" },
    description: {
      description: "The line under its label.",
      in: "option",
      when: "it has a `description`",
    },
    check: { description: "Marks the option that is picked.", in: "option", when: "it is picked" },
    loading: {
      description: "Says that the options are being loaded.",
      in: "popup",
      when: "it is open without options and `busy`",
    },
    empty: {
      description: "Says that there is nothing to pick.",
      in: "popup",
      when: "it is open without options",
    },
  },
  states: {
    empty: { description: "Nothing is picked.", when: { value: false, defaultValue: false } },
    open: { description: "Its list is open.", when: "it is pressed" },
    busy: { description: "Its options are being loaded.", when: { busy: true } },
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
    highlighted: {
      description: "Enter would pick it.",
      when: "the arrow keys or the pointer are on it",
      on: "option",
    },
    selected: {
      shownBy: "check",
      description: "It is picked.",
      when: "it is picked",
      on: "option",
    },
  },
  ownWidth: true,
  ref: { part: "root", element: "HTMLButtonElement" },
  messages: {
    choose: {
      description: "Stands in the control while nothing is picked and there is no placeholder.",
      en: "Choose…",
      "zh-CN": "请选择…",
    },
    loading: {
      description: "Stands in the list while the options are being loaded.",
      en: "Loading",
      "zh-CN": "正在加载",
    },
    nothing: {
      description: "Stands in the list when there are no options.",
      en: "Nothing to choose from",
      "zh-CN": "没有可选项",
    },
  },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof select>;

/** One option of a `Select`. */
export interface SelectItem<Id extends string = string> extends Omit<Given["items"][number], "id"> {
  readonly id: Id;
}

export interface SelectProps<Id extends string = string, Value extends string = Id>
  extends Omit<Given, "items" | keyof OnePicked<Id, Value>>,
    OnePicked<Id, Value> {
  readonly items: readonly SelectItem<Id>[];
}
