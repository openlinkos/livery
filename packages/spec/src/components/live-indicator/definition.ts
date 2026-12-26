import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const liveIndicator = {
  name: "LiveIndicator",
  summary: "Says whether a page that changes by itself still does.",
  props: {
    stale: {
      type: "boolean",
      description:
        "The connection is lost, and what is shown may be out of date. Set it after a few seconds, not for every short gap.",
    },
    busy: {
      type: "boolean",
      description: "The page is connecting, for the first time or again.",
    },
    since: {
      type: "string",
      description:
        "When the last data came, as `2026-03-01T14:02:00Z`. Shown while the page is `stale`, in the zone of the reader.",
    },
    onRetry: {
      type: "event",
      description:
        "Called when a person wants to connect again. Without this it has no button for that. Give it also when the page tries by itself.",
    },
  },
  parts: {
    root: { description: "Holds the sign and its button, in one line." },
    condition: { description: "Holds the sign and its words. Read out when they change." },
    mark: { description: "Holds the icon.", in: "condition" },
    label: { description: "Says how it is.", in: "condition" },
    time: {
      description: "Says when the last data came: words with a `Time`. Not read out by itself.",
      when: { stale: true, since: true },
    },
    actions: {
      description: "Holds the button that connects again.",
      when: { stale: true, onRetry: true },
    },
  },
  states: {
    live: {
      shownBy: "label",
      description: "The page changes by itself.",
      when: { stale: false, busy: false },
    },
    stale: {
      shownBy: "label",
      description: "What is shown may be out of date.",
      when: { stale: true },
    },
    busy: { shownBy: "label", description: "The page is connecting.", when: { busy: true } },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    live: { description: "The page changes by itself.", en: "Live", "zh-CN": "实时更新" },
    stale: {
      description: "The connection is lost.",
      en: "Not live",
      "zh-CN": "已停止更新",
    },
    connecting: { description: "The page is connecting.", en: "Connecting", "zh-CN": "正在连接" },
    since: {
      description: "Stands after the words, also while the page is connecting again.",
      en: "Last data: {time}",
      "zh-CN": "最近数据：{time}",
    },
    retry: {
      description: "The button that connects again.",
      en: "Connect again",
      "zh-CN": "重新连接",
    },
  },
} as const satisfies ComponentDefinition;

export interface LiveIndicatorProps extends PropsOf<typeof liveIndicator> {}
