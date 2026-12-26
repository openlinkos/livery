import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { noticeMessages } from "../../shared/status-messages.ts";
import { vocabulary } from "../../vocabulary.ts";

export const callout = {
  name: "Callout",
  summary: "Says something important in its place on the page.",
  props: {
    status: {
      type: "enum",
      values: vocabulary.status.values,
      default: "info",
      description: "How things stand. It decides the icon and how urgently it is read out.",
    },
    title: {
      type: "text",
      description:
        "What it is about, in a few words. Leave it out when the content is one sentence.",
    },
    children: {
      type: "node",
      required: true,
      description: "The main content: what is so, and what to do about it. May contain a `Link`.",
    },
    actions: {
      type: "node",
      description: "One or two buttons that deal with it: `Button`.",
    },
    onRemove: {
      type: "event",
      description:
        "Called when a person closes it. Without this it has no button for that. The project then leaves it out and remembers it.",
    },
  },
  parts: {
    root: { description: "The box around it." },
    mark: { description: "Holds the icon of the status." },
    title: { description: "Holds the title.", when: { title: true } },
    content: { description: "Holds the content." },
    actions: { description: "Holds the buttons.", when: { actions: true } },
    close: { description: "Holds the button that closes it.", when: { onRemove: true } },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    neutral: { description: "Read before the content.", en: "Note", "zh-CN": "说明" },
    ...noticeMessages,
    close: { description: "The name of the button that closes it.", en: "Close", "zh-CN": "关闭" },
  },
} as const satisfies ComponentDefinition;

export interface CalloutProps extends PropsOf<typeof callout> {}
