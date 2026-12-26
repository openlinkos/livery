import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const code = {
  name: "Code",
  summary: "Something a machine wrote, in a line: an ID, a version, a command.",
  props: {
    children: {
      type: "string",
      required: true,
      description:
        "The text, exactly as the machine wrote it. One string, so put pieces together first.",
    },
    copy: {
      type: "boolean",
      description:
        "Has a button that copies the text. For what people paste somewhere else: an address, a key, a command.",
    },
  },
  parts: {
    root: { description: "The text and the button." },
    text: { description: "Holds the text." },
  },
  states: {},
  ownWidth: true,
  ref: { part: "root", element: "HTMLSpanElement" },
  messages: {
    copy: {
      description: "The name of the button. A long text is shortened.",
      en: "Copy {text}",
      "zh-CN": "复制 {text}",
    },
  },
} as const satisfies ComponentDefinition;

export interface CodeProps extends PropsOf<typeof code> {}
