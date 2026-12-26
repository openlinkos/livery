import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const copyButton = {
  name: "CopyButton",
  summary: "Copies a text and says that it did.",
  props: {
    text: {
      type: "typed",
      required: true,
      typescript: "string | (() => string | Promise<string>)",
      description:
        "What is copied. A function when the page does not have the text: a secret that is fetched when it is asked for. Empty when there is nothing to copy; the button is then disabled.",
    },
    label: {
      type: "text",
      required: true,
      description: "What it copies, as a verb with its object: “Copy the token”.",
    },
    emphasis: {
      type: "enum",
      values: vocabulary.emphasis.values,
      default: "quiet",
      description:
        "`quiet` beside the text that it copies: only an icon, with the label in a tip. `normal` when copying is what a person came for: with its words.",
    },
  },
  parts: {
    root: { description: "Holds the button: an `IconButton` when quiet, a `Button` otherwise." },
    problem: {
      description: "Says beside the button that the text could not be copied.",
      when: "the browser did not allow it, or the text could not be fetched",
    },
  },
  states: {
    busy: {
      description: "The text is being fetched.",
      when: "`text` is a function that has not answered yet",
    },
    copied: {
      shownBy: "The icon becomes a tick, and the words say so.",
      description: "The text was copied. Goes away after two seconds.",
      when: "the button was pressed",
    },
  },
  ownWidth: true,
  ref: { contains: ["Button", "IconButton"], element: "HTMLButtonElement" },
  messages: {
    copied: {
      description: "Spoken when the text was copied.",
      en: "Copied",
      "zh-CN": "已复制",
    },
    failed: {
      description: "Shown and spoken when it was not.",
      en: "Not copied. Try again.",
      "zh-CN": "未能复制，请重试。",
    },
  },
} as const satisfies ComponentDefinition;

export type CopyButtonProps = Omit<PropsOf<typeof copyButton>, "text"> & {
  readonly text: string | (() => string | Promise<string>);
};
