import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const saveBar = {
  name: "SaveBar",
  summary: "Says what was changed and not saved, and saves or discards it.",
  props: {
    items: {
      type: "items",
      required: true,
      part: "entry",
      description:
        "What was changed and is not saved, in the order of the page. The bar is there as long as this is not empty.",
      fields: {
        id: { type: "string", required: true, description: "Tells the changes apart." },
        label: {
          type: "text",
          required: true,
          description: "What was changed: the label of the field.",
        },
        before: {
          type: "text",
          description:
            "What it was, for short values. Leave it out for long ones, and for secrets always.",
        },
        after: { type: "text", description: "What it will be." },
      },
    },
    action: {
      type: "text",
      description:
        "The words of the button that saves. Only when saving does more than that: “Save and restart”.",
    },
    onSave: {
      type: "event",
      description:
        "Called when a person saves. Without this the button sends the form that the bar stands in.",
    },
    onDiscard: {
      type: "event",
      description: "Called when a person discards. The project puts back what was saved last.",
    },
    busy: {
      type: "boolean",
      description: "The changes are being saved. They cannot be discarded meanwhile.",
    },
    error: {
      type: "text",
      description:
        "Why saving failed, and what to do about it. What concerns one field is the `error` of its `Field`.",
    },
  },
  parts: {
    root: {
      description: "The bar, at the lower edge of what scrolls, or under the content.",
      when: { items: true },
    },
    title: { description: "Says how many changes are not saved, or that they are being saved." },
    list: { description: "The list of the first three changes." },
    entry: {
      description: "One change, on one line. What does not fit is cut off.",
      in: "list",
      many: true,
    },
    label: { description: "What was changed.", in: "entry", many: true },
    before: {
      description: "What it was.",
      in: "entry",
      many: true,
      when: "the entry has a `before`",
    },
    arrow: {
      description: "Leads from what it was to what it will be.",
      in: "entry",
      many: true,
      when: "the entry has a `before` and an `after`",
    },
    after: {
      description: "What it will be.",
      in: "entry",
      many: true,
      when: "the entry has an `after`",
    },
    rest: {
      description: "Says how many others there are.",
      in: "list",
      when: "there are more than three changes",
    },
    error: { description: "Why saving failed.", when: { error: true } },
    actions: { description: "Holds the two buttons." },
  },
  states: {
    busy: { description: "The changes are being saved.", when: { busy: true } },
  },
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    changed: {
      description: "The title of the bar.",
      en: "Changes not saved: {count}",
      "zh-CN": "未保存的更改：{count} 项",
    },
    saving: {
      description: "The title while the changes are being saved.",
      en: "Saving the changes",
      "zh-CN": "正在保存更改",
    },
    there: {
      description: "Read out when the bar appears.",
      en: "There are changes that are not saved.",
      "zh-CN": "有尚未保存的更改。",
    },
    becomes: {
      description: "Read in place of the arrow between what it was and what it will be.",
      en: "becomes",
      "zh-CN": "改为",
    },
    none: {
      description: "In place of a value that is empty.",
      en: "empty",
      "zh-CN": "空",
    },
    rest: {
      description: "Stands after the first three changes.",
      en: "{count} more",
      "zh-CN": "另有 {count} 项",
    },
    save: { description: "The button that saves.", en: "Save changes", "zh-CN": "保存更改" },
    discard: { description: "The button that discards.", en: "Discard", "zh-CN": "放弃更改" },
  },
} as const satisfies ComponentDefinition;

export interface SaveBarProps extends PropsOf<typeof saveBar> {}
