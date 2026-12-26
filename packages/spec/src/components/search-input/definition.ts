import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const searchInput = {
  name: "SearchInput",
  summary: "Takes words to search for, and can be emptied.",
  props: {
    value: {
      type: "string",
      controlled: true,
      description: "The words, when the project keeps them.",
    },
    defaultValue: {
      type: "string",
      description: "The words at the start, when the input keeps them itself.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description:
        "Called with the new words at every change, and with an empty text when it is emptied. For lists that are filtered while a person types.",
    },
    onValueCommit: {
      type: "event",
      gives: "string",
      description:
        "Called with the words when a person stops typing for a moment or presses Enter, and with an empty text when it is emptied. For asking a server.",
    },
    label: {
      type: "text",
      description:
        "What is searched: “Search machines”. It is spoken, not shown. When it is left out, only “Search” is said.",
    },
    placeholder: {
      type: "text",
      description: "What one can search for: “Name, address or tag”.",
    },
    shortcut: {
      type: "string",
      description:
        "The keys that lead here from anywhere on the page, written as in `Shortcut`, without a space: `/`, or `mod+k` where there is no `CommandPalette`, which has these keys. For the one search of a page. A single character needs a setting to switch it off.",
    },
    name: { type: "string", description: "Its name in the data of a form." },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
  },
  parts: {
    root: { description: "The frame. Pressing it leads to the control.", family: "field" },
    icon: { description: "Holds the icon that says that one searches here." },
    control: { description: "Where one types.", interactive: "focus" },
    shortcut: {
      description: "The key that leads here.",
      when: "it has a `shortcut` and is empty",
    },
    clear: {
      description: "Holds the button that empties it.",
      when: "it is not empty and not disabled",
    },
  },
  states: {
    disabled: { description: "It cannot be used.", when: { disabled: true } },
    required: {
      description: "It has to be filled in.",
      when: "it stands in a `Field` with `required`",
    },
    invalid: {
      description: "Its value was not accepted.",
      when: "it stands in a `Field` with an `error`",
    },
  },
  ref: { part: "control", element: "HTMLInputElement" },
  messages: {
    search: {
      description: "Its name when the project gives none.",
      en: "Search",
      "zh-CN": "搜索",
    },
    clear: {
      description: "The name of the button that empties it.",
      en: "Clear",
      "zh-CN": "清除",
    },
  },
} as const satisfies ComponentDefinition;

export interface SearchInputProps extends PropsOf<typeof searchInput> {}
