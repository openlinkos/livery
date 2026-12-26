import type { Clearable, Handed, OnePicked, SeveralPicked } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { canBeTakenBack } from "../../shared/clearable.ts";

export const combobox = {
  name: "Combobox",
  summary: "Picks one or several of many options, with search.",
  props: {
    items: {
      type: "items",
      part: "option",
      required: true,
      description:
        "The options, the likely ones first. With `onSearchCommit` those that fit what was typed.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "The value it stands for. Unique in the list.",
        },
        label: { type: "text", required: true, description: "What a person reads and searches." },
        description: {
          type: "text",
          description:
            "A line under the label that tells it from similar ones. It is searched too.",
        },
        keywords: {
          type: "strings",
          description:
            "Other words that find it and are not shown: a short form, an old name, the name in another language.",
        },
        icon: { type: "icon", description: "What kind of thing it is, when the kinds differ." },
        disabled: {
          type: "boolean",
          description: "It cannot be picked now. Say in `description` why.",
        },
        group: {
          type: "text",
          description:
            "The heading that it stands under: “Agents”. Entries with the same one stand together, where the first of them is.",
        },
      },
    },
    multiple: {
      type: "boolean",
      description:
        "Several can be picked. They stand in the control, each with a button that removes it. The list stays open for the next one, unless it was searched.",
    },
    value: {
      type: "typed",
      typescript: "string | null | readonly string[]",
      controlled: true,
      description:
        "The `id` of the option that is picked, or `null`; with `multiple` a list of them. When the project keeps it.",
    },
    defaultValue: {
      type: "typed",
      typescript: "string | null | readonly string[]",
      description: "What is picked at the start, when the control keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: { typescript: "string | null | readonly string[]" },
      description:
        "Called with the `id` that is picked now, or with `null` when a `clearable` one was cleared; with `multiple` with all of them.",
    },
    clearable: {
      ...canBeTakenBack,
      description: `Without \`multiple\`: ${canBeTakenBack.description} A list of several can always be emptied.`,
    },
    onSearchCommit: {
      type: "event",
      gives: "string",
      description:
        "Called with the words when a person stops typing for a moment, and with an empty text when they are done. For asking a server: the project then gives the `items` that fit, and the control shows them as they are. Without it the control searches `items` itself.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    placeholder: {
      type: "text",
      description:
        "What stands there while nothing is picked: “Anybody”, “All machines”. When it is left out, a request to search.",
    },
    name: {
      type: "string",
      description: "Its name in the data of a form, which gets the `id`, or one entry for each.",
    },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
    readOnly: { type: "boolean", description: "It can be read and focused, and not changed." },
    busy: { type: "boolean", description: "Options are being loaded." },
  },
  parts: {
    root: { description: "The frame. Pressing it opens the list.", family: "field" },
    picked: {
      description: "Holds the `Tag` of one of those that are picked.",
      when: "several can be picked, and one is",
      many: true,
    },
    control: { description: "Where one types.", interactive: "focus" },
    clear: {
      description: "Holds the button that takes back what is picked.",
      when: "something is picked, and it is `clearable` or `multiple`",
    },
    mark: { description: "Holds the icon that says that it opens.", when: { busy: false } },
    indicator: { description: "Shows that options are being loaded.", when: { busy: true } },
    popup: {
      description: "The options that fit.",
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
    check: { description: "Marks an option that is picked.", in: "option", when: "it is picked" },
    loading: {
      description: "Says that options are being loaded, in their place or under them.",
      in: "popup",
      when: "it is open and `busy`",
    },
    empty: {
      description: "Says that no option fits, or that there are none.",
      in: "popup",
      when: "it is open, no option fits, and none are being loaded",
    },
    rest: {
      description: "Says that there are more options than are shown.",
      in: "popup",
      when: "it is open, and more than 100 options fit",
    },
  },
  states: {
    empty: { description: "Nothing is picked.", when: { value: false, defaultValue: false } },
    open: { description: "Its list is open.", when: "it is pressed, or typed into" },
    busy: { description: "Options are being loaded.", when: { busy: true } },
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
      when: "the arrow keys or the pointer are on it, or it is the first that fits",
      on: "option",
    },
    selected: {
      shownBy: "check",
      description: "It is picked.",
      when: "it is picked",
      on: "option",
    },
  },
  ref: { part: "control", element: "HTMLInputElement" },
  messages: {
    search: {
      description: "Stands in the control while nothing is picked and there is no placeholder.",
      en: "Search…",
      "zh-CN": "搜索…",
    },
    clear: {
      description: "The name of the button that takes back what is picked.",
      en: "Clear",
      "zh-CN": "清除",
    },

    loading: {
      description: "Stands in the list while options are being loaded.",
      en: "Loading",
      "zh-CN": "正在加载",
    },
    nothing: {
      description: "Stands in the list when there are no options at all.",
      en: "Nothing to choose from",
      "zh-CN": "没有可选项",
    },
    noMatch: {
      description: "Stands in the list when no option fits what was typed.",
      en: "Nothing found for “{text}”.",
      "zh-CN": "没有找到“{text}”。",
    },
    rest: {
      description: "Stands under the options when more fit than are shown.",
      en: "The first {shown} of {count}. Type more to find the others.",
      "zh-CN": "共 {count} 项，显示前 {shown} 项。继续输入可缩小范围。",
    },
  },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof combobox>;

/** One option of a `Combobox`. */
export interface ComboboxItem<Id extends string = string>
  extends Omit<Given["items"][number], "id"> {
  readonly id: Id;
}

export type ComboboxProps<Id extends string = string, Value extends string = Id> = Omit<
  Given,
  "items" | "multiple" | "value" | "defaultValue" | "clearable" | "onValueChange"
> & { readonly items: readonly ComboboxItem<Id>[] } & (
    | ({ readonly multiple?: false | undefined } & Omit<OnePicked<Id, Value>, "onValueChange"> &
        Clearable<Handed<Value, Id>>)
    | ({ readonly multiple: true; readonly clearable?: undefined } & SeveralPicked<Id, Value>)
  );
