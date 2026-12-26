import type { MessageDefinition } from "../definition.ts";

/** What a message is, read before it: a `Callout`, a toast. */
export const noticeMessages = {
  info: {
    description: "Read before the words, with the status info.",
    en: "Note",
    "zh-CN": "提示",
  },
  success: { description: "The same with success.", en: "Done", "zh-CN": "完成" },
  warning: { description: "The same with warning.", en: "Warning", "zh-CN": "警告" },
  danger: { description: "The same with danger.", en: "Problem", "zh-CN": "问题" },
} as const satisfies Record<string, MessageDefinition>;

/** In what condition a thing is, for components that show it with a colour and a mark. */
export const statusMessages = {
  neutral: { description: "The status neutral, in words.", en: "Not judged", "zh-CN": "未评估" },
  info: { description: "The status info.", en: "Note", "zh-CN": "提示" },
  success: { description: "The status success.", en: "Good", "zh-CN": "正常" },
  warning: { description: "The status warning.", en: "Needs attention", "zh-CN": "需要关注" },
  danger: { description: "The status danger.", en: "Problem", "zh-CN": "异常" },
} as const satisfies Record<string, MessageDefinition>;
