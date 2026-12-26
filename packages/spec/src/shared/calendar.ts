import type { MessageDefinition, PartDefinition, StateDefinition } from "../definition.ts";

const open = "it is open";

/** The month in which `DateTimeInput` and `TimeRangeInput` let a person choose days. */
export const calendarParts = {
  calendar: {
    description: "The calendar with everything that belongs to it.",
    in: "document",
    when: open,
  },
  head: {
    description: "Its first line: the month, and one back or on.",
    in: "document",
    when: open,
  },
  month: { description: "Names the month.", in: "document", when: open },
  grid: { description: "The table of days.", in: "document", when: open },
  weekday: {
    description: "The name of a day of the week, above its column.",
    in: "document",
    many: true,
    when: open,
  },
  day: {
    description: "One day. The days of other months keep their place and cannot be chosen.",
    mayHide: "it belongs to another month",
    in: "document",
    many: true,
    family: "day",
    interactive: "focus",
    when: open,
  },
} as const satisfies Record<string, PartDefinition>;

export const calendarMessages = {
  previous: {
    description: "The button that goes one month back.",
    en: "Previous month",
    "zh-CN": "上个月",
  },
  next: { description: "The button that goes one month on.", en: "Next month", "zh-CN": "下个月" },
} as const satisfies Record<string, MessageDefinition>;

/** The states of a day in either calendar. */
export const calendarStates = {
  today: { description: "It is today.", on: "day", when: "it is the day of now" },
  outside: {
    description: "It belongs to the month before or after.",
    on: "day",
    when: "the first or last week has days of another month",
  },
} as const satisfies Record<string, StateDefinition>;

export const notAvailable = {
  description: "The day cannot be chosen.",
  on: "day",
  when: "it is before `min` or after `max`",
} as const satisfies StateDefinition;

/** One end of a range: the frame with its pieces, which `DateTimeInput` has as its own. */
export const piecesParts = {
  frame: {
    description: "Holds the pieces of one end, with the time zone.",
    in: "document",
    many: true,
    family: "field",
    when: "it is open",
  },
  segment: {
    description:
      "One piece: the year, the month, the day, the hour, the minute, or the half of the day.",
    in: "document",
    many: true,
    family: "segment",
    interactive: "inline",
    when: "it is open",
  },
  zone: {
    description: "Names the time zone, as short as the language has it.",
    in: "document",
    many: true,
    when: "it is open",
  },
} as const satisfies Record<string, PartDefinition>;

export const piecesStates = {
  empty: {
    description: "Nothing has been entered for this piece. It shows what belongs there.",
    on: "segment",
    when: "there is no value, or a piece of it was deleted",
  },
} as const satisfies Record<string, StateDefinition>;
