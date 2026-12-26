import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { noticeMessages } from "../../shared/status-messages.ts";
import { vocabulary } from "../../vocabulary.ts";

const { neutral: _, ...noticeStatus } = vocabulary.status.values;

export const toasts = {
  name: "Toasts",
  summary: "Says that something was done, and offers to undo it.",
  props: {},
  parts: {
    root: {
      description:
        "The place at the edge of the window where the messages appear, the newest first. Always there, and empty most of the time.",
    },
    toast: {
      description: "One message.",
      many: true,
      family: "overlay",
      interactive: "focus",
      choices: { status: noticeStatus },
    },
    mark: { description: "Holds the icon of the status.", in: "toast", many: true },
    title: { description: "Says what was done.", in: "toast", many: true },
    description: {
      description: "Says what follows from it.",
      in: "toast",
      many: true,
      when: "the message has a `description`",
    },
    actions: {
      description: "Holds the button that takes it back.",
      in: "toast",
      many: true,
      when: "the message has an `action`",
    },
    close: { description: "Holds the button that closes it.", in: "toast", many: true },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    region: {
      description: "The name of the place where the messages appear.",
      en: "Notifications",
      "zh-CN": "通知",
    },
    close: {
      description: "The name of the button that closes a message.",
      en: "Close",
      "zh-CN": "关闭",
    },
    ...noticeMessages,
  },
  functions: {
    toast: {
      description:
        "Shows a message, from anywhere in the project. It disappears after 5 seconds, or 10 with an `action`. With the status `warning` or `danger` it stays until it is closed. Time stands still while a person points at it, has the focus in it, or looks at another window. The same message again replaces the one that is there. When there are three, a fourth closes the oldest.",
      typescript:
        '(message: { title: string; description?: string; status?: "success" | "info" | "warning" | "danger"; action?: { label: string; onPress: () => void } }) => void',
    },
  },
} as const satisfies ComponentDefinition;

export interface ToastsProps extends PropsOf<typeof toasts> {}

/** What the function `toast` takes. */
export interface ToastMessage {
  /** What was done: “api-gateway archived”. */
  readonly title: string;
  /** What follows from it, in one sentence. */
  readonly description?: string | undefined;
  /** How it went. `success` when left out. */
  readonly status?: "success" | "info" | "warning" | "danger" | undefined;
  /** Takes back what was done. The message closes when it is pressed. */
  readonly action?: { readonly label: string; readonly onPress: () => void } | undefined;
}

export interface ToastsFunctions {
  readonly toast: (message: ToastMessage) => void;
}
