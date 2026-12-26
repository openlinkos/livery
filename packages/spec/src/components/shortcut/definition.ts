import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const shortcut = {
  name: "Shortcut",
  summary: "Shows the keys that do something, as they are called on this computer.",
  props: {
    keys: {
      type: "string",
      required: true,
      description:
        "The keys, joined by `+` when pressed together: `mod+k`. A space between those pressed one after the other: `g m`. `mod` is the command key on a Mac and Ctrl elsewhere. Others by name: `ctrl` `alt` `shift` `enter` `escape` `tab` `space` `backspace` `delete` `up` `down` `left` `right` `home` `end` `page-up` `page-down` `plus`, `f1` to `f12`. Every other key is the character on it.",
    },
  },
  parts: {
    root: { description: "All the keys." },
    key: { description: "One key.", many: true },
    between: {
      description: "Stands between keys that are pressed one after the other.",
      many: true,
      when: "`keys` has a space in it",
    },
  },
  states: {},
  ownWidth: true,
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    between: {
      description: "Between keys pressed one after the other.",
      en: "then",
      "zh-CN": "然后",
    },
    command: { description: "The command key. Spoken.", en: "Command", "zh-CN": "Command" },
    control: {
      description: "The control key of a Mac. Spoken.",
      en: "Control",
      "zh-CN": "Control",
    },
    option: { description: "The option key of a Mac. Spoken.", en: "Option", "zh-CN": "Option" },
    ctrl: { description: "The control key elsewhere.", en: "Ctrl", "zh-CN": "Ctrl" },
    alt: { description: "The alt key.", en: "Alt", "zh-CN": "Alt" },
    shift: { description: "The shift key.", en: "Shift", "zh-CN": "Shift" },
    enter: { description: "The enter key.", en: "Enter", "zh-CN": "Enter" },
    escape: { description: "The escape key.", en: "Esc", "zh-CN": "Esc" },
    tab: { description: "The tab key.", en: "Tab", "zh-CN": "Tab" },
    space: { description: "The space bar.", en: "Space", "zh-CN": "空格" },
    backspace: { description: "The backspace key.", en: "Backspace", "zh-CN": "退格" },
    delete: { description: "The delete key.", en: "Delete", "zh-CN": "Delete" },
    up: { description: "An arrow key. Spoken.", en: "Up arrow", "zh-CN": "上箭头" },
    down: { description: "An arrow key. Spoken.", en: "Down arrow", "zh-CN": "下箭头" },
    left: { description: "An arrow key. Spoken.", en: "Left arrow", "zh-CN": "左箭头" },
    right: { description: "An arrow key. Spoken.", en: "Right arrow", "zh-CN": "右箭头" },
    home: { description: "The home key.", en: "Home", "zh-CN": "Home" },
    end: { description: "The end key.", en: "End", "zh-CN": "End" },
    pageUp: { description: "The page up key.", en: "Page Up", "zh-CN": "Page Up" },
    pageDown: { description: "The page down key.", en: "Page Down", "zh-CN": "Page Down" },
    plus: { description: "The plus key. Spoken.", en: "Plus", "zh-CN": "加号" },
  },
} as const satisfies ComponentDefinition;

export interface ShortcutProps extends PropsOf<typeof shortcut> {}
