import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const codeBlock = {
  name: "CodeBlock",
  summary: "Shows a command or a file to read and copy.",
  props: {
    code: {
      type: "string",
      required: true,
      description:
        "The text, as it is to be copied. A command stands here without the sign that a shell puts before it.",
    },
    kind: {
      type: "enum",
      values: {
        command:
          "To be run in a shell. It wraps, and the last line break is not copied, so that pasting it does not run it.",
        file: "To be read or put into a file. Lines have numbers and do not wrap.",
      },
      default: "file",
      description: "What people do with it.",
    },
    title: {
      type: "text",
      description:
        "What it is: the name of the file, or what the command is for. It is the name of the block too.",
    },
  },
  parts: {
    root: { description: "The block." },
    title: { description: "What it is.", when: { title: true } },
    copy: {
      description: "Holds the button that copies.",
    },
    scroll: {
      description:
        "The ground of the text. Scrolls when the text does not fit, and takes the focus then.",
      interactive: "focus",
    },
    prompt: {
      description: "The sign of a shell. It is not selected and not copied.",
      in: "scroll",
      when: { kind: "command" },
    },
    code: { description: "The text.", in: "scroll" },
    line: {
      description: "One line. The style gives it its number.",
      in: "code",
      many: true,
      when: { kind: "file" },
    },
  },
  states: {
    overflowing: {
      description: "There is more text than fits, and it can have the focus to scroll it.",
      on: "scroll",
      when: "the text does not fit",
    },
  },
  variables: {
    digits: { description: "How many digits the number of the last line has.", on: "code" },
  },
  leftToRight: true,
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    command: { description: "Name of a command without a title.", en: "Command", "zh-CN": "命令" },
    file: { description: "Name of a file without a title.", en: "Code", "zh-CN": "代码" },
    copy: { description: "The button that copies.", en: "Copy", "zh-CN": "复制" },
  },
} as const satisfies ComponentDefinition;

export interface CodeBlockProps extends PropsOf<typeof codeBlock> {}
