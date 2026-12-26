import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const emptyState = {
  name: "EmptyState",
  summary: "Says why there is nothing to show and what to do about it.",
  props: {
    reason: {
      type: "enum",
      required: true,
      values: {
        "nothing-yet": "There is none so far. Say what it is for, and offer the first step.",
        "no-match": "There are some, and none fits what was searched for. Offer to clear it.",
        "no-access":
          "There may be some, and this person may not see them. Say who can give access.",
        "not-found": "The address leads to nothing, or to something that was deleted.",
        failed: "It could not be loaded. Say what went wrong, and offer to try again.",
      },
      description: "Why there is nothing. It decides the icon and how urgently it is read out.",
    },
    title: {
      type: "text",
      required: true,
      description: "What is so, in a few words with the name of the thing: “No machines yet”.",
    },
    description: {
      type: "node",
      description: "What it means and what to do, in one or two sentences. May contain a `Link`.",
    },
    icon: {
      type: "icon",
      description:
        "The thing that is missing, such as `machine`. Without this, an icon for the reason.",
    },
    actions: {
      type: "node",
      description: "The one or two steps that help: `Button`.",
    },
    onRetry: {
      type: "event",
      description:
        "Called when a person wants to try again. Without this it has no button for that. For the reason `failed`.",
    },
    busy: {
      type: "boolean",
      description: "It is being tried again. The button for that keeps the focus.",
    },
  },
  parts: {
    root: { description: "Takes the place of the content." },
    mark: { description: "Holds the icon." },
    title: { description: "Holds the title." },
    description: { description: "Holds the description.", when: { description: true } },
    actions: {
      description: "Holds the buttons, the one that tries again first.",
      when: [{ actions: true }, { onRetry: true }],
    },
  },
  states: {
    alone: {
      description:
        "It is all that a page without a head shows. Its title is that of the page and stands where the title of a page stands.",
      when: "it stands in a `Page` without a `header`, under no other title",
    },
    busy: {
      shownBy: "The button to try again says it.",
      description: "It is being tried again.",
      when: { busy: true },
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    retry: {
      description: "The button that tries again.",
      en: "Try again",
      "zh-CN": "重试",
    },
  },
} as const satisfies ComponentDefinition;

export interface EmptyStateProps extends PropsOf<typeof emptyState> {}
