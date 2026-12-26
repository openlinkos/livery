import type { Ref } from "react";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";

const sizeType = "{ readonly columns: number; readonly rows: number }";

export const terminal = {
  name: "Terminal",
  summary: "A terminal, live or replayed.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "What it is connected to: “Shell on web-01”. It is spoken, not shown.",
    },
    output: {
      type: "typed",
      typescript: `(write: (data: string | Uint8Array | ${sizeType}) => Promise<void>, size: () => ${sizeType}) => (() => void) | Promise<unknown> | void`,
      description:
        "For a live terminal: called once, when it is ready. Give what the program writes to `write`, as it comes, and return a function that stops that, also from an `async` function. `size` gives the size at that moment: tell it to the program as soon as the connection is there. The promise is kept when the data is drawn: wait for it when a program writes faster than that. In a terminal with a `fixedSize`, `write` takes the next one as well, in its turn.",
    },
    onInput: {
      type: "event",
      gives: "string",
      description:
        "For a live terminal: called with what a person types or pastes, as the program expects it. Required unless `readOnly`.",
    },
    onResize: {
      type: "event",
      gives: { typescript: sizeType },
      description:
        "For a live terminal: called with the size when it is ready, before `output`, and whenever it changes. Tell the program, or its lines break at the wrong places. Not with `fixedSize`: then nobody has to be told.",
    },
    fixedSize: {
      type: "record",
      description:
        "For a live terminal that has the size of somebody else, such as a session that a colleague shares. Its letters get smaller until the lines fit, as in a recording. Left out, it has as many columns and rows as there is room for.",
      fields: {
        columns: { type: "number", required: true, description: "How many letters are in a line." },
        rows: { type: "number", required: true, description: "How many lines are on the screen." },
      },
    },
    readOnly: {
      type: "boolean",
      description: "For a live terminal: people can read, scroll and copy, and never type.",
    },
    busy: {
      type: "boolean",
      description:
        "For a live terminal: the connection is on its way. Nobody can type until it is there.",
    },
    error: {
      type: "text",
      description:
        "For a live terminal: why there is no connection, or no more. What was written stays, and nobody can type.",
    },
    onRetry: {
      type: "event",
      description: "For a live terminal: called when a person wants to connect again.",
    },
    recording: {
      type: "typed",
      typescript: `string | { readonly columns: number; readonly rows: number; readonly events: readonly (readonly [seconds: number, data: string | ${sizeType}])[] }`,
      description:
        "What was written to a terminal before, to be replayed: the text of an asciicast file, version 2 or 3, or the same as data. The data are its size, and with the seconds since the start each piece of output and each size that it had later.",
    },
    position: {
      type: "number",
      controlled: true,
      description:
        "For a recording: where one is in it, in seconds since its start, when the project keeps it. Another one leads there, whether it is being played or not.",
    },
    defaultPosition: {
      type: "number",
      description:
        "For a recording: where it begins, such as at the command that an address names, when the component keeps it. Left out, at the start.",
    },
    onPositionChange: {
      type: "event",
      gives: "number",
      description:
        "For a recording: called with where one is, in seconds since its start: when a person goes elsewhere, and a few times in a second while it is played.",
    },
    moments: {
      type: "items",
      part: "moment",
      description:
        "For a recording: the places worth going to, in their order, such as the commands that were given. The one that is being played is marked. Picking one plays from there. Left out, the marks that an asciicast file has, with their time where they have no words.",
      fields: {
        id: { type: "string", required: true, description: "Unique in the list." },
        position: {
          type: "number",
          required: true,
          description: "Where it is in the recording, in seconds since its start.",
        },
        label: {
          type: "text",
          required: true,
          description: "What a person looks for: the command as it was given.",
        },
      },
    },
    idleLimit: {
      type: "number",
      description:
        "For a recording: the longest time in seconds that nothing happens while it is played, such as `2`. What took longer is played faster, and the times that people read stay the real ones. Left out, what the file says, and otherwise all of it.",
    },
  },
  parts: {
    root: {
      description: "The terminal with what belongs to it.",
      choices: {
        palette: {
          dark: "Light letters on a dark ground, on a light page as well.",
          light: "Dark letters on a light ground, on a dark page as well.",
          "soft-dark": "As `dark`, with less difference between the letters and the ground.",
          "soft-light": "As `light`, with less difference between the letters and the ground.",
          contrast: "As much difference as there can be, for every colour.",
        },
        font: {
          system: "The font that the computer of the person has for this.",
          legible: "One whose letters cannot be taken for each other: 0 and O, 1, l and I.",
          narrow: "One with narrow letters, so that more of them are in a line.",
        },
      },
    },
    problem: {
      description:
        "Holds the `Callout` that says why there is no connection, or that a recording cannot be read.",
      when: { error: true },
    },
    notice: { description: "Says that the connection is on its way.", when: { busy: true } },
    screen: {
      description:
        "The ground that the terminal is drawn on. Its font is the one of the terminal. It shows the focus of what is typed.",
      interactive: "focus",
      choices: {
        fit: {
          lines: "It has as many columns and rows as there is room for.",
          letters: "Its size is given. The letters get smaller until the lines fit.",
        },
      },
    },
    input: {
      description: "Takes what is typed.",
      unseen: true,
      in: "screen",
      when: "always, once the terminal has started",
    },
    slider: {
      description: "Shows where one is in the lines that have scrolled out, and moves there.",
      mayHide: "nothing has scrolled out, or the pointer is elsewhere",
      in: "screen",
      when: "always, once the terminal has started",
    },
    match: {
      description:
        "Lies over words that a person is looking for. The letters are drawn under it, so they have to be read through it.",
      in: "screen",
      many: "in view",
      when: "a person finds something",
    },
    tools: {
      description:
        "The line under the screen. In a live terminal it is always there and always as high, because its height is taken from the screen.",
      when: "it is a live terminal, or a person is finding something",
    },
    hint: {
      description: "Says how to get out of the terminal with the keyboard.",
      in: "tools",
      mayHide: "a person is finding something, in the same place",
      when: { readOnly: false, recording: false },
    },
    find: {
      description: "Holds the `SearchInput` for the words that a person looks for.",
      in: "tools",
      when: "a person has asked for it",
    },
    found: {
      description:
        "Says how often the words were found, and which of the places is marked. The buttons to the one before and to the next stand beside it.",
      in: "tools",
      when: "a person is looking for some words",
    },
    player: { description: "The controls of a recording.", when: { recording: true } },
    bar: {
      description: "The length of the recording, with its moments on it.",
      in: "player",
      when: { recording: true },
    },
    seek: {
      description: "Goes to another place in the recording.",
      in: "bar",
      interactive: "focus",
      when: { recording: true },
    },
    moment: {
      description:
        "Marks the place of one of the `moments`. Some that stand too close are left out.",
      in: "bar",
      many: true,
      when: "the recording has `moments`, or marks in its file",
    },
    time: {
      description: "Says where one is in the recording, and how long it is.",
      in: "player",
      when: { recording: true },
    },
    moments: {
      description:
        "Holds the `Combobox` that says which of the `moments` is being played, and leads to another.",
      in: "player",
      when: "the recording has `moments`, or marks in its file",
    },
  },
  states: {
    busy: { shownBy: "notice", description: "The connection is on its way.", when: { busy: true } },
    readonly: { shownBy: "hint", description: "Nobody can type.", when: { readOnly: true } },
    highlighted: {
      description: "It is the one that was found last.",
      on: "match",
      when: "a person finds something",
    },
    current: {
      description: "It is being played.",
      on: "moment",
      when: "the recording is at that moment or after it, and before the next",
    },
  },
  variables: {
    textSize: {
      description:
        "How large a person wants the letters of terminals, from 10 to 24 pixels, as `rem`. Not there when it is left to the style.",
      on: "root",
    },
    share: {
      description: "How much of the recording is before the moment, from 0 to 1.",
      on: "moment",
    },
  },
  leftToRight: true,
  ref: {
    part: "root",
    element: "HTMLDivElement",
    functions: {
      focus: {
        description:
          "gives the keyboard to the terminal, also when it is called while the terminal still starts.",
        typescript: "() => void",
      },
      paste: {
        description:
          "gives the program of a live terminal some text as if a person had pasted it. Nothing happens while nobody can type.",
        typescript: "(text: string) => void",
      },
      play: {
        description: "plays a recording from where one is.",
        typescript: "() => void",
      },
      pause: { description: "stops a recording.", typescript: "() => void" },
    },
  },
  messages: {
    connecting: {
      description: "The connection is on its way.",
      en: "Connecting",
      "zh-CN": "正在连接",
    },
    leave: {
      description: "How to leave with the keyboard, because the program gets the tab key.",
      en: "Press Escape, then Tab to leave the terminal.",
      "zh-CN": "按 Escape 再按 Tab 离开终端。",
    },
    tooMuch: {
      description: "Said when more is written than can be read out.",
      en: "Too much output to read out. The lines of the terminal can be read one by one.",
      "zh-CN": "输出过多，无法朗读。可以逐行阅读终端内容。",
    },
    notLoaded: {
      description: "Shown when the code of the terminal could not be loaded.",
      en: "The terminal could not be loaded. Reload the page.",
      "zh-CN": "终端加载失败，请刷新页面。",
    },
    unreadable: {
      description: "Shown when the text of a recording is not an asciicast file.",
      en: "This recording cannot be read. It is not an asciicast file of version 2 or 3.",
      "zh-CN": "无法读取这段录制：它不是第 2 版或第 3 版的 asciicast 文件。",
    },
    find: {
      description: "The button that begins to find something, and the name of its field.",
      en: "Find in the terminal",
      "zh-CN": "在终端中查找",
    },
    endFind: {
      description: "The button that ends finding.",
      en: "Stop finding",
      "zh-CN": "结束查找",
    },
    found: {
      description: "Which of the places that were found is marked.",
      en: "{current} of {count}",
      "zh-CN": "第 {current} 处，共 {count} 处",
    },
    noMatch: { description: "The words are not there.", en: "Nothing found", "zh-CN": "未找到" },
    previous: {
      description: "The button to the place found before.",
      en: "Previous match",
      "zh-CN": "上一个匹配",
    },
    next: {
      description: "The button to the place found next.",
      en: "Next match",
      "zh-CN": "下一个匹配",
    },
    play: { description: "The button that starts a recording.", en: "Play", "zh-CN": "播放" },
    pause: { description: "The button that stops a recording.", en: "Pause", "zh-CN": "暂停" },
    position: {
      description: "Name of the control that goes to another place.",
      en: "Position",
      "zh-CN": "位置",
    },
    time: {
      description: "Where one is in the recording.",
      en: "{at} of {length}",
      "zh-CN": "{at}，共 {length}",
    },
    speed: {
      description: "Name of the control that says how fast a recording is played.",
      en: "Speed",
      "zh-CN": "速度",
    },
    times: {
      description: "One of the speeds: how many times as fast as it was.",
      en: "{speed}×",
      "zh-CN": "{speed}×",
    },
    goTo: {
      description:
        "Name of the control that leads to one of the moments. It stands there before the first of them.",
      en: "Go to…",
      "zh-CN": "跳转到…",
    },
  },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof terminal>;
type Never<Keys extends string> = { readonly [Key in Keys]?: undefined };

/** A function without a `return` gives `void`. TypeScript 5 does not take that for `undefined`. */
// biome-ignore lint/suspicious/noConfusingVoidType: it stands for such a function
type Ending = (() => void) | Promise<unknown> | void;

/**
 * Connects a terminal to what a program writes. The function that it returns, if any, ends that.
 * `size` gives the size at that moment. Send it as soon as the connection is there. A terminal that
 * has the size of somebody else is given each new one through `write`.
 */
export type TerminalOutput = (
  write: (data: string | Uint8Array | TerminalSize) => Promise<void>,
  size: () => TerminalSize,
) => Ending;

export interface TerminalSize {
  readonly columns: number;
  readonly rows: number;
}

/**
 * What was written to a terminal, with the seconds since the start, and between it the sizes that it
 * had from then on.
 */
export interface TerminalRecording extends TerminalSize {
  readonly events: readonly (readonly [seconds: number, data: string | TerminalSize])[];
}

/** A place in a recording worth going to, such as a command. */
export type TerminalMoment = NonNullable<Given["moments"]>[number];

/** What a `ref` of a `Terminal` gives: its root, which can do a few things more. */
export interface TerminalElement extends HTMLDivElement {
  /** Gives a live program some text as if a person had pasted it. */
  paste(text: string): void;
  /** Plays a recording from where one is. */
  play(): void;
  /** Stops a recording. */
  pause(): void;
}

type Choices = (typeof terminal)["parts"]["root"]["choices"];

/**
 * How a person wants terminals to be, wherever they are in the product. It is given once, to
 * `LiveryProvider`, and kept with the person. What is left out is left to the style.
 */
export interface TerminalSettings {
  /** How large the letters are, in pixels: 10 to 24. */
  readonly textSize?: number | undefined;
  /**
   * `system`: the font of the computer. `legible`: one whose letters cannot be taken for each other.
   * `narrow`: one with more letters in a line.
   */
  readonly font?: keyof Choices["font"] | undefined;
  /**
   * `dark` or `light`, whatever the page is; `soft-dark` or `soft-light` with less difference between
   * letters and ground; `contrast` with as much as there can be.
   */
  readonly palette?: keyof Choices["palette"] | undefined;
  /** What a person selects is copied at once, and the right button of the mouse pastes. */
  readonly copyOnSelect?: boolean | undefined;
}

/** The smallest and the largest letters that a person can have, in pixels. */
export const terminalTextSize = { min: 10, max: 24 } as const;

type LiveProp =
  "output" | "onInput" | "onResize" | "fixedSize" | "readOnly" | "busy" | "error" | "onRetry";
type ReplayProp =
  "recording" | "position" | "defaultPosition" | "onPositionChange" | "moments" | "idleLimit";
type Input = Pick<Given, "onInput" | "readOnly">;

export type TerminalProps = Pick<Given, "label"> & {
  readonly ref?: Ref<TerminalElement> | undefined;
} & (
    | (Pick<Given, "busy" | "error" | "onRetry"> &
        Never<ReplayProp> & {
          readonly output: TerminalOutput;
        } & (
          | {
              readonly fixedSize?: undefined;
              readonly onResize?: ((size: TerminalSize) => void) | undefined;
            }
          | (Pick<Given, "fixedSize"> & Never<"onResize">)
        ) &
        (
          | (Input & { readonly onInput: NonNullable<Given["onInput"]> })
          | (Input & { readonly readOnly: true })
        ))
    | (Never<LiveProp> &
        Omit<Pick<Given, ReplayProp>, "recording"> & {
          readonly recording: string | TerminalRecording;
        })
  );
