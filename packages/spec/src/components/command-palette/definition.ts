import type { ComponentDefinition, PropsOf } from "../../definition.ts";

const shown = [{ open: true }, { defaultOpen: true }] as const;

export const commandPalette = {
  name: "CommandPalette",
  summary: "Finds pages, objects and actions from the keyboard.",
  props: {
    items: {
      type: "items",
      part: "entry",
      required: true,
      description:
        "Everything that can be found: pages, objects, and what can be done here. The component finds, sorts and groups them. At most 100 are shown at a time.",
      fields: {
        id: { type: "string", required: true, description: "Its ID, unique in the list." },
        label: {
          type: "text",
          required: true,
          description:
            "The name of the page or object, or the action as a verb with its object: “Restart db-primary”.",
        },
        description: {
          type: "text",
          description: "What tells it from others with the same name. It is searched too.",
        },
        group: {
          type: "text",
          description:
            "The heading that it stands under: “Pages”, “Machines”. Entries with the same one stand together, where the first of them is.",
        },
        icon: { type: "icon", description: "What kind of thing it is, or what the action does." },
        keywords: {
          type: "strings",
          description:
            "Other words that people type for it: an older name, an abbreviation, the pinyin. Not shown.",
        },
        shortcut: {
          type: "string",
          description:
            "The keys that do the same without the palette, as in `Shortcut`: `mod+shift+r`. They are only shown; the project listens to them.",
        },
        href: {
          type: "string",
          description: "The address of the page or object. The entry is then a link.",
        },
        onPress: {
          type: "event",
          description:
            "Does the action. Called after the palette is closed, so that it can open a dialog or move the focus.",
        },
        disabled: {
          type: "boolean",
          description: "It cannot be done now. Say why in the `description`.",
        },
        always: {
          type: "boolean",
          description:
            "Shown whatever was typed: results that the server found, or an action made from the text, such as “Create machine “db-3””.",
        },
      },
    },
    trigger: {
      type: "node",
      description:
        "One `Button` or `IconButton` that opens it, for those who do not know the keys.",
    },
    placeholder: {
      type: "text",
      description:
        "What can be found here: “Find a machine, a page or an action”. Without it, words that fit everywhere.",
    },
    open: {
      type: "boolean",
      controlled: true,
      description: "Whether it is open, when the project keeps it.",
    },
    defaultOpen: {
      type: "boolean",
      description: "Whether it is open at first, when the component keeps it.",
    },
    onOpenChange: {
      type: "event",
      gives: "boolean",
      description: "It opened or closed. The place to load the entries only once they are needed.",
    },
    search: {
      type: "string",
      controlled: true,
      description: "What is typed, when the project keeps it.",
    },
    defaultSearch: { type: "string", description: "What is typed at first." },
    onSearchChange: {
      type: "event",
      gives: "string",
      description:
        "Called with the new text at every key, and with an empty one after it closed. For entries that need what is typed.",
    },
    onSearchCommit: {
      type: "event",
      gives: "string",
      description:
        "Called with the text when a person stops typing for a moment, and with an empty one after it closed. For asking a server.",
    },
    busy: {
      type: "boolean",
      description:
        "More entries are being loaded. Without entries it keeps their place; with entries they stay.",
    },
    error: {
      type: "text",
      description: "Why entries are missing: “Machines could not be loaded.” The others are shown.",
    },
  },
  parts: {
    root: {
      description: "The surface above the page. It is there while the palette is open.",
      family: "dialog",
      when: shown,
    },
    scrim: {
      description: "Darkens the page behind it. A press on it closes the palette.",
      in: "document",
      when: shown,
    },
    field: { description: "The line with the text, at the top.", when: shown },
    icon: { description: "Holds the icon of the search.", in: "field", when: shown },
    control: {
      description: "Where one types. It keeps the focus.",
      in: "field",
      when: shown,
      interactive: "focus",
    },
    indicator: {
      description: "Shows that entries are being loaded.",
      in: "field",
      when: { busy: true },
    },
    list: { description: "Holds the entries. Scrolls.", when: shown },
    group: {
      description: "Entries that belong together.",
      in: "list",
      many: true,
      when: "entries have a `group`",
    },
    heading: {
      description: "Holds the name of a group.",
      in: "group",
      many: true,
      when: "entries have a `group`",
    },
    entry: {
      description: "Something that was found.",
      in: "list",
      many: true,
      when: "something was found",
      family: "option",
      interactive: "pointer",
    },
    mark: {
      description: "Holds the icon of an entry.",
      in: "entry",
      many: true,
      when: "an entry has an `icon`",
    },
    label: { description: "Holds its name.", in: "entry", many: true },
    match: {
      description: "The letters of the name that were typed.",
      in: "label",
      many: true,
      when: "something is typed",
    },
    description: {
      description: "Holds the rest.",
      in: "entry",
      many: true,
      when: "an entry has a `description`",
    },
    shortcut: {
      description: "Holds the `Shortcut`, at the end of the line.",
      in: "entry",
      many: true,
      when: "an entry has a `shortcut`",
    },
    empty: { description: "Says that nothing was found.", when: "nothing was found" },
    rest: {
      description: "Says that there is more than what is shown.",
      when: "more than 100 were found",
    },
    problem: {
      description: "Holds the `Callout` that says why entries are missing.",
      when: { error: true },
    },
    footer: { description: "Says which keys do what.", when: shown },
    hint: { description: "One of the keys, with what it does.", in: "footer", many: true },
  },
  states: {
    busy: { description: "Entries are being loaded.", when: { busy: true } },
    highlighted: {
      description: "Enter would take this one.",
      on: "entry",
      when: "it is the first one, or the arrows or the pointer moved to it",
    },
    disabled: {
      description: "It cannot be done now.",
      on: "entry",
      when: "the entry is `disabled`",
    },
  },
  ref: { part: "control", element: "HTMLInputElement" },
  messages: {
    label: {
      description: "The name of the palette. Spoken, and shown in place of a `placeholder`.",
      en: "Find a page or an action",
      "zh-CN": "查找页面或操作",
    },
    results: { description: "The name of the list. Spoken.", en: "Results", "zh-CN": "结果" },
    close: { description: "The name of the button that closes it.", en: "Close", "zh-CN": "关闭" },
    count: {
      description: "Spoken when other entries are shown.",
      en: "Results: {count}",
      "zh-CN": "{count} 条结果",
    },
    loading: {
      description: "Spoken while there are no entries yet.",
      en: "Loading",
      "zh-CN": "正在加载",
    },
    noMatch: {
      description: "Stands there when nothing was found.",
      en: "Nothing found for “{text}”.",
      "zh-CN": "没有找到“{text}”。",
    },
    nothing: {
      description: "Stands there when there are no entries at all.",
      en: "There is nothing to find here.",
      "zh-CN": "这里没有可以查找的内容。",
    },
    rest: {
      description: "Stands under the entries when more were found than are shown.",
      en: "The first {shown} of {count}. Type more to find the others.",
      "zh-CN": "共 {count} 条，显示前 {shown} 条。继续输入可缩小范围。",
    },
    move: { description: "What the arrows do.", en: "Move", "zh-CN": "移动" },
    take: { description: "What Enter does.", en: "Open or do", "zh-CN": "打开或执行" },
    leave: { description: "What Escape does.", en: "Close", "zh-CN": "关闭" },
  },
} as const satisfies ComponentDefinition;

export interface CommandPaletteProps extends PropsOf<typeof commandPalette> {}
