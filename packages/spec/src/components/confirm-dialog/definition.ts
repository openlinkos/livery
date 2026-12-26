import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const confirmDialog = {
  name: "ConfirmDialog",
  summary: "Says what will be lost and asks whether to go on.",
  props: {
    title: {
      type: "text",
      required: true,
      description: "The question, with the name of the thing: “Delete api-gateway?”",
    },
    description: {
      type: "node",
      required: true,
      description:
        "What happens to whom, and that it cannot be undone. Read out when it opens. May contain a `Link` to a way that loses less.",
    },
    items: {
      type: "items",
      part: "entry",
      description: "What will be lost, one line for each kind of thing, with how many there are.",
      fields: {
        id: { type: "string", required: true, description: "Unique in the list." },
        label: { type: "text", required: true, description: "What is lost: “Monitors”." },
        count: { type: "number", description: "How many of it." },
      },
    },
    action: {
      type: "text",
      required: true,
      description:
        "What the button says that does it, with the verb of the title: “Delete machine”. Never “OK” or “Yes”.",
    },
    cancel: {
      type: "text",
      description:
        "What the button says that leaves everything as it is. Only where “Cancel” could be misread: “Keep the subscription”.",
    },
    phrase: {
      type: "string",
      description:
        "What a person has to type before it is done: the name of the thing. Only for what many depend on.",
    },
    error: {
      type: "text",
      description:
        "Why it did not work and what to do: “Three monitors still use it. Move them first.” Shown until it is tried again.",
    },
    onConfirm: {
      type: "event",
      required: true,
      awaited: true,
      description:
        "Called when a person confirms. If it returns a promise, the button is busy until that is settled. Then the dialog closes, or stays and says that it did not work when the promise was rejected.",
    },
    trigger: {
      type: "node",
      description:
        "The `Button` or `IconButton` that opens it. Leave it out when something else opens it, such as an entry of a `Menu`, and give `open`.",
    },
    open: {
      type: "boolean",
      controlled: true,
      description: "Whether it is open, when the project keeps it.",
    },
    defaultOpen: {
      type: "boolean",
      description: "It is open at the start, when it keeps that itself.",
    },
    onOpenChange: {
      type: "event",
      gives: "boolean",
      description: "Called when it wants to open or close, also after it was confirmed.",
    },
  },
  parts: {
    root: {
      description: "The surface above the page. There while the dialog is open.",
      family: "dialog",
    },
    scrim: { description: "Covers what is behind it, a dialog included.", in: "document" },
    title: { description: "Holds the question." },
    description: { description: "Holds the description." },
    list: {
      description: "Holds the list of what will be lost, and scrolls when there is more than fits.",
      when: { items: true },
    },
    entry: { description: "One kind of thing that will be lost.", in: "list", many: true },
    count: {
      description: "Holds how many there are.",
      in: "entry",
      many: true,
      when: "the entry has a `count`",
    },
    error: {
      description: "Says why it did not work.",
      when: "`error` is given, or the promise of `onConfirm` was rejected",
    },
    actions: { description: "Holds the two buttons, and nothing else." },
  },
  states: {
    overflowing: {
      description: "There is more in the list than fits, and it scrolls.",
      on: "list",
      when: "the list is higher than the room there is",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    cancel: {
      description: "The button that leaves everything as it is.",
      en: "Cancel",
      "zh-CN": "取消",
    },
    close: {
      description: "The same button while the work is under way, which closing does not stop.",
      en: "Close",
      "zh-CN": "关闭",
    },
    typePhrase: {
      description: "The label of the field for the phrase.",
      en: "Type “{phrase}” to confirm",
      "zh-CN": "输入“{phrase}”以确认",
    },
    wrongPhrase: {
      description: "Shown at the field when something else was typed.",
      en: "Type exactly “{phrase}”.",
      "zh-CN": "请准确输入“{phrase}”。",
    },
    failed: {
      description: "Shown when it did not work and the project does not say why.",
      en: "It did not work. Try again.",
      "zh-CN": "操作没有成功，请重试。",
    },
    discardTitle: {
      description: "Asked by a `Dialog` or a `Drawer` that is `changed` and about to close.",
      en: "Discard what you entered?",
      "zh-CN": "放弃已输入的内容？",
    },
    discardDescription: {
      description: "Under that question.",
      en: "It has not been saved.",
      "zh-CN": "这些内容还没有保存。",
    },
    discard: {
      description: "The button that discards it.",
      en: "Discard",
      "zh-CN": "放弃",
    },
    keep: {
      description: "The button that goes back to it.",
      en: "Keep editing",
      "zh-CN": "继续编辑",
    },
  },
} as const satisfies ComponentDefinition;

export interface ConfirmDialogProps extends PropsOf<typeof confirmDialog> {}
