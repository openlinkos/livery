import type { Clearable } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import {
  calendarMessages,
  calendarParts,
  calendarStates,
  notAvailable,
  piecesParts,
  piecesStates,
} from "../../shared/calendar.ts";
import { canBeTakenBack } from "../../shared/clearable.ts";

const open = "it is open";

export const timeRangeInput = {
  name: "TimeRangeInput",
  summary: "Takes a stretch of time, with ready choices such as the last 24 hours.",
  props: {
    value: {
      type: "string",
      nullable: true,
      controlled: true,
      description:
        "The stretch of time, when the project keeps it. A length, “PT24H”, is the time until now and moves on with it. Two moments, “2026-03-01T08:00:00Z/2026-03-02T08:00:00Z”, stay where they are, and the second is the first that no longer belongs to it. One of the two may be a length: “2026-03-01T08:00:00Z/PT1H”. All of them are written as in ISO 8601. `null` when there is none. `resolveTimeRange` makes two moments of either.",
    },
    defaultValue: {
      type: "string",
      nullable: true,
      description: "The value at the start, when the input keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: "string or null",
      description:
        "Called when a ready choice is taken or a range of one's own is applied, written like the value. With `null` when a `clearable` one is cleared.",
    },
    clearable: canBeTakenBack,
    choices: {
      type: "strings",
      description:
        "The lengths that are offered, each as the time until now. Left out, an hour, 24 hours, 7 days and 30 days: `PT1H`, `PT24H`, `P7D`, `P30D`.",
    },
    min: {
      type: "string",
      description:
        "The first moment or day that a range of one's own may have, such as the one at which the records begin.",
    },
    max: {
      type: "string",
      description: "The last moment or day that a range of one's own may have.",
    },
    placeholder: {
      type: "text",
      description:
        "What stands in it without a value. Say what that means, such as “Any time”. Left out, it asks for a choice.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    name: { type: "string", description: "Its name in the data of a form." },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
    readOnly: { type: "boolean", description: "It can be read and focused, and does not open." },
  },
  parts: {
    root: { description: "The frame.", family: "field" },
    control: {
      description: "What is pressed to open it. It fills the frame.",
      interactive: "focus",
    },
    value: {
      description: "Says the value in words: “Last 24 hours”, “Mar 1 – 7, 2026”.",
      in: "control",
      when: { value: true },
    },
    placeholder: {
      description: "Stands there without a value.",
      in: "control",
      when: { value: false },
    },
    icon: { description: "A calendar.", in: "control" },
    popup: {
      description: "Holds the ready choices and what is needed for a range of one's own.",
      in: "document",
      family: "overlay",
      when: open,
    },
    choices: {
      description: "Holds the ready choices.",
      in: "document",
      when: "it is open and has choices",
    },
    option: {
      description: "One ready choice.",
      in: "document",
      many: true,
      family: "option",
      interactive: "focus",
      when: "it is open and has choices",
    },
    own: {
      description: "Holds what is needed for a range of one's own.",
      in: "document",
      when: open,
    },
    bound: {
      description: "One of the two ends: its name and its pieces.",
      in: "document",
      many: true,
      when: open,
    },
    name: { description: "Names the end.", in: "document", many: true, when: open },
    ...piecesParts,
    ...calendarParts,
    error: {
      description: "Says what is wrong with the two ends.",
      in: "document",
      when: "a range was applied that cannot be",
    },
    actions: { description: "Holds the buttons below the calendar.", in: "document", when: open },
  },
  states: {
    disabled: [{ description: "It cannot be used.", when: { disabled: true } }, notAvailable],
    readonly: { description: "It cannot be changed.", when: { readOnly: true } },
    required: {
      description: "It has to be filled in.",
      when: "it stands in a `Field` with `required`",
    },
    invalid: {
      description: "Its value was not accepted.",
      when: "it stands in a `Field` with an `error`",
    },
    open: { description: "The choices are in view.", when: open },
    selected: { description: "The choice is the value.", on: "option", when: "it is the value" },
    ...piecesStates,
    ...calendarStates,
    within: {
      description: "The day belongs to the range.",
      on: "day",
      when: "it is one of the days from the first end to the second",
    },
    start: {
      description: "The day on which the range begins.",
      on: "day",
      when: "the first end is on it",
    },
    end: {
      description: "The day on which the range ends.",
      on: "day",
      when: "the second end is on it",
    },
  },
  ownWidth: true,
  ref: { part: "control", element: "HTMLButtonElement" },
  functions: {
    resolveTimeRange: {
      description:
        "Gives the two moments that a value means now, or at the moment `now`. A length has other moments at every call, so call it when data is fetched and not while something is drawn. Days begin in the `timeZone`, that of the browser when it is left out: give it the one that `LiveryProvider` has. Gives nothing for a value that is `null` or cannot be read.",
      typescript:
        "(value: string | null, options?: { now?: string; timeZone?: string }) => { start: string; end: string } | undefined",
    },
  },
  messages: {
    choose: {
      description: "Stands there without a value, when there is no `placeholder`.",
      en: "Choose a time",
      "zh-CN": "选择时间范围",
    },
    last: {
      description: "Says a length: “Last 24 hours”.",
      en: "Last {duration}",
      "zh-CN": "最近 {duration}",
    },
    popup: { description: "The name of what opens.", en: "Time range", "zh-CN": "时间范围" },
    choices: {
      description: "The name of the ready choices. It is spoken, not shown.",
      en: "Usual ranges",
      "zh-CN": "常用范围",
    },
    own: {
      description: "The name of the range of one's own. It is spoken, not shown.",
      en: "Own range",
      "zh-CN": "自定义范围",
    },
    from: { description: "Names the first end.", en: "From", "zh-CN": "开始" },
    to: { description: "Names the second end.", en: "To", "zh-CN": "结束" },
    ...calendarMessages,
    apply: { description: "The button that takes the two ends.", en: "Apply", "zh-CN": "应用" },
    clear: { description: "The button that takes the value away.", en: "Clear", "zh-CN": "清除" },
    incomplete: {
      description: "Said when a piece of an end is missing.",
      en: "Fill in both ends.",
      "zh-CN": "请填写完整的开始和结束时间。",
    },
    order: {
      description: "Said when the second end is not after the first.",
      en: "The end has to be after the start.",
      "zh-CN": "结束时间必须晚于开始时间。",
    },
    early: {
      description: "Said when the range begins before `min`.",
      en: "It cannot begin before {min}.",
      "zh-CN": "开始时间不能早于 {min}。",
    },
    late: {
      description: "Said when the range ends after `max`.",
      en: "It cannot end after {max}.",
      "zh-CN": "结束时间不能晚于 {max}。",
    },
  },
} as const satisfies ComponentDefinition;

export type TimeRangeInputProps = Omit<
  PropsOf<typeof timeRangeInput>,
  "clearable" | "onValueChange"
> &
  Clearable<string>;

export interface TimeRangeInputFunctions {
  readonly resolveTimeRange: (
    value: string | null,
    options?: { readonly now?: string | undefined; readonly timeZone?: string | undefined },
  ) => { readonly start: string; readonly end: string } | undefined;
}
