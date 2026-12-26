export interface ContrastRule {
  /** The roles it is measured against. */
  readonly against: readonly string[];
  readonly min: number;
}

export interface TokenRole {
  /** The DTCG type a style has to give it. */
  readonly type:
    | "color"
    | "dimension"
    | "duration"
    | "cubicBezier"
    | "number"
    | "fontFamily"
    | "typography"
    | "shadow";
  /** What it is for. */
  readonly use: string;
  /** What it must never be used for. */
  readonly never: string;
  /** Lowest WCAG contrast, in light and in dark. A translucent colour is laid over the panel first. */
  readonly contrast?: readonly ContrastRule[];
  /** In CSS pixels, or milliseconds. For a typography role it is the size of the type. */
  readonly min?: number;
  readonly max?: number;
  /** For a typography role: the lowest line height. Chinese needs more than Latin. */
  readonly minLineHeight?: number;
  /** That it may have another value when `data-density="compact"`. Every other role may not. */
  readonly density?: true;
  /** That a style may leave it out. It then has the value of the base. */
  readonly optional?: true;
}

const surfaces = [
  "color.surface.page",
  "color.surface.panel",
  "color.surface.sunken",
  "color.surface.overlay",
  "color.surface.control",
];

/** Everything that body text is laid on. */
const grounds = [...surfaces, "color.hover", "color.selection", "color.chart.tooltip"];

const text = [{ against: grounds, min: 4.5 }];

const statusText = (name: string, that: string) =>
  ({
    type: "color",
    use: `Words and icons that say ${that}.`,
    never: "Words that only want attention.",
    contrast: [{ against: [...surfaces, `color.status.${name}.soft`], min: 4.5 }],
  }) as const;

const statusSoft = (that: string) =>
  ({
    type: "color",
    use: `Quiet ground of a badge, a notice or a row that says ${that}.`,
    never: "The ground of a page, or decoration.",
  }) as const;

const statusFill = (that: string) =>
  ({
    type: "color",
    use: `A dot, a bar or a tick that says ${that}.`,
    never: "The ground of longer text.",
    contrast: [{ against: ["color.surface.page", "color.surface.panel"], min: 3 }],
  }) as const;

const onStatusFill = (name: string) =>
  ({
    type: "color",
    use: "Words and icons on that fill.",
    never: "Anything on another ground.",
    contrast: [{ against: [`color.status.${name}.fill`], min: 4.5 }],
  }) as const;

const nothingToJudge = "that there is nothing to judge";
const underWay = "that something is under way or worth knowing";
const allRight = "that all is as it should be";
const lookAtIt = "that somebody should look";
const broken = "that something is broken, or that an action destroys";

const seriesNames = [1, 2, 3, 4, 5, 6, "other"] as const;

const ansi = (name: string, min: number | undefined) =>
  ({
    type: "color",
    use: `ANSI ${name.replace("-", " ")}.`,
    never: "Anything outside a terminal.",
    contrast: min === undefined ? [] : [{ against: ["color.terminal.background"], min }],
  }) as const;

/**
 * The values every style has to provide, named by what they are for.
 *
 * A component, a page and a project use these names and no literal value. `never` is as binding as
 * `use`: a role that is used for something else breaks in dark, or in the next style.
 */
export const tokenRoles = {
  "color.surface.page": {
    type: "color",
    use: "The page behind everything.",
    never: "A control or a menu.",
  },
  "color.surface.panel": {
    type: "color",
    use: "A part of the page that stands for itself: card, table, chart, sidebar.",
    never: "Something that floats above the page.",
  },
  "color.surface.sunken": {
    type: "color",
    use: "What lies deeper than its surroundings: table head, code, footer of a dialog.",
    never: "Something that can be pressed.",
  },
  "color.surface.overlay": {
    type: "color",
    use: "What opens above the page: menu, popover, dialog.",
    never: "A part of the page.",
  },
  "color.surface.control": {
    type: "color",
    use: "The ground of a field and of an ordinary button.",
    never: "A panel.",
  },
  "color.surface.inverse": {
    type: "color",
    use: "The one ground with light and dark exchanged: tooltip.",
    never: "Dark mode. That is another set of values, not another role.",
  },

  "color.text.default": {
    type: "color",
    use: "Titles, names, values, and what a person types.",
    never: "A line that only adds detail.",
    contrast: text,
  },
  "color.text.muted": {
    type: "color",
    use: "Descriptions, labels of facts, icons beside words.",
    never: "Disabled controls.",
    contrast: text,
  },
  "color.text.subtle": {
    type: "color",
    use: "Hints, placeholders, times, units.",
    never: "Anything a person has to read to go on.",
    contrast: text,
  },
  "color.text.disabled": {
    type: "color",
    use: "Words on a control that is not available.",
    never: "Anything that can be used.",
    contrast: [
      {
        against: ["color.surface.page", "color.surface.panel", "color.surface.control"],
        min: 3,
      },
    ],
  },
  "color.text.inverse": {
    type: "color",
    use: "Words on the inverse surface.",
    never: "Words on a fill. Every fill has its own `on-fill`.",
    contrast: [{ against: ["color.surface.inverse"], min: 4.5 }],
  },

  "color.border.hairline": {
    type: "color",
    use: "Lines between rows and around panels. The one line tone of a page.",
    never: "The edge of a field, or the only sign that something can be pressed.",
  },
  "color.border.control": {
    type: "color",
    use: "The edge of a field, a checkbox, a radio button.",
    never: "Dividing content.",
    contrast: [
      {
        against: [
          "color.surface.page",
          "color.surface.panel",
          "color.surface.overlay",
          "color.surface.control",
        ],
        min: 3,
      },
    ],
  },
  "color.focus": {
    type: "color",
    use: "The ring around what has the keyboard focus.",
    never: "Hover, selection, errors.",
    contrast: [{ against: [...surfaces, "color.selection"], min: 3 }],
  },
  "color.hover": {
    type: "color",
    use: "Ground of a row, an option or a quiet button under the pointer.",
    never: "Something that stays when the pointer leaves.",
  },
  "color.selection": {
    type: "color",
    use: "Ground of what is chosen: a row, an option, the current entry of the navigation, marked text.",
    never: "A status.",
  },
  "color.scrim": {
    type: "color",
    use: "What covers the page behind a dialog.",
    never: "Making something look disabled.",
  },

  "color.primary.fill": {
    type: "color",
    use: "The main action.",
    never: "Anything that is not an action.",
  },
  "color.primary.on-fill": {
    type: "color",
    use: "Words and icons on that fill.",
    never: "Anything on another ground.",
    contrast: [{ against: ["color.primary.fill"], min: 4.5 }],
  },
  "color.accent.fill": {
    type: "color",
    use: "What is on or filled in: a switch, a ticked box, progress, the mark of the current tab.",
    never: "A status, or large areas.",
    contrast: [{ against: ["color.surface.page", "color.surface.panel"], min: 3 }],
  },
  "color.accent.on-fill": {
    type: "color",
    use: "The tick or the words on that fill.",
    never: "Anything on another ground.",
    contrast: [{ against: ["color.accent.fill"], min: 4.5 }],
  },
  "color.accent.text": {
    type: "color",
    use: "Links, and the current entry of a list.",
    never: "Emphasis in a sentence.",
    contrast: [{ against: [...surfaces, "color.selection"], min: 4.5 }],
  },

  "color.status.neutral.text": statusText("neutral", nothingToJudge),
  "color.status.neutral.soft": statusSoft(nothingToJudge),
  "color.status.neutral.fill": statusFill(nothingToJudge),
  "color.status.neutral.on-fill": onStatusFill("neutral"),
  "color.status.info.text": statusText("info", underWay),
  "color.status.info.soft": statusSoft(underWay),
  "color.status.info.fill": statusFill(underWay),
  "color.status.info.on-fill": onStatusFill("info"),
  "color.status.success.text": statusText("success", allRight),
  "color.status.success.soft": statusSoft(allRight),
  "color.status.success.fill": statusFill(allRight),
  "color.status.success.on-fill": onStatusFill("success"),
  "color.status.warning.text": statusText("warning", lookAtIt),
  "color.status.warning.soft": statusSoft(lookAtIt),
  "color.status.warning.fill": statusFill(lookAtIt),
  "color.status.warning.on-fill": onStatusFill("warning"),
  "color.status.danger.text": statusText("danger", broken),
  "color.status.danger.soft": statusSoft(broken),
  "color.status.danger.fill": statusFill(broken),
  "color.status.danger.on-fill": onStatusFill("danger"),

  "color.chart.grid": {
    type: "color",
    use: "Lines behind the marks.",
    never: "A line that means something, such as a limit.",
  },
  "color.chart.axis": {
    type: "color",
    use: "Labels of an axis and of a mark.",
    never: "The marks.",
    contrast: [
      { against: ["color.surface.page", "color.surface.panel", "color.chart.band"], min: 4.5 },
    ],
  },
  "color.chart.track": {
    type: "color",
    use: "The empty part of a meter or a progress bar.",
    never: "A value.",
  },
  "color.chart.band": {
    type: "color",
    use: "A marked stretch of time or range of values behind the marks.",
    never: "A series.",
  },
  "color.chart.tooltip": {
    type: "color",
    use: "Ground of the card with the values under the pointer.",
    never: "The tooltip of a control.",
  },
  "color.chart.series.1": {
    type: "color",
    use: "The first series, and the only one when there is one.",
    never: "A status. A chart that shows a status uses the status fills.",
    contrast: [{ against: ["color.surface.page", "color.surface.panel"], min: 3 }],
  },
  "color.chart.series.2": series(2),
  "color.chart.series.3": series(3),
  "color.chart.series.4": series(4),
  "color.chart.series.5": series(5),
  "color.chart.series.6": series(6),
  "color.chart.series.other": {
    type: "color",
    use: "The seventh series and all after it, together. Quieter than the six.",
    never: "A series with an entry of its own in the legend.",
    contrast: [{ against: ["color.surface.page", "color.surface.panel"], min: 3 }],
  },

  "color.terminal.background": {
    type: "color",
    use: "The screen of a terminal.",
    never: "Code on a page. That is the sunken surface.",
  },
  "color.terminal.foreground": {
    type: "color",
    use: "Text without a colour of its own.",
    never: "Anything outside a terminal.",
    contrast: [
      { against: ["color.terminal.background"], min: 7 },
      { against: ["color.terminal.selection"], min: 4.5 },
    ],
  },
  "color.terminal.cursor": {
    type: "color",
    use: "The cursor.",
    never: "Anything else.",
    contrast: [{ against: ["color.terminal.background"], min: 3 }],
  },
  "color.terminal.selection": {
    type: "color",
    use: "Ground of marked text in a terminal.",
    never: "Marked text elsewhere.",
  },
  "color.terminal.black": ansi("black", undefined),
  "color.terminal.red": ansi("red", 4.5),
  "color.terminal.green": ansi("green", 4.5),
  "color.terminal.yellow": ansi("yellow", 4.5),
  "color.terminal.blue": ansi("blue", 4.5),
  "color.terminal.magenta": ansi("magenta", 4.5),
  "color.terminal.cyan": ansi("cyan", 4.5),
  "color.terminal.white": ansi("white", undefined),
  "color.terminal.bright-black": ansi("bright-black", 3),
  "color.terminal.bright-red": ansi("bright-red", 4.5),
  "color.terminal.bright-green": ansi("bright-green", 4.5),
  "color.terminal.bright-yellow": ansi("bright-yellow", 4.5),
  "color.terminal.bright-blue": ansi("bright-blue", 4.5),
  "color.terminal.bright-magenta": ansi("bright-magenta", 4.5),
  "color.terminal.bright-cyan": ansi("bright-cyan", 4.5),
  "color.terminal.bright-white": ansi("bright-white", undefined),

  "font.sans": {
    type: "fontFamily",
    use: "Everything people wrote.",
    never: "IDs and numbers that are compared digit by digit.",
  },
  "font.mono": {
    type: "fontFamily",
    use: "What a machine wrote: IDs, versions, times, commands, logs.",
    never: "Decoration.",
  },
  "font.terminal": {
    type: "fontFamily",
    use: "The text of a terminal. A person can choose another for it.",
    never: "Anything outside a terminal.",
  },

  "text.caption": {
    type: "typography",
    use: "Help, hints, heads of tables, the second line of a row.",
    never: "Running text.",
    min: 12,
    minLineHeight: 1.4,
  },
  "text.body": {
    type: "typography",
    use: "Running text, cells, fields.",
    never: "Titles.",
    min: 13,
    minLineHeight: 1.5,
  },
  "text.label": {
    type: "typography",
    use: "The same size as the body and stronger: names, labels, buttons.",
    never: "Whole sentences.",
    min: 13,
    minLineHeight: 1.4,
  },
  "text.heading": {
    type: "typography",
    use: "Title of a section, a card, a dialog.",
    never: "The title of the page.",
    min: 14,
    minLineHeight: 1.35,
  },
  "text.title": {
    type: "typography",
    use: "Title of the page. One on each page.",
    never: "Anything else.",
    min: 16,
    minLineHeight: 1.3,
  },
  "text.figure": {
    type: "typography",
    use: "A number that is the point of its tile.",
    never: "Words.",
    min: 18,
    minLineHeight: 1.1,
  },
  "text.code": {
    type: "typography",
    use: "What a machine wrote, in a line or a block.",
    never: "Emphasis.",
    min: 12,
    minLineHeight: 1.4,
  },

  "space.tight": gap("Between parts of one thing: icon and word, name and second line."),
  "space.close": gap("Between things used together: the buttons of a row."),
  "space.normal": gap("Between entries of one group: the fields of a form."),
  "space.wide": gap("Between groups: cards, panels, columns."),
  "space.section": gap("Between sections of a page."),
  "space.control": {
    type: "dimension",
    use: "Inside a control, at its two ends.",
    never: "Between things.",
    density: true,
  },
  "space.panel": {
    type: "dimension",
    use: "Inside a panel, a dialog, a cell at the edge of a table.",
    never: "Between things.",
    density: true,
  },

  "size.control": {
    type: "dimension",
    use: "Height of every button, field and tab. What stands in one row has one height.",
    never: "Height of a row in a list.",
    min: 24,
    density: true,
  },
  "size.row": {
    type: "dimension",
    use: "Lowest height of a row in a table, a list or a menu.",
    never: "Height of a control.",
    min: 24,
    density: true,
  },
  "size.icon": {
    type: "dimension",
    use: "Width and height of an icon beside words.",
    never: "Pictures.",
    min: 12,
    max: 24,
  },
  "size.sidebar": {
    type: "dimension",
    use: "Width of the navigation beside the page.",
    never: "The side part of a page. That has a share of the width.",
  },
  "size.narrow": width("a question, a short form, text to read"),
  "size.regular": width("a form with two columns, the facts of one object"),
  "size.wide": width("a table or a chart"),

  "radius.mark": radius("Small things: checkbox, tag, key hint, an option in a menu."),
  "radius.control": radius("Buttons and fields."),
  "radius.panel": radius("Panels, menus, dialogs."),

  "stroke.hairline": {
    type: "dimension",
    use: "Width of every line and edge.",
    never: "The focus ring.",
    min: 0.5,
    max: 2,
  },
  "stroke.focus": {
    type: "dimension",
    use: "Width of the focus ring.",
    never: "An edge.",
    min: 2,
  },
  "stroke.focus-offset": {
    type: "dimension",
    use: "Space between a control and its focus ring.",
    never: "Space between things.",
  },

  "shadow.control": {
    type: "shadow",
    use: "Seats a button or a field on its ground. May be nothing.",
    never: "Panels: nothing that is part of the page floats.",
  },
  "shadow.overlay": {
    type: "shadow",
    use: "Menus, popovers, toasts.",
    never: "A part of the page.",
  },
  "shadow.dialog": {
    type: "shadow",
    use: "Dialogs and drawers.",
    never: "A part of the page.",
  },

  "motion.fast": duration("A change of state: hover, press, tick, and most of what goes.", 250),
  "motion.normal": duration("Something small opens or comes: menu, tooltip, row, notice.", 400),
  "motion.slow": duration("Something large comes in: dialog, drawer, toast, section.", 700),
  "motion.glide": {
    ...duration("What stays goes to another place: sorted rows, the mark of a selection.", 700),
    optional: true,
  },
  "motion.count": {
    ...duration("A figure, a bar or a line goes to another value.", 1200),
    optional: true,
  },
  "motion.draw": {
    ...duration("A chart is drawn for the first time.", 1600),
    optional: true,
  },
  "motion.page": {
    ...duration("One page goes and the next one comes.", 600),
    optional: true,
  },
  "motion.notice": {
    ...duration("How long it can be seen that something is new, or that it has worked.", 4000),
    optional: true,
  },
  "motion.pulse": {
    ...duration("One beat of what repeats: live, waiting. Faster than this it flickers.", 2400),
    min: 800,
    optional: true,
  },
  "motion.stagger": {
    type: "duration",
    use: "How much later each entry of a list begins than the one before it.",
    never: "Anything that a person waits for. The last entry begins after 400 ms at most.",
    max: 60,
    optional: true,
  },
  "motion.near": {
    type: "dimension",
    use: "How far away something small begins that comes: a row, a menu, a notice.",
    never: "Room between things that stand still.",
    max: 24,
    optional: true,
  },
  "motion.far": {
    type: "dimension",
    use: "How far away something large begins that comes: a page, a dialog, a toast.",
    never: "Room between things that stand still.",
    max: 96,
    optional: true,
  },
  "motion.pressed": {
    type: "number",
    use: "The size of something small while it is pressed, as a part of its own size.",
    never: "Something as wide as a page. It would move under the finger.",
    min: 0.85,
    max: 1,
    optional: true,
  },
  "motion.small": {
    type: "number",
    use: "The size from which something grows that comes, as a part of its own size.",
    never: "Text that is being read.",
    min: 0,
    max: 1,
    optional: true,
  },
  "ease.enter": easing("What comes in."),
  "ease.exit": easing("What goes away."),
  "ease.move": easing("What stays and changes its place, its size or its colour."),
  "ease.spring": {
    type: "cubicBezier",
    use: "What may go past its place a little and come back: a tick, a thumb, a toast, a badge.",
    never: "A fade, a figure or a chart: they would show a value that never was.",
    optional: true,
  },
} as const satisfies Record<string, TokenRole>;

function series(number: number) {
  return {
    type: "color",
    use: `Series ${number}. The order is fixed; a seventh series has the colour \`other\`.`,
    never: "A status, or a rank.",
    contrast: [{ against: ["color.surface.page", "color.surface.panel"], min: 3 }],
  } as const;
}

function gap(use: string) {
  return { type: "dimension", use, never: "Inside a control or a panel.", density: true } as const;
}

function width(what: string) {
  return {
    type: "dimension",
    use: `Largest width of a page, a dialog or a drawer that holds ${what}.`,
    never: "The width of a single control.",
  } as const;
}

function radius(use: string) {
  return {
    type: "dimension",
    use,
    never: "Something larger. What lies inside has a smaller radius than what is around it.",
  } as const;
}

function duration(use: string, max: number) {
  return {
    type: "duration",
    use,
    never: "A delay before a person can go on.",
    max,
  } as const;
}

function easing(use: string) {
  return {
    type: "cubicBezier",
    use,
    never: "Going past its place. That is what `ease.spring` is for.",
  } as const;
}

export type TokenRoleName = keyof typeof tokenRoles;

export const tokenRoleNames = Object.keys(tokenRoles) as TokenRoleName[];

/** The categorical colours of a chart, in the order in which they are used. */
export const seriesRoles = seriesNames.map((number) => `color.chart.series.${number}` as const);

const typographyMembers = [
  "font-family",
  "font-size",
  "font-weight",
  "letter-spacing",
  "line-height",
] as const;

/** The custom properties that carry a role. A typography role has one for each member. */
export function roleProperties(role: TokenRoleName): readonly string[] {
  const property = `--lv-${role.replaceAll(".", "-")}`;
  if (tokenRoles[role].type !== "typography") return [property];
  return typographyMembers.map((member) => `${property}-${member}`);
}
