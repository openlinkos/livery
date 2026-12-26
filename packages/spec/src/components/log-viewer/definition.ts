import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const logViewer = {
  name: "LogViewer",
  summary: "Shows thousands of lines that keep coming, and follows the end.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "Whose lines they are: “Log of api-gateway”. It is spoken, not shown.",
    },
    lines: {
      type: "items",
      part: "line",
      required: true,
      description:
        "The lines, the oldest first. New ones go to the end. Those at the start may be dropped to save memory, and what a person reads stays in place.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "Stays with the line, also when others come before it or are dropped.",
        },
        text: {
          type: "string",
          required: true,
          description:
            "What it says. Codes for colours in a terminal are taken out. It may have line breaks.",
        },
        at: {
          type: "string",
          description: "When it was written, as an ISO 8601 date with time.",
        },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          default: "neutral",
          description: "How bad it is: an error is `danger`.",
        },
        source: { type: "string", description: "What wrote it, when several do." },
      },
    },
    live: {
      type: "boolean",
      description:
        "More lines are coming. It starts at the end and follows it until a person scrolls away. Without this it opens where `startAt` says.",
    },
    startAt: {
      type: "enum",
      values: {
        first: "At the first line: what came first is the reason for the rest.",
        last: "At the last line: a run that has ended, where the failure is.",
      },
      default: "first",
      description: "Where it opens when it is not `live`.",
    },
    onLoadMore: {
      type: "event",
      description:
        "Called when the first line comes into view and there may be earlier ones. Put them before the others. Leave it out when there are none.",
    },
    busy: {
      type: "boolean",
      description: "The first lines are on their way, or earlier ones.",
    },
    error: {
      type: "text",
      description: "Why there are no lines, or no new ones. The lines that are there stay.",
    },
    onRetry: {
      type: "event",
      description: "Called when a person wants to try again after an error.",
    },
    empty: { type: "node", description: "Says why there is nothing, when there is nothing." },
    actions: {
      type: "node",
      description: "Buttons that belong to the log, such as one that saves it as a file.",
    },
  },
  parts: {
    root: { description: "The log with its tools." },
    tools: { description: "The line above the lines." },
    find: {
      description: "Holds the field to find something in the lines.",
      in: "tools",
    },
    found: {
      description: "Says how many lines were found, and holds the buttons from one to the next.",
      in: "tools",
      when: "a person types something to find",
    },
    actions: {
      description: "Holds the button that copies, and what the project adds.",
      in: "tools",
    },
    problem: {
      description:
        "Says that something went wrong: a `Callout` above the lines, or an `EmptyState` in their place.",
      when: { error: true },
    },
    scroll: { description: "Holds the lines and scrolls.", interactive: "focus" },
    earlier: {
      description: "Says that earlier lines are on their way.",
      in: "scroll",
      when: { busy: true, lines: true },
    },
    line: { description: "One line.", in: "scroll", many: "in view", when: { lines: true } },
    mark: {
      description: "Says by its form how bad the line is.",
      in: "line",
      many: true,
      when: "the line has a `status` other than `neutral`",
    },
    time: {
      description: "When it was written, to the thousandth of a second.",
      in: "line",
      many: true,
      when: "the line has an `at`",
    },
    source: {
      description: "What wrote it.",
      in: "line",
      many: true,
      when: "the line has a `source`",
    },
    text: { description: "What it says.", in: "line", many: true, when: { lines: true } },
    match: {
      description: "A piece of the text that a person is looking for.",
      in: "text",
      many: true,
      when: "a person finds something",
    },
    loading: {
      description: "Holds the `Skeleton` while the first lines are loaded.",
      in: "scroll",
      when: { busy: true, lines: false, error: false },
    },
    jump: {
      description: "Holds the button that leads to the end. It lies over the last lines.",
      when: "a person is not at the end",
    },
  },
  states: {
    live: { description: "More lines are coming.", when: { live: true } },
    highlighted: {
      description: "It is the line that was found last.",
      on: "line",
      when: "a person finds something",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    find: {
      description: "Name of the field to find something.",
      en: "Find in the lines",
      "zh-CN": "在日志中查找",
    },
    found: {
      description: "Which of the lines that were found is marked.",
      en: "{current} of {count} lines",
      "zh-CN": "第 {current} 行，共 {count} 行匹配",
    },
    noMatch: { description: "No line was found.", en: "Nothing found", "zh-CN": "未找到" },
    previous: {
      description: "The button to the line found before.",
      en: "Previous match",
      "zh-CN": "上一个匹配",
    },
    next: {
      description: "The button to the line found next.",
      en: "Next match",
      "zh-CN": "下一个匹配",
    },
    copy: {
      description: "The button that copies all lines.",
      en: "Copy all lines",
      "zh-CN": "复制全部行",
    },
    toEnd: {
      description: "The button that leads to the end.",
      en: "Go to the end",
      "zh-CN": "跳到末尾",
    },
    newLines: {
      description: "The same button, when lines have come that a person has not seen.",
      en: "New lines: {count}",
      "zh-CN": "新增 {count} 行",
    },
    earlier: {
      description: "Earlier lines are on their way.",
      en: "Loading earlier lines",
      "zh-CN": "正在加载更早的日志",
    },
    loading: {
      description: "Said while the first lines are on their way.",
      en: "Loading",
      "zh-CN": "正在加载",
    },
    nothing: { description: "There are no lines.", en: "No lines yet", "zh-CN": "暂无日志" },
    info: { description: "Said before a line with the status info.", en: "Info", "zh-CN": "信息" },
    success: {
      description: "Said before a line with the status success.",
      en: "Success",
      "zh-CN": "成功",
    },
    warning: {
      description: "Said before a line with the status warning.",
      en: "Warning",
      "zh-CN": "警告",
    },
    danger: {
      description: "Said before a line with the status danger.",
      en: "Error",
      "zh-CN": "错误",
    },
  },
} as const satisfies ComponentDefinition;

export interface LogViewerProps extends PropsOf<typeof logViewer> {}

/** One line of a log. */
export type LogLine = LogViewerProps["lines"][number];
