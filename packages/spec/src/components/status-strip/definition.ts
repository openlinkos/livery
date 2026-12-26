import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { statusMessages } from "../../shared/status-messages.ts";
import { vocabulary } from "../../vocabulary.ts";

const hovering = "a person points at an interval, or moves through them with the keyboard";

export const statusStrip = {
  name: "StatusStrip",
  summary: "The condition of something over time, one tick for each interval.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What it shows, as a noun, with the object in a row: “Uptime of api-gateway”. It is spoken, not shown.",
    },
    items: {
      type: "items",
      required: true,
      part: "tick",
      description:
        "The intervals, the oldest first. Leave out none in the middle: one that is not known is `neutral`.",
      fields: {
        id: { type: "string", required: true, description: "Unique in the list." },
        start: {
          type: "string",
          required: true,
          description: "The moment at which the interval begins, or the day: “2026-03-01”.",
        },
        status: {
          type: "enum",
          required: true,
          values: vocabulary.status.values,
          description: "The condition in this interval. The worst one, when it changed.",
        },
        label: {
          type: "text",
          description: "What there is to say about it beside its status: “down for 11 minutes”.",
        },
      },
    },
    slots: {
      type: "number",
      description:
        "How many intervals the strip stands for, when not all of them have been measured yet: 90 for 90 days. The missing ones stay empty at the start, so that strips under each other line up.",
    },
    empty: {
      type: "node",
      description:
        "Says why there is nothing to show, when there is nothing: “The first check runs in a minute.” One line, because a strip is no higher. Left out, “No data yet”.",
    },
    busy: {
      type: "boolean",
      description:
        "The intervals are being loaded. Keep giving the old ones until the new ones are there.",
    },
    stale: { type: "boolean", description: "The last interval may be out of date." },
  },
  parts: {
    root: { description: "The strip with its scale of time. A group named by the label." },
    plot: {
      description:
        "Holds the ticks, all as wide as each other. Takes the focus, and reads one interval after the other.",
      interactive: "focus",
      when: "there is an interval",
    },
    gap: {
      description: "The place of an interval that has not been measured yet.",
      in: "plot",
      many: true,
      when: "`slots` is more than there are intervals",
    },
    tick: {
      description:
        "One interval. In a narrow strip it stands for several, with the worst status of them.",
      in: "plot",
      many: true,
    },
    cursor: {
      description: "Marks the interval that is being read.",
      in: "plot",
      when: hovering,
    },
    times: {
      description:
        "Says when the first and the last place begin. In a `Table` the head of the column says it once for all rows: “Last 30 days”.",
      family: "axis",
      when: "there is an interval, and it does not stand in a `Table`",
    },
    moment: {
      description: "One of the two moments.",
      in: "times",
      many: true,
      when: "there is an interval, and it does not stand in a `Table`",
    },
    empty: {
      description: "Says that there is nothing to show.",
      when: "there is no interval, and none is being loaded",
    },
    tooltip: {
      description: "The card with the condition at the cursor.",
      in: "document",
      family: "reading",
      when: hovering,
    },
    heading: { description: "The interval.", in: "document", when: hovering },
    reading: {
      description:
        "Its status in words, and what there is to say about it. One line for each status when it is several intervals.",
      in: "document",
      many: true,
      when: hovering,
    },
    mark: {
      description: "Shows the status.",
      in: "document",
      many: true,
      when: hovering,
    },
    value: { description: "The words for the status.", in: "document", many: true, when: hovering },
  },
  states: {
    busy: { description: "The intervals are being loaded.", when: { busy: true } },
    stale: { description: "The last interval may be out of date.", when: { stale: true } },
    empty: { description: "There is no interval.", when: "there is no interval" },
  },
  variables: {
    slots: {
      description: "How many intervals there are, with those that are missing.",
      on: "plot",
    },
    x: { description: "Where it begins, from 0 to 1 of the plot.", on: "cursor" },
    room: { description: "How wide one place is, from 0 to 1 of the plot.", on: "cursor" },
    series: { description: "The colour of the status.", on: "mark" },
  },
  leftToRight: true,
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    ...statusMessages,
    reading: {
      description: "What there is to say about an interval, or how many had this status.",
      en: "{status}: {text}",
      "zh-CN": "{status}：{text}",
    },
    gaps: {
      description: "How many intervals have not been measured.",
      en: "No data: {count}",
      "zh-CN": "无数据：{count}",
    },
    nothing: {
      description: "When there is nothing to show.",
      en: "No data yet",
      "zh-CN": "还没有数据",
    },
    stale: {
      description: "Read out with the description when it may be out of date.",
      en: "May be out of date.",
      "zh-CN": "可能已过时。",
    },
  },
} as const satisfies ComponentDefinition;

export interface StatusStripProps extends PropsOf<typeof statusStrip> {}
