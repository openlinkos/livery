import type { Clearable } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import {
  calendarMessages,
  calendarParts,
  calendarStates,
  notAvailable,
  piecesStates,
} from "../../shared/calendar.ts";
import { canBeEmptied } from "../../shared/clearable.ts";

const open = "it is open";

export const dateTimeInput = {
  name: "DateTimeInput",
  summary: "Takes a day, or a day and a time.",
  props: {
    value: {
      type: "string",
      nullable: true,
      controlled: true,
      description:
        "The moment or the day, when the project keeps it. `null` when there is none. A moment may be given with any offset, and is shown in the time zone of the reader.",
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
        "Called with a moment in UTC, “2026-03-01T08:00:00Z”, or with a day, “2026-03-01”. When it is `clearable`, with `null` while a piece of it is missing. Every digit that makes a day or a moment is a change: whoever types “30” has given the third for a moment.",
    },
    clearable: canBeEmptied,
    type: {
      type: "enum",
      values: {
        moment: "A day and a time, in the time zone of the reader.",
        day: "A day, which is the same day in every time zone.",
      },
      default: "moment",
      description: "What is asked for.",
    },
    min: {
      type: "string",
      description: "The first moment or day that is accepted, written like the value.",
    },
    max: {
      type: "string",
      description:
        "The last moment or day that is accepted, written like the value. A day is accepted to its end.",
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
    readOnly: { type: "boolean", description: "It can be read and focused, and not changed." },
  },
  parts: {
    root: { description: "The frame. Pressing it leads to the control.", family: "field" },
    control: {
      description:
        "Holds the pieces of the value, in the order and with the signs between them that the language has, and the time zone.",
    },
    segment: {
      description:
        "One piece: the year, the month, the day, the hour, the minute, or the half of the day.",
      in: "control",
      many: true,
      family: "segment",
      interactive: "inline",
    },
    zone: {
      description: "Names the time zone, as short as the language has it.",
      in: "control",
      when: { type: "moment" },
    },
    popup: {
      description: "Holds the calendar and the buttons below it.",
      in: "document",
      family: "overlay",
      when: open,
    },
    ...calendarParts,
    actions: {
      description:
        "Holds the buttons for now or today, unless that is outside the limits, and for no value.",
      in: "document",
      when: open,
    },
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
      when: "it stands in a `Field` with an `error`, or the value is before `min` or after `max`",
    },
    open: { description: "The calendar is open.", when: open },
    selected: {
      description: "The day is the value.",
      on: "day",
      when: "it is the day of the value",
    },
    ...piecesStates,
    ...calendarStates,
  },
  ownWidth: true,
  ref: { part: "segment", element: "HTMLSpanElement" },
  messages: {
    open: {
      description: "The button that opens the calendar, and the name of what it opens.",
      en: "Choose a day",
      "zh-CN": "选择日期",
    },
    ...calendarMessages,
    now: { description: "The button that takes this moment.", en: "Now", "zh-CN": "现在" },
    today: { description: "The button that takes today.", en: "Today", "zh-CN": "今天" },
    clear: { description: "The button that takes the value away.", en: "Clear", "zh-CN": "清除" },
  },
} as const satisfies ComponentDefinition;

export type DateTimeInputProps = Omit<
  PropsOf<typeof dateTimeInput>,
  "clearable" | "onValueChange"
> &
  Clearable<string>;
