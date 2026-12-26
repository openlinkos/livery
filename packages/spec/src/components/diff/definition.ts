import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const diff = {
  name: "Diff",
  summary: "Shows what changed between two texts.",
  props: {
    before: {
      type: "string",
      description: "The text as it was. Together with `after`, unless there is a `patch`.",
    },
    after: { type: "string", description: "The text as it is, or as it will be." },
    patch: {
      type: "string",
      description:
        "The change of one file as a unified diff, as `git diff` and `diff -u` write it, where the two texts are not at hand. In place of `before` and `after`.",
    },
    title: {
      type: "text",
      description: "What the text is: the name of the file or of the setting. It is the name too.",
    },
  },
  parts: {
    root: { description: "The two texts as one." },
    title: { description: "What the text is.", when: { title: true } },
    summary: {
      description: "Says how many lines were added and removed, or that none were.",
      when: "the change could be read",
    },
    file: {
      description: "Says that the file is new, or that it was removed.",
      in: "summary",
      when: "a `patch` says that the whole file came or went",
    },
    added: {
      description: "How many lines were added.",
      in: "summary",
      when: "a line was added",
    },
    removed: {
      description: "How many lines were removed.",
      in: "summary",
      when: "a line was removed",
    },
    problem: {
      description: "Holds the `Callout` that says that the `patch` could not be read.",
      when: "the `patch` is no unified diff of one file",
    },
    scroll: {
      description: "The ground of the lines. It takes the focus when they are too long for it.",
      when: "the texts differ",
      interactive: "focus",
    },
    line: {
      description: "A line that is the same in both, or one of a `patch` that could not be read.",
      in: "scroll",
      many: true,
      when: "there are unchanged lines near a change",
    },
    insertion: {
      description: "A line that was added.",
      in: "scroll",
      many: true,
      when: "a line was added",
    },
    deletion: {
      description: "A line that was removed.",
      in: "scroll",
      many: true,
      when: "a line was removed",
    },
    number: {
      description: "The place of the line in one text. Each line has two, and one can be empty.",
      in: "scroll",
      many: true,
      when: "the texts differ",
    },
    sign: {
      description: "Plus or minus, so that nobody has to go by the colour.",
      in: "scroll",
      many: true,
      when: "the texts differ",
    },
    text: {
      description: "The text of the line.",
      in: "scroll",
      many: true,
      when: "the texts differ",
    },
    change: {
      description: "The words that differ, where a line was changed and not replaced.",
      in: "text",
      many: true,
      when: "a line is much like the one it took the place of",
    },
    fold: {
      description: "Holds the button that shows unchanged lines far from any change.",
      in: "scroll",
      many: true,
      when: "there are more than a few unchanged lines in one place",
    },
    gap: {
      description: "Says how many lines the `patch` leaves out in this place.",
      in: "scroll",
      many: true,
      when: "a `patch` leaves lines out before a change",
    },
    section: {
      description: "What the lines after the gap belong to, such as a function.",
      in: "gap",
      many: true,
      when: "the `patch` names it",
    },
    ending: {
      description: "Says that the text ends with the line above, without a line break.",
      in: "scroll",
      many: true,
      when: "a `patch` says so",
    },
  },
  states: {
    open: { description: "Its lines are shown.", on: "fold", when: "a person presses the button" },
    overflowing: {
      description: "There are more lines than fit, and it can have the focus to scroll them.",
      on: "scroll",
      when: "the lines do not fit",
    },
  },
  variables: {
    digits: { description: "How many digits the highest number of a line has.", on: "scroll" },
  },
  leftToRight: true,
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    label: { description: "Name without a title.", en: "Changes", "zh-CN": "变更" },
    added: {
      description: "How many lines were added.",
      en: "{count} added",
      "zh-CN": "新增 {count} 行",
    },
    removed: {
      description: "How many lines were removed.",
      en: "{count} removed",
      "zh-CN": "删除 {count} 行",
    },
    same: { description: "The texts are the same.", en: "No difference", "zh-CN": "没有差异" },
    lineAdded: {
      description: "Said before a line that was added.",
      en: "Added:",
      "zh-CN": "新增：",
    },
    lineRemoved: {
      description: "Said before a line that was removed.",
      en: "Removed:",
      "zh-CN": "删除：",
    },
    unchanged: {
      description: "The button that shows and hides lines that are the same.",
      en: "Unchanged lines: {count}",
      "zh-CN": "未变更的行：{count}",
    },
    created: { description: "The whole file is new.", en: "New file", "zh-CN": "新文件" },
    deleted: {
      description: "The whole file was removed.",
      en: "Removed file",
      "zh-CN": "已删除的文件",
    },
    binary: {
      description: "The file is a picture, an archive or another file without lines.",
      en: "Not a text, so there are no lines to compare",
      "zh-CN": "不是文本文件，没有可比较的行",
    },
    skipped: {
      description: "Stands where a patch leaves lines out.",
      en: "Lines left out: {count}",
      "zh-CN": "省略的行：{count}",
    },
    ending: {
      description: "Stands under a last line without a line break.",
      en: "No line break at the end",
      "zh-CN": "末尾没有换行符",
    },
    unreadable: {
      description: "Stands above a patch that could not be read.",
      en: "This change could not be read. It stands here as it came.",
      "zh-CN": "无法解析此变更，以下为原始内容。",
    },
  },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof diff>;

/** Both texts in full, or what changed between them as a patch. */
export type DiffProps = Omit<Given, "before" | "after" | "patch"> &
  (
    | { readonly before: string; readonly after: string; readonly patch?: undefined }
    | { readonly patch: string; readonly before?: undefined; readonly after?: undefined }
  );
