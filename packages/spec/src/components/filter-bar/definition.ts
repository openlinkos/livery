import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const filterBar = {
  name: "FilterBar",
  summary: "Narrows down a table or a list: search, filters, and the way to clear them.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "What is narrowed down: “Filter machines”. It is spoken, not shown.",
    },
    searchLabel: {
      type: "text",
      description:
        "What the search looks through: “Search names and addresses”. It stands in the empty field and is its name. Without it there is no search.",
    },
    search: {
      type: "string",
      controlled: true,
      description: "The words searched for, when the project keeps them.",
    },
    defaultSearch: {
      type: "string",
      description: "The words at the start, when the bar keeps them itself.",
    },
    onSearchChange: {
      type: "event",
      gives: "string",
      description: "Called at every key. For a list that is there already.",
    },
    onSearchCommit: {
      type: "event",
      gives: "string",
      description:
        "Called when a person stops typing for a moment, presses Enter or clears the search. For asking a server.",
    },
    items: {
      type: "items",
      part: "filter",
      description:
        "The filters, the most used first. Filters narrow each other down; options of one filter add up.",
      fields: {
        id: { type: "string", required: true, description: "Its key in `value`." },
        label: { type: "text", required: true, description: "One or two words: “Region”." },
        options: {
          type: "items",
          part: "option",
          required: true,
          description:
            "What can be chosen. With more than seven there is a field to find one by typing.",
          fields: {
            id: { type: "string", required: true, description: "What stands in `value`." },
            label: { type: "text", required: true, description: "What it is called." },
            count: {
              type: "number",
              description: "How many things it leaves. Give it for all options or for none.",
            },
            disabled: { type: "boolean", description: "It cannot be chosen now." },
          },
        },
        single: {
          type: "boolean",
          description: "Only one option at a time makes sense, such as whether something is on.",
        },
      },
    },
    value: {
      type: "typed",
      typescript: "{ readonly [filter: string]: readonly string[] }",
      controlled: true,
      description:
        "The IDs of the chosen options for each filter, when the project keeps them, for example in the address of the page. A filter without a choice is not in it.",
    },
    defaultValue: {
      type: "typed",
      typescript: "{ readonly [filter: string]: readonly string[] }",
      description: "What is chosen at the start, when the bar keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: { typescript: "{ readonly [filter: string]: readonly string[] }" },
      description: "Called with the choice in all filters when one of them changes.",
    },
    children: {
      type: "node",
      description:
        "Controls that are no list of options, such as a `SegmentedControl` or a `TimeRangeInput`. They stand after the filters, and the button that clears leaves them alone.",
    },
    count: {
      type: "number",
      description:
        "How many things are left. It is shown and announced, so that a change is noticed without looking.",
    },
  },
  parts: {
    root: { description: "The line of controls. It wraps when there is no room." },
    search: {
      description: "Holds the `SearchInput`.",
      when: { searchLabel: true },
    },
    filter: {
      description: "Holds the button of a filter.",
      many: true,
      when: { items: true },
    },
    content: {
      description: "The name of the filter with what is chosen, in one line.",
      in: "filter",
      many: true,
      when: { items: true },
    },
    value: {
      description:
        "What is chosen, after the name of the filter: one by its name, more as a number.",
      in: "content",
      many: true,
      when: "something is chosen in the filter",
    },
    mark: {
      description: "Shows that the button opens a list.",
      in: "content",
      many: true,
      when: { items: true },
    },
    popup: {
      description: "The surface with the options.",
      in: "document",
      family: "overlay",
      when: "a person opens a filter",
    },
    find: {
      description: "Where one types to find an option.",
      in: "popup",
      interactive: "focus",
      when: "a person opens a filter with more than seven options",
    },
    option: {
      description: "One option.",
      in: "popup",
      many: true,
      family: "option",
      when: "a person opens a filter",
    },
    check: {
      description: "Marks an option that is chosen. Its room is there in the others too.",
      in: "option",
      many: true,
      when: "a person opens a filter",
    },
    amount: {
      description: "How many things the option leaves.",
      in: "option",
      many: true,
      when: "the option has a `count`",
    },
    empty: {
      description: "Says that no option matches what was typed.",
      in: "popup",
      when: "a person types something that no option contains",
    },
    count: { description: "Says how many things are left.", when: { count: true } },
  },
  states: {
    open: { description: "Its list is open.", on: "filter", when: "a person opens it" },
    selected: {
      shownBy: "check",
      description: "It is chosen.",
      on: "option",
      when: "`value` has its ID",
    },
    highlighted: {
      description: "Enter would choose it.",
      on: "option",
      when: "a person moves to it with the arrow keys or the pointer",
    },
    disabled: {
      description: "It cannot be chosen now.",
      on: "option",
      when: "the option is `disabled`",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    any: {
      description: "The first option of a filter with `single`: takes the choice away.",
      en: "Any",
      "zh-CN": "不限",
    },
    find: {
      description: "Name of the field to find an option, and what stands in it.",
      en: "Find in {filter}",
      "zh-CN": "在{filter}中查找",
    },
    noMatch: {
      description: "Stands there when no option was found.",
      en: "Nothing found for “{text}”.",
      "zh-CN": "没有找到“{text}”。",
    },
    clear: {
      description: "The button that empties the search and all filters.",
      en: "Clear",
      "zh-CN": "清除",
    },
    count: {
      description: "How many things are left.",
      en: "Results: {count}",
      "zh-CN": "结果：{count}",
    },
  },
} as const satisfies ComponentDefinition;

/** The IDs of the chosen options for each filter. */
export type FilterValue = Readonly<Record<string, readonly string[]>>;

type Given = PropsOf<typeof filterBar>;
type Search = "searchLabel" | "search" | "defaultSearch" | "onSearchChange" | "onSearchCommit";

/** A search has a name, or there is none. */
type Searched =
  | { readonly [Prop in Search]?: undefined }
  | (Omit<Pick<Given, Search>, "searchLabel"> & { readonly searchLabel: string });

export type FilterBarProps = Omit<Given, Search | "value" | "defaultValue" | "onValueChange"> & {
  readonly value?: FilterValue | undefined;
  readonly defaultValue?: FilterValue | undefined;
  readonly onValueChange?: ((value: Record<string, string[]>) => void) | undefined;
} & Searched;
