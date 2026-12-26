import type { components } from "./components.generated.ts";

/**
 * What can move, and when. The implementation finds the moment and marks the part, a style writes
 * in CSS what is seen, and a project writes nothing.
 *
 * - `moments`: every occasion there is, and what of it can be seen in the DOM.
 * - `movements`: for each component, the parts that have a moment.
 *
 * The implementation reads `movements` while it runs, so what stands here is what happens.
 */
export interface MomentDefinition {
  /** When it is. */
  readonly description: string;
  /** What a style selects on, and what it can count with. */
  readonly sign: string;
}

export const moments = {
  enter: {
    description: "The part comes into something that is already there.",
    sign: "`data-entering` as long as it lasts, `data-starting-style` before the first frame",
  },
  follow: {
    description:
      "The part comes together with what it stands in: a row with its table, an entry with its menu. It waits for its turn.",
    sign: "as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay`",
  },
  exit: {
    description:
      "The part is gone. Its element stays where it was until it has left, and nothing can be done with it.",
    sign: "`data-ending-style`",
  },
  arrive: {
    description: "Something new comes into a list that a person is already reading.",
    sign: "`data-arriving` beside `data-entering`",
  },
  reorder: {
    description:
      "The part has another place, because of a sort or of what came and went before it.",
    sign: "`data-moving`, with `--livery-move-x` and `--livery-move-y`",
  },
  resize: {
    description:
      "The part has another size as well, because it shows another figure: a bar, a fill, a line.",
    sign: "`data-moving`, with `--livery-scale-x` and `--livery-scale-y` as well",
  },
  open: {
    description:
      "The part opens to the height of what is in it, or closes. What is in it stays in the document.",
    sign: "`data-starting-style` and `data-ending-style`, with `--livery-height`",
  },
  select: {
    description: "The part is chosen or current now, and another one of the same list was before.",
    sign: "`data-selecting`, with the place and the size of the other one as for `resize`",
  },
  change: {
    description: "The part says something else: another word, another status.",
    sign: "`data-changing`",
  },
  count: {
    description: "A figure becomes another one. Every digit that changes is an element of its own.",
    sign: "`data-rolling`, `data-digit` and `data-face` in the part",
  },
  hover: {
    description: "A pointer is over it.",
    sign: "`:hover`, with `--livery-pointer-x` and `--livery-pointer-y`",
  },
  press: {
    description: "It is pressed, with a pointer or with a key.",
    sign: "`data-pressing` until the movement has ended as well, with the place of the pointer",
  },
  focus: { description: "The keyboard comes to it.", sign: "`:focus-visible`" },
  load: { description: "It waits for something.", sign: "`data-busy`, or the part that says so" },
  live: { description: "What it shows is kept up to date.", sign: "`data-live`" },
  stale: { description: "What it shows may be out of date.", sign: "`data-stale`" },
  attention: {
    description: "It wants somebody to look.",
    sign: '`data-status="danger"` or `data-status="warning"`',
  },
  success: { description: "What was asked for is done.", sign: '`data-outcome="success"`' },
  failure: { description: "What was asked for has failed.", sign: '`data-outcome="failure"`' },
} as const satisfies Record<string, MomentDefinition>;

export type Moment = keyof typeof moments;

/** Attributes that say that something is moving. They can stand on every part. */
export const motionAttributes = [
  "data-entering",
  "data-arriving",
  "data-moving",
  "data-selecting",
  "data-changing",
  "data-pressing",
  "data-outcome",
  "data-rolling",
  "data-figure",
  "data-digits",
  "data-digit",
  "data-face",
  "data-sign",
] as const;

/** The values that the implementation gives for a movement, on the part that moves. */
export const motionVariables = {
  index: "The place among those that come at the same time, from 0 to 12.",
  turn: "The place among all that come with it in the same component, from 0 for the first to 1 for the last. For a chart that is drawn from one end to the other.",
  stage: "The place of the block of the page that it stands in, from 0 to 6.",
  delay:
    "How long it waits for its turn, made of the two above and `motion.stagger`. At most 400 ms.",
  "move-x":
    "How far to the right of its place it was. For a part that has another size as well it is counted from middle to middle.",
  "move-y": "How far below its place it was.",
  "scale-x": "How wide it was, as a multiple of what it is now.",
  "scale-y": "How high it was, as a multiple of what it is now.",
  "pointer-x": "Where the pointer is in the part, from 0 at the left to 1.",
  "pointer-y": "Where the pointer is in the part, from 0 at the top to 1.",
  height: "How high a part is that opens, such as the content of a `Collapsible`. For its height.",
  from: "The digit that was there, from 0 to 9.",
  to: "The digit that comes, from 0 to 9.",
} as const;

export type MotionSetting = "full" | "reduced" | "none";

/** What a project and a test can choose. A style does not know about it. */
export const motionSettings = {
  full: "Everything that the style has. Whoever asks the system for less movement gets `reduced`.",
  reduced: "What comes, goes or changes fades. Nothing else moves.",
  none: "Everything is at its end at once.",
} as const satisfies Record<MotionSetting, string>;

/** What an implementation exports beside its components, for pictures and tests. */
export interface MotionFunctions {
  /** Brings everything that moves to its end: what leaves is gone, what repeats stands still. */
  readonly settle: () => Promise<void>;
}

/** The parts of a component, and `children` for whatever a project puts into its root. */
type Place<Name extends keyof typeof components> =
  (keyof (typeof components)[Name]["parts"] & string) | "children";

type Movements = {
  readonly [Name in keyof typeof components]: {
    readonly [Occasion in Moment]?: readonly Place<Name>[];
  } & {
    /** What does not move, or is moved by something else, where one could look for it. */
    readonly note?: string;
  };
};

const control = { hover: ["root"], press: ["root"], focus: ["root"] } as const;
const chart = {
  load: ["root"],
  stale: ["root"],
} as const;

/** Every component there is. One that does not move says why. */
export const movements = {
  // Foundation
  Button: {
    ...control,
    enter: ["icon", "indicator"],
    exit: ["icon", "indicator"],
    load: ["indicator"],
    success: ["root"],
    failure: ["root"],
    note: "It learns the outcome from the form, the question or the copy that it belongs to. A button that stands alone does not know it: the project says it with a toast.",
  },
  IconButton: {
    ...control,
    enter: ["icon", "indicator", "count"],
    exit: ["icon", "indicator", "count"],
    count: ["count"],
    load: ["indicator"],
    success: ["root"],
    failure: ["root"],
  },
  Icon: { note: "An icon that becomes another one enters and exits in the part that holds it." },
  Link: { hover: ["root"], press: ["root"], focus: ["root"] },
  Shortcut: { note: "Only words." },
  Code: { note: "Only words." },
  Field: { enter: ["error", "answer"], exit: ["error", "answer"] },

  // Frame and layout
  AppShell: {
    enter: ["sidebar", "scrim", "drawer"],
    exit: ["sidebar", "scrim", "drawer"],
    note: "Its frame stands still while the page changes, and the areas while the sidebar comes or goes.",
  },
  Page: {
    follow: ["header"],
    reorder: ["children"],
    note: "From page to page it has a movement of its own: see “From page to page”.",
  },
  PageHeader: {
    follow: ["actions", "tabs"],
    enter: ["badge", "description"],
    exit: ["badge", "description"],
    note: "The title is the part that the next page takes over.",
  },
  Section: { enter: ["root"], follow: ["root"], exit: ["root"], reorder: ["children"] },
  Card: {
    enter: ["root"],
    follow: ["root"],
    exit: ["root"],
    hover: ["root"],
    press: ["root"],
    focus: ["link"],
  },
  Stack: {
    reorder: ["children"],
    note: "What a project puts into it moves when a neighbour comes or goes.",
  },
  Inline: { reorder: ["children"], note: "As in `Stack`." },
  Grid: { reorder: ["children"], note: "As in `Stack`." },
  Split: { note: "Its two sides are there all the time. What stands in them moves." },
  Breadcrumb: { enter: ["entry", "separator"], exit: ["entry", "separator"] },
  NavList: {
    follow: ["entry"],
    open: ["list"],
    select: ["entry"],
    count: ["count"],
    hover: ["entry", "toggle"],
    press: ["entry", "toggle"],
    focus: ["entry", "toggle"],
    note: "The mark of a group turns with `data-open`. In a row, which entries have room changes with the window, and nothing moves for it.",
  },
  Tabs: {
    enter: ["panel"],
    exit: ["panel"],
    select: ["entry"],
    count: ["count"],
    hover: ["entry"],
    press: ["entry"],
    focus: ["entry"],
  },
  ListDetail: { enter: ["detail", "nothing"], exit: ["detail", "nothing"] },
  Collapsible: {
    open: ["content"],
    hover: ["trigger"],
    press: ["trigger"],
    focus: ["trigger"],
    note: "The mark turns with `data-open`.",
  },

  // Fields
  Form: {
    enter: ["problem", "list"],
    exit: ["problem", "list"],
    reorder: ["children"],
    success: ["root"],
    failure: ["root"],
  },
  TextInput: { hover: ["root"], focus: ["control"] },
  Textarea: { hover: ["root"], focus: ["control"] },
  NumberInput: { hover: ["root"], focus: ["control"] },
  SearchInput: {
    enter: ["clear", "shortcut"],
    exit: ["clear", "shortcut"],
    hover: ["root"],
    focus: ["control"],
  },
  SecretInput: {
    enter: ["strength"],
    exit: ["strength"],
    change: ["strength"],
    focus: ["control"],
  },
  DurationInput: { hover: ["frame"], focus: ["control"] },
  OneTimeCodeInput: { hover: ["digit"], focus: ["digit"] },
  Select: {
    enter: ["popup", "check", "symbol"],
    follow: ["option"],
    exit: ["popup", "check", "symbol"],
    change: ["value"],
    hover: ["root"],
    press: ["root"],
    focus: ["root"],
    load: ["loading", "indicator"],
  },
  Combobox: {
    enter: ["popup", "check", "picked", "clear"],
    follow: ["option"],
    exit: ["popup", "check", "picked", "clear"],
    reorder: ["picked"],
    hover: ["root"],
    focus: ["control"],
    load: ["loading", "indicator"],
    note: "Entries that come and go while a person types do not move, or every key would set the list in motion.",
  },
  Checkbox: {
    enter: ["mark"],
    exit: ["mark"],
    hover: ["box"],
    press: ["option"],
    focus: ["box"],
  },
  RadioGroup: { select: ["option"], hover: ["option"], press: ["option"], focus: ["ring"] },
  Switch: {
    enter: ["indicator"],
    exit: ["indicator"],
    press: ["root"],
    hover: ["track"],
    focus: ["track"],
    load: ["indicator"],
    reorder: ["thumb"],
  },
  SegmentedControl: {
    select: ["option"],
    count: ["count"],
    hover: ["option"],
    press: ["option"],
    focus: ["option"],
  },
  FileInput: {
    enter: ["file", "refused", "error"],
    exit: ["file", "refused", "error"],
    reorder: ["file"],
    hover: ["zone"],
    press: ["zone"],
    focus: ["zone"],
    note: "A file that is held over it is a state, `data-dropping`.",
  },
  DateTimeInput: {
    enter: ["popup"],
    exit: ["popup"],
    follow: ["month"],
    select: ["day"],
    hover: ["day"],
    press: ["day"],
    focus: ["segment", "day"],
  },
  TimeRangeInput: {
    enter: ["popup", "error"],
    exit: ["popup", "error"],
    follow: ["option"],
    change: ["value"],
    hover: ["root", "option", "day"],
    press: ["root", "option", "day"],
    focus: ["root", "option", "segment", "day"],
  },

  // Showing and finding things
  StatusBadge: {
    change: ["root"],
    attention: ["root"],
  },
  Tag: { enter: ["root"], follow: ["root"], exit: ["root"] },
  Callout: { enter: ["root"], follow: ["root"], exit: ["root"], attention: ["root"] },
  EmptyState: { enter: ["root"], follow: ["root"], exit: ["root"], load: ["root"] },
  Skeleton: {
    enter: ["root"],
    exit: ["root"],
    load: ["bar"],
  },
  Identity: { enter: ["picture"] },
  IdentityGroup: {
    enter: ["entry", "rest"],
    follow: ["entry"],
    exit: ["entry", "rest"],
    reorder: ["entry"],
  },
  FactList: {
    enter: ["fact"],
    follow: ["fact"],
    exit: ["fact"],
    reorder: ["fact"],
    change: ["value"],
  },
  CopyButton: {
    enter: ["problem"],
    exit: ["problem"],
    success: ["root"],
    failure: ["root"],
    note: "The icon in the button becomes the check, as in every button.",
  },
  QrCode: { note: "A picture that a camera reads." },
  SaveBar: {
    enter: ["root", "error", "entry"],
    exit: ["root", "error", "entry"],
    reorder: ["entry"],
    change: ["after"],
    success: ["root"],
    failure: ["root"],
    load: ["root"],
  },
  FilterBar: {
    enter: ["filter", "count"],
    exit: ["filter", "count"],
    reorder: ["filter"],
    change: ["value"],
    count: ["amount"],
    hover: ["filter"],
    press: ["filter"],
    focus: ["filter"],
    note: "The list that a filter opens has the moments of `Popover`.",
  },
  BulkBar: { enter: ["tools"], exit: ["tools"], count: ["count"] },
  Pagination: { select: ["page"], enter: ["page", "gap"], exit: ["page", "gap"] },

  // Tables and machine output
  Table: {
    enter: ["row", "group", "detail", "problem", "notice", "loading"],
    follow: ["row", "group", "detail"],
    exit: ["row", "group", "detail", "problem", "notice", "loading"],
    arrive: ["row"],
    reorder: ["row", "group", "detail"],
    select: ["row"],
    change: ["cell"],
    count: ["count"],
    hover: ["row", "sorter", "toggle"],
    press: ["row", "sorter", "toggle"],
    focus: ["cell", "name", "head"],
    load: ["root"],
    stale: ["root"],
    note: "In a long table only the rows in view move. Scrolling is no movement. What opens under a row does not grow: it stands there at once, and the rows below, which are drawn over it, slide off it. The toggle turns with `data-open`.",
  },
  Timeline: {
    enter: ["entry", "problem"],
    follow: ["entry"],
    exit: ["entry", "problem"],
    arrive: ["entry"],
    reorder: ["entry"],
    load: ["root"],
  },
  Tree: {
    enter: ["entry", "empty", "loading"],
    follow: ["entry"],
    exit: ["entry", "empty", "loading"],
    reorder: ["entry"],
    select: ["entry"],
    count: ["count"],
    hover: ["entry"],
    press: ["entry"],
    focus: ["entry"],
    note: "The toggle turns with `data-open`. The mark in a box comes and goes as in a `Checkbox`.",
  },
  LogViewer: {
    enter: ["problem", "jump", "found"],
    exit: ["problem", "jump", "found"],
    arrive: ["line"],
    live: ["root"],
    note: "Lines that come faster than ten at a time do not move, and neither does what is scrolled into view.",
  },
  CodeBlock: { note: "The text stands still. Its button moves as `CopyButton`." },
  Diff: {
    enter: ["scroll", "problem"],
    exit: ["scroll", "problem"],
    note: "Lines stand still, so that they can be compared.",
  },
  Terminal: {
    enter: ["problem", "notice", "hint", "find", "found"],
    exit: ["problem", "notice", "hint", "find", "found"],
    select: ["match", "moment"],
    load: ["root"],
    note: "What a program writes is drawn by the terminal, and nothing is added to it. Words that are found are marked at once. Only the mark of the one that a person is at goes from one to the next.",
  },

  // Figures, charts and time
  Amount: { count: ["root"] },
  Stat: {
    follow: ["root"],
    enter: ["change", "trend", "reference"],
    exit: ["change", "trend", "reference"],
    count: ["figure"],
    change: ["root"],
    attention: ["root"],
    load: ["root"],
    stale: ["root"],
  },
  Meter: {
    enter: ["fill"],
    follow: ["fill"],
    count: ["value"],
    change: ["root"],
    attention: ["root"],
    load: ["root"],
    stale: ["root"],
    resize: ["fill"],
  },
  Progress: {
    enter: ["fill"],
    follow: ["fill"],
    count: ["value"],
    change: ["root"],
    load: ["fill"],
    resize: ["fill"],
  },
  LiveIndicator: { change: ["condition"], live: ["mark"], stale: ["mark"], load: ["mark"] },
  Time: { note: "A clock that runs would draw the eye to it all the time." },
  LineChart: {
    ...chart,
    enter: ["line", "area", "dot", "stretch", "limit", "event", "cursor"],
    follow: ["line", "area", "stretch", "limit", "event"],
    exit: ["series", "dot", "stretch", "limit", "event", "cursor"],
    reorder: ["dot"],
    resize: ["line", "area"],
    change: ["line", "area"],
    note: "Points that were there go to their new places together, with the scales. The cursor and the tooltip go from point to point.",
  },
  BarChart: {
    ...chart,
    enter: ["bar", "entry", "cursor"],
    follow: ["bar"],
    exit: ["entry", "cursor"],
    reorder: ["entry"],
    resize: ["bar"],
    count: ["amount"],
    hover: ["link"],
    press: ["link"],
    focus: ["link"],
  },
  Sparkline: {
    enter: ["line", "area", "dot"],
    follow: ["line", "area", "dot"],
    exit: ["dot"],
    arrive: ["dot"],
    reorder: ["dot"],
    resize: ["line", "area"],
    change: ["line", "area"],
  },
  StatusStrip: {
    ...chart,
    enter: ["tick", "gap", "cursor"],
    follow: ["tick", "gap"],
    exit: ["tick", "gap", "cursor"],
    arrive: ["tick"],
    resize: ["tick"],
    reorder: ["gap"],
    change: ["tick"],
  },

  // Overlays and feedback
  Tooltip: { enter: ["root"], exit: ["root"] },
  Popover: { enter: ["root"], exit: ["root"] },
  Menu: { enter: ["root"], follow: ["entry", "heading"], exit: ["root"], press: ["entry"] },
  Dialog: { enter: ["root", "scrim"], exit: ["root", "scrim"] },
  ConfirmDialog: {
    enter: ["root", "scrim", "error"],
    exit: ["root", "scrim", "error"],
    follow: ["entry"],
    failure: ["root"],
    note: "When it has worked, it goes.",
  },
  Drawer: { enter: ["root"], exit: ["root"] },
  Toasts: {
    enter: ["toast"],
    exit: ["toast"],
    reorder: ["toast"],
    success: ["toast"],
    failure: ["toast"],
    attention: ["toast"],
    note: "The outcome is its `data-status`.",
  },
  CommandPalette: {
    enter: ["root", "scrim"],
    exit: ["root", "scrim"],
    follow: ["entry"],
    press: ["entry"],
    load: ["indicator"],
    note: "Entries do not move while a person types.",
  },
  ObjectSwitcher: {
    enter: ["popup"],
    exit: ["popup"],
    follow: ["option"],
    change: ["value"],
    hover: ["root"],
    press: ["root", "option"],
    focus: ["root"],
    load: ["loading"],
  },
} as const satisfies Movements;

/** The most that can happen at once. What is above it is at its end at once. */
export const motionLimits = {
  /** The last place that waits longer than the one before it. */
  index: 12,
  /** The last block of a page that waits longer than the one before it. */
  stage: 6,
  /** Parts that come at the same time. */
  entering: 200,
  /** Parts that go at the same time. */
  leaving: 40,
  /** Parts of one list that are measured before it changes, from the first one on. */
  measured: 2000,
  /** Parts that change their places at the same time. When there are more, none of them moves. */
  moving: 200,
  /** Parts that say something else at the same time. */
  changing: 40,
  /** Entries of a list that come at the same time and are pointed out as new. */
  arriving: 10,
} as const;
