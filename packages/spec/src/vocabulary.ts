interface Vocabulary {
  readonly question: string;
  readonly why: string;
  readonly values: Readonly<Record<string, string>>;
}

/**
 * The lists of words that several components share. A prop with one of these names takes these words
 * and no others, everywhere. A component may take fewer of them, never more and never with another
 * meaning.
 */
export const vocabulary = {
  intent: {
    question: "What does pressing it mean?",
    why: "The one thing about an action that a style cannot guess.",
    values: {
      neutral: "An ordinary action.",
      primary: "The main action of the page or dialog. At most one is in view.",
      danger: "It deletes, stops or revokes something, and that cannot simply be undone.",
    },
  },
  emphasis: {
    question: "How much may it call for attention next to its neighbours?",
    why: "Rows and toolbars repeat actions. Repeated actions have to stand back, whatever they mean.",
    values: {
      normal: "It is one of a few things on the page that a person looks for.",
      quiet: "It is repeated, or stands beside something more important.",
    },
  },
  status: {
    question: "In what condition is the thing?",
    why: "One list for badges, notices, charts and rows, so that a colour means one thing in a product.",
    values: {
      neutral: "Nothing to judge: off, paused, unknown, not started.",
      info: "Under way, or worth knowing. Nothing has to be done.",
      success: "As it should be: up, passed, finished.",
      warning: "It works, and somebody should look at it before it stops working.",
      danger: "It is broken, failed or refused.",
    },
  },
  gap: {
    question: "How closely do the things belong together?",
    why: "Distance says what belongs together. The words name the relation, the style and the density decide the distance.",
    values: {
      none: "They touch, because they draw their own edges.",
      tight: "Parts of one thing: a name and the line under it.",
      close: "Things used together: the buttons of a row, a set of tags.",
      normal: "Entries of one group: the fields of a form, the paragraphs of a text.",
      wide: "Groups beside each other: cards, panels, columns.",
      section: "Sections of a page.",
    },
  },
  align: {
    question: "Where do things of different height or width meet?",
    why: "Layout components only. `start` and `end` follow the direction of the text.",
    values: {
      start: "At the start: the top of a row, the left of a stack in English.",
      center: "In the middle.",
      end: "At the end.",
      stretch: "All are as large as the largest.",
      baseline: "On the line that their text stands on.",
    },
  },
  width: {
    question: "How much room does the content need?",
    why: "Pages, dialogs and drawers need a width that fits what is in them. Nothing else has one.",
    values: {
      narrow: "A question, a short form, text to read.",
      regular: "A form with two columns, the facts of one object.",
      wide: "A table, a chart, two things side by side.",
      full: "All the room there is: a terminal, a log.",
    },
  },
  mode: {
    question: "Light or dark?",
    why: "Set once for the document by `LiveryProvider`. No component takes it.",
    values: {
      light: "Dark text on a light ground.",
      dark: "Light text on a dark ground.",
      system: "What the operating system says.",
    },
  },
  density: {
    question: "How much room do things take?",
    why: "It replaces a size on every control. Set for the document by `LiveryProvider`; components that hold small controls, such as a table, set `compact` for what is inside them.",
    values: {
      comfortable: "The normal size.",
      compact: "For people who work with many rows all day.",
    },
  },
} as const satisfies Record<string, Vocabulary>;

/** How much of a state a person has to see. */
export const sights = {
  clear:
    "What is chosen, and where a person is. The difference has a contrast of 3:1, in light, in dark and in forced colours.",
  visible: "Every person who sees colours or shapes notices it, also in forced colours.",
  free: "Something else says it already: a word, a sign, what has opened. A style may show it.",
} as const;

export type Sight = keyof typeof sights;

/** Every state that a component can show. A definition uses these words only. */
export const stateWords = {
  alone: { means: "Is all that the page shows.", seen: "free" },
  ascending: { means: "Sorted from low to high.", seen: "visible" },
  busy: { means: "Something it started is under way.", seen: "visible" },
  changed: { means: "Differs from what is saved.", seen: "visible" },
  checked: { means: "Ticked or switched on.", seen: "clear" },
  collapsed: { means: "Reduced to its smallest form.", seen: "free" },
  copied: { means: "Its content was copied a moment ago.", seen: "visible" },
  current: { means: "Stands for the place where the person is.", seen: "clear" },
  descending: { means: "Sorted from high to low.", seen: "visible" },
  directional: {
    means: "Points along the text, so it is mirrored where text runs from right to left.",
    seen: "free",
  },
  disabled: { means: "Not available now.", seen: "visible" },
  dropping: { means: "A file is held over it.", seen: "visible" },
  empty: { means: "Has no value or no content.", seen: "free" },
  end: { means: "The last of a range.", seen: "visible" },
  even: { means: "Every second one of a list that is read line by line.", seen: "free" },
  external: { means: "Leads out of the product.", seen: "free" },
  highlighted: { means: "Would be picked with Enter.", seen: "clear" },
  indeterminate: { means: "Under way, and nobody knows how far.", seen: "visible" },
  invalid: { means: "Holds a value that was not accepted.", seen: "visible" },
  live: { means: "Changes by itself as things happen.", seen: "visible" },
  mixed: { means: "Stands for several things, of which only some are ticked.", seen: "clear" },
  nested: {
    means: "Stands under another one of its kind: a title under a title, a row under a row.",
    seen: "visible",
  },
  numeric: { means: "Holds a figure, and not words.", seen: "free" },
  open: { means: "Shows what it can hide.", seen: "free" },
  outside: { means: "Belongs to a neighbouring month or range.", seen: "visible" },
  overflowing: { means: "Has more content than it shows.", seen: "free" },
  readonly: { means: "Has a value that can be read and copied and not changed.", seen: "visible" },
  required: { means: "Has to be filled in.", seen: "free" },
  revealed: { means: "Shows a secret.", seen: "free" },
  selected: { means: "Chosen by the person.", seen: "clear" },
  stale: { means: "Shows data that may be out of date.", seen: "visible" },
  start: { means: "The first of a range.", seen: "visible" },
  stuck: { means: "Held at the edge while the rest scrolls under it.", seen: "free" },
  today: { means: "Stands for the current day.", seen: "visible" },
  unread: { means: "Not seen yet.", seen: "visible" },
  within: { means: "Inside a range.", seen: "visible" },
} as const satisfies Record<string, { readonly means: string; readonly seen: Sight }>;

export type StateWord = keyof typeof stateWords;
