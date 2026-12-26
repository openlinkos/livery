import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const fileInput = {
  name: "FileInput",
  summary: "Takes files, by dropping or by choosing, and lists them.",
  props: {
    value: {
      type: "typed",
      typescript: "readonly File[]",
      controlled: true,
      description:
        "The files that were taken, when the project keeps them. `[]` when there are none.",
    },
    defaultValue: {
      type: "typed",
      typescript: "readonly File[]",
      description: "The files at the start, when the input keeps them itself.",
    },
    onValueChange: {
      type: "event",
      gives: { typescript: "readonly File[]" },
      description:
        "Called with all files that are there now, when some were added or one was removed. Files that do not fit are never among them.",
    },
    multiple: {
      type: "boolean",
      description:
        "Several files can be there. New ones are added to those that are there already. Without it a new file takes the place of the old one.",
    },
    accept: {
      type: "strings",
      description:
        "Which files fit, by ending or by type: `.pdf`, `image/png`, `image/*`. Others are refused, with a word why. All fit when it is left out.",
    },
    maxSize: {
      type: "number",
      description: "How large one file can be, in bytes. Larger ones are refused.",
    },
    progress: {
      type: "typed",
      typescript: "ReadonlyMap<File, number>",
      description:
        "For files that are being sent while the page is open: how far each is, from 0 to 1. A file that is not in it shows nothing.",
    },
    errors: {
      type: "typed",
      typescript: "ReadonlyMap<File, string>",
      description:
        "What went wrong with single files: “The file is damaged.” What concerns all of them is the `error` of the `Field`.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    name: {
      type: "string",
      description: "Its name in the data of a form, which gets the files themselves.",
    },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
  },
  parts: {
    root: { description: "Holds the zone and what was taken." },
    zone: {
      description: "Where files are dropped. Pressing it opens the dialog of the system.",
      family: "field",
    },
    icon: { description: "Holds the icon.", in: "zone" },
    prompt: { description: "Says what can be done here.", in: "zone" },
    control: {
      description: "The control for files. It covers the zone.",
      unseen: true,
      in: "zone",
      interactive: "focus",
    },
    refused: {
      description: "Says which files were not taken, and why.",
      when: "a file did not fit",
    },
    files: { description: "The files that were taken.", when: "there are files" },
    file: { description: "One file, with a button that removes it.", in: "files", many: true },
    name: { description: "Its name.", in: "file", when: "there are files" },
    size: { description: "How large it is.", in: "file", when: "there are files" },
    progress: {
      description: "Holds the `Progress` that says how far it is.",
      in: "file",
      when: "`progress` knows the file",
    },
    error: { description: "What is wrong with it.", in: "file", when: "`errors` knows the file" },
  },
  states: {
    dropping: {
      description: "Files are held over it.",
      when: "files are held over it",
      on: "zone",
    },
    disabled: { description: "It cannot be used.", when: { disabled: true }, on: "zone" },
    required: {
      description: "A file has to be there.",
      when: "it stands in a `Field` with `required`",
      on: "zone",
    },
    invalid: {
      description: "Its files were not accepted.",
      when: "it stands in a `Field` with an `error`",
      on: "zone",
    },
  },
  ref: { part: "control", element: "HTMLInputElement" },
  messages: {
    one: {
      description: "Stands in the zone when one file can be there.",
      en: "Drop a file here, or press to choose one",
      "zh-CN": "将文件拖到此处，或点击选择",
    },
    several: {
      description: "Stands in the zone with `multiple`.",
      en: "Drop files here, or press to choose them",
      "zh-CN": "将文件拖到此处，或点击选择，可多选",
    },
    wrongType: {
      description: "A file was refused because of `accept`.",
      en: "{name} was not taken: files of this kind do not fit here.",
      "zh-CN": "未添加 {name}：不支持这种文件。",
    },
    tooLarge: {
      description: "A file was refused because of `maxSize`.",
      en: "{name} was not taken: it is larger than {size}.",
      "zh-CN": "未添加 {name}：文件大于 {size}。",
    },
    onlyOne: {
      description: "Several files were dropped where one can be there.",
      en: "Nothing was taken: only one file fits here.",
      "zh-CN": "未添加：此处只能放一个文件。",
    },
    remove: {
      description: "The name of the button that removes a file.",
      en: "Remove {name}",
      "zh-CN": "移除 {name}",
    },
    sending: {
      description: "The name of the bar that shows how far a file is sent.",
      en: "Sending {name}",
      "zh-CN": "正在上传 {name}",
    },
  },
} as const satisfies ComponentDefinition;

export type FileInputProps = Omit<
  PropsOf<typeof fileInput>,
  "value" | "defaultValue" | "onValueChange" | "progress" | "errors"
> & {
  readonly value?: readonly File[] | undefined;
  readonly defaultValue?: readonly File[] | undefined;
  readonly onValueChange?: ((files: File[]) => void) | undefined;
  readonly progress?: ReadonlyMap<File, number> | undefined;
  readonly errors?: ReadonlyMap<File, string> | undefined;
};
