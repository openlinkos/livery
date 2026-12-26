/**
 * Looks that several components share. A part of a family carries `data-family`, so that a style
 * describes the look once, and a component that is added later has it from the start.
 */
export const families = {
  field: {
    use: "The frame around a value that a person enters or picks.",
    states: ["disabled", "readonly", "invalid", "open"],
  },
  overlay: {
    use: "A surface above the page that closes when a person looks elsewhere: a menu, a list of options, a popover.",
    states: ["open"],
  },
  dialog: {
    use: "A surface above the page that has to be answered or closed: a dialog, a drawer, the command palette.",
    states: ["open"],
  },
  option: {
    use: "One row of a list to pick from: a menu item, an option, a result.",
    states: ["highlighted", "selected", "disabled"],
  },
  day: {
    use: "One day of a calendar.",
    states: ["today", "selected", "within", "start", "end", "outside", "disabled"],
  },
  segment: {
    use: "One piece of a day or a moment that is typed: the year, the hour.",
    states: ["empty"],
  },
  tip: {
    use: "A few words beside what is pointed at or focused. Nothing in it can be pressed.",
    states: [],
  },
  reading: {
    use: "The card with the values at the cursor of a chart. Nothing in it can be pressed.",
    states: [],
  },
  axis: {
    use: "The scale of a chart: its ticks and their words.",
    states: [],
  },
  legend: {
    use: "Says what each colour or mark of a chart stands for.",
    states: [],
  },
  panel: {
    use: "A part of the page that stands for itself: a card, the frame of a table, a chart, a block of code.",
    states: [],
  },
} as const satisfies Record<string, { use: string; states: readonly string[] }>;

export type Family = keyof typeof families;
