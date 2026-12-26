import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";
import { identity } from "../identity/definition.ts";

const { person, agent, machine, thing } = identity.props.kind.values;

export const timeline = {
  name: "Timeline",
  summary: "Shows what happened, one entry after the other.",
  props: {
    items: {
      type: "items",
      part: "entry",
      required: true,
      description:
        "What happened, the newest first. They are shown in this order. Put the steps of one piece of work in the order in which they are done.",
      fields: {
        id: { type: "string", required: true, description: "Its ID, unique in the list." },
        label: {
          type: "text",
          required: true,
          description:
            "What happened, in the past tense: “Deployed v2.14.0”. Says it when something failed: the mark is not read.",
        },
        at: {
          type: "string",
          description:
            "When, in ISO 8601 with a time zone: `2026-03-01T14:05:00Z`, or the day. Shown in the time zone of the reader. Leave it out for a step that is still to come.",
        },
        by: {
          type: "record",
          description: "Who or what did it.",
          fields: {
            label: { type: "text", required: true, description: "The name." },
            kind: {
              type: "enum",
              values: { person, agent, machine, thing },
              default: "person",
              description: "What has this name, as in `Identity`.",
            },
            picture: { type: "string", description: "The address of a square picture." },
          },
        },
        description: {
          type: "node",
          description:
            "More about it: the reason, what changed, a `Link` to the log. Short, or in a `Collapsible`.",
        },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          description:
            "How it went. Decides the mark. Leave it out for what is neither good nor bad, so that the others stand out.",
        },
        icon: {
          type: "icon",
          description: "What kind of thing happened. Takes the place of the mark of the status.",
        },
        href: {
          type: "string",
          description: "Where to read more. The label is then a link.",
        },
        unread: { type: "boolean", description: "The person has not seen it yet." },
      },
    },
    busy: {
      type: "boolean",
      description:
        "Entries are being loaded. Without entries it keeps their place; with entries they stay.",
    },
    empty: {
      type: "node",
      description:
        "Says that there are no entries yet, when there are none: a sentence, or an `EmptyState`. Left out, “Nothing has happened yet.”",
    },
    error: {
      type: "text",
      description: "Why there are no entries, or no new ones. The entries that are there stay.",
    },
    onRetry: {
      type: "event",
      description: "Called when a person wants to try again after an error.",
    },
  },
  parts: {
    root: { description: "Holds the list, or what stands in its place." },
    problem: {
      description:
        "Says that loading failed: a `Callout` above the entries, or an `EmptyState` in their place.",
      when: { error: true },
    },
    list: { description: "The list.", when: "there are entries" },
    entry: {
      description: "One thing that happened. The marks are connected by a line.",
      in: "list",
      when: { items: true },
      many: true,
    },
    day: {
      description: "Names the day, above the first entry of it: “Today”, “Sun, Mar 1”.",
      in: "entry",
      many: true,
      when: "the entry before it happened on another day, or there is none",
    },
    mark: {
      description: "Its icon, the icon of its status, or empty: a dot.",
      in: "entry",
      many: true,
    },
    label: { description: "Holds what happened.", in: "entry", many: true },
    by: {
      description: "Holds the `Identity` of who did it.",
      in: "entry",
      many: true,
      when: "an entry has `by`",
    },
    time: {
      description: "Holds the time of day, a `Time`. The day stands above.",
      in: "entry",
      many: true,
      when: "an entry has an `at` with a time",
    },
    description: {
      description: "Holds the rest.",
      in: "entry",
      many: true,
      when: "an entry has a `description`",
    },
  },
  states: {
    busy: {
      shownBy: "A skeleton takes the place of what is not there yet.",
      description: "Entries are being loaded.",
      when: { busy: true },
    },
    unread: {
      description: "The person has not seen it yet.",
      on: "entry",
      when: "the entry is `unread`",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    unread: { description: "Spoken before an unread entry.", en: "New:", "zh-CN": "新：" },
    nothing: {
      description: "Stands there when there are no entries.",
      en: "Nothing has happened yet.",
      "zh-CN": "还没有任何记录。",
    },
  },
} as const satisfies ComponentDefinition;

export interface TimelineProps extends PropsOf<typeof timeline> {}
