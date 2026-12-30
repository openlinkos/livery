/** Every rule that `livery check` measures, in one place: the report, `livery guide checks` and the tests take them from here. */
export interface Rule {
  /** An error ends the command with 1. What has to be looked at does not. */
  level: "error" | "look";
  what: string;
  fix: string;
  /** It counts something on the page as a whole. A page of samples has every kind of button on purpose. */
  ofPage?: boolean;
}

export const rules = {
  "old-sheet": {
    level: "error",
    what: "After a change of style: a style sheet of the project still has rules of the interface before, whatever values they were given since. Without its history in Git nobody can say",
    fix: "Write each page that uses it anew from a recipe, and remove it with the last one: `livery guide <recipe>`",
  },
  "old-component": {
    level: "error",
    what: "After a change of style: a component of the interface before is used and draws itself, and the style has a part that does the same",
    fix: "Use the part of the style in the pages, and remove the component: `livery guide <part>`",
  },
  "changed-style": {
    level: "look",
    what: "After a change of style: a file of the style is not as it was copied",
    fix: "`livery changes` shows the lines. Undo what was only changed for an old page. For any other change give the reason under `exceptions` in .livery/project.json",
  },
  "raw-value": {
    level: "error",
    what: "A colour, a size of text, a weight, a corner or a time is written in a file of the project",
    fix: "Take the value of the style that has this job: `livery guide values`",
  },
  "unknown-class": {
    level: "error",
    what: "A class begins with the prefix of the style, and the style does not have it",
    fix: "Correct the name, or give a class of the project another beginning",
  },
  "undeclared-value": {
    level: "error",
    what: "`var(--name)` names a value that nothing declares",
    fix: "Correct the name: `livery guide values`",
  },
  "old-style": {
    level: "error",
    what: "Something of the interface before is left: its folder, an import, a class, a value or a package",
    fix: "Remove it, or take what the new style has for it",
  },
  contrast: {
    level: "error",
    what: "Text has less than 4.5:1 on its ground, large text less than 3:1. Measured in light and in dark, also in open menus and dialogs",
    fix: "Take a stronger value for the text here",
  },
  "contrast-hover": {
    level: "error",
    what: "The same while the pointer is on a control or a row",
    fix: "The ground changes under the pointer, so the text needs a stronger value there, or the ground a fainter one",
  },
  "contrast-focus": {
    level: "error",
    what: "The same while a control has the focus",
    fix: "Take a stronger value for the text in this state",
  },
  truncated: {
    level: "error",
    what: "Words are cut off or covered by something else, and no ellipsis, no fading and no scrolling says so. At widths from 360 to 1440",
    fix: "Let words that are cut off break into a second line, or cut them with `text-overflow: ellipsis` and show the whole text on the page of the object. When something covers them, give it a place of its own beside them",
  },
  "long-name": {
    level: "error",
    what: "With names of 60 letters words are cut off without a sign, lie on each other or go past the window",
    fix: "Let the name break or end with an ellipsis. In a row of a grid or a flex box it also needs `min-width: 0`",
  },
  overlap: {
    level: "error",
    what: "Words lie on words, or a control on another one. At widths from 360 to 1440, also after folding, sorting and opening",
    fix: "Give both their own room at this width, in the component that places them",
  },
  overflow: {
    level: "error",
    what: "Something goes past the window. At widths from 360 to 1440",
    fix: "Let it become narrower or break into rows. A table that needs its width scrolls in a box of its own. A mark or a button holds a few words: a sentence or a long identifier stands beside it as text",
  },
  squeezed: {
    level: "error",
    what: "A page stands in less than half of a large window, and its fields and lines are narrower there than in a window of 400",
    fix: "Give the page the whole width that is there, or a column as wide as its fields need. Often it stands in the column of a list that this page does not have",
  },
  "uneven-row": {
    level: "look",
    what: "Up to eight parts with numbers break into rows, and the last row is much shorter",
    fix: "Choose the number of columns so that the rows are equal: six parts as 6, 3 and 3, or 2 and 2 and 2",
  },
  "chart-marks": {
    level: "error",
    what: "A chart draws fewer marks than it was given, and the words beside it name the whole number",
    fix: "Give the chart the room that all marks need, let it scroll, or say how many are shown",
  },
  "grey-neighbours": {
    level: "error",
    what: "Two parts of a bar that touch have different hues and the same lightness, so they are one part for somebody who does not see the hue",
    fix: "Take two values that differ in lightness, or put a pattern or a word on one of them",
  },
  "focus-style": {
    level: "error",
    what: "A control looks the same with the focus as without it, compared in two pictures",
    fix: "Give it the ring of the style: `outline: 2px solid var(--focus)`. An `overflow: hidden` around it can cut the ring off",
  },
  "focus-covered": {
    level: "error",
    what: "A bar that stays in the window lies over the control that has the focus",
    fix: "Give what scrolls a `scroll-padding` as high as the bar",
  },
  "target-size": {
    level: "error",
    what: "Something that is pressed is smaller than 24 by 24 pixels and stands close to another, or is less than 34 high on a touch screen",
    fix: "Make the place that is pressed larger. The sign in it can stay as small as it is",
  },
  keyboard: {
    level: "error",
    what: "Something can be pressed with a pointer and not with the keyboard",
    fix: "Make it a button or a link. For a row, make the name in it a link",
  },
  nameless: {
    level: "error",
    what: "A control has no name that a screen reader could say",
    fix: "Give it visible words or an `aria-label` that says what it does",
  },
  shift: {
    level: "error",
    what: "Something in sight moves when the content or the font has come",
    fix: 'Draw what is on its way with the height of what comes: the recipe `loading`. When a page asks for its parts one after the other, show it as loading until those that stand above others are there. Load the font before the page is drawn. "Set up" in the RULES.md of the style says how, and `livery guide start` prints it in a project',
  },
  "main-action": {
    level: "error",
    ofPage: true,
    what: "A page has more than one main action",
    fix: "Leave the one that people come for, and make the others plain buttons",
  },
  "font-missing": {
    level: "error",
    what: "A font of the style did not load, so the words are drawn in a substitute. It is named with its file and with what the request got: a status such as 404, no answer, or a page in place of the file. It is also said when no style sheet of the page declares the font",
    fix: "Correct this first and check again, because everything else in this report was measured in the substitute",
  },
  "file-missing": {
    level: "error",
    what: "A style sheet, a script or a font of the project does not come when a page asks for it. Files of other servers are left out",
    fix: "Let the build write the file and the server send it, or remove what asks for it",
  },
  "page-error": {
    level: "error",
    what: "The page reports an error that nothing catches",
    fix: "Correct it first. Whatever stands on the page after it may be wrong",
  },
} satisfies Record<string, Rule>;

/**
 * It is no rule that is measured. An exception with this name says that somebody has opened by hand what the command
 * could not press, and what was there.
 */
export const notOpened = "not-opened";

export type RuleName = keyof typeof rules;
export const ruleOf = (name: string): Rule =>
  (rules as Record<string, Rule>)[name] ?? { level: "error", what: name, fix: "" };

export const rulesText = () =>
  [
    "# What `livery check` measures",
    "It opens every page that it reaches through links and the addresses in the source, and presses what opens a menu, a dialog, a tab or a fold. Nothing is sent to a server when it presses something.",
    Object.entries(rules)
      .map(
        ([name, rule]) =>
          `- **${name}**${rule.level === "look" ? " (to look at, no error)" : ""}. ${rule.what}. ${rule.fix}.`,
      )
      .join("\n"),
    "What it cannot reach, and what is right for this project alone: `livery guide states`.",
  ].join("\n\n");
