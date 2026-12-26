# Token roles

A token role is a decision that a style takes once and that many components follow. It is named by what it is for. A style gives every role a value of its own, in light and dark, comfortable and compact.

In CSS a role is a custom property: `color.text.muted` is `--lv-color-text-muted`. A type role is five: `--lv-text-body-font-family`, `-font-size`, `-font-weight`, `-letter-spacing`, `-line-height`.

## Rules

- **Colours, distances, sizes, corners, lines, shadows, durations and type come from a role.** The CSS of a component or a style contains no colour. Numbers without a role are for what follows from the drawing itself, such as `50%` for a circle.
- **Take the role by its use, not by its value.** That two roles have the same value in one style says nothing about the next one. If the table says "never for", the next style will show why.
- **A pair belongs together.** Words on `*.fill` have the colour `*.on-fill`. Words on `*.soft` have the colour `*.text` of the same status.
- **What has to be met is met in light and in dark.** The suite computes it. A translucent colour is laid over `color.surface.panel` first.
- **A style may have more tokens** for its own rules, under its own name: `--paper-grain`, not `--lv-grain`. A property that starts with `--lv-` and is no role is an error.
- **A component's private values** start with `--_`. They hold in one file.
- Mode and density are set on the document by `LiveryProvider`, as `data-mode` and `data-density`. An element can have `data-density` as well: the values then change for what is in it.
- **What a person has chosen for terminals stands on the terminal**, as `data-palette` and `data-font`, and changes `color.terminal` and `font.terminal` there. A style has values for every word: [the style package](style-package.md#what-a-person-chooses-for-terminals).

## Colour

### Surfaces

What things stand on. A light style does not have to make panels lighter than the page, nor a dark one.

<!-- generated: tokens color.surface -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `color.surface.page` | The page behind everything. | A control or a menu. |  |
| `color.surface.panel` | A part of the page that stands for itself: card, table, chart, sidebar. | Something that floats above the page. |  |
| `color.surface.sunken` | What lies deeper than its surroundings: table head, code, footer of a dialog. | Something that can be pressed. |  |
| `color.surface.overlay` | What opens above the page: menu, popover, dialog. | A part of the page. |  |
| `color.surface.control` | The ground of a field and of an ordinary button. | A panel. |  |
| `color.surface.inverse` | The one ground with light and dark exchanged: tooltip. | Dark mode. That is another set of values, not another role. |  |

<!-- /generated -->

### Text and lines

<!-- generated: tokens color.text color.border -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `color.text.default` | Titles, names, values, and what a person types. | A line that only adds detail. | 4.5:1 on every surface but the inverse, `color.hover`, `color.selection`, `color.chart.tooltip` |
| `color.text.muted` | Descriptions, labels of facts, icons beside words. | Disabled controls. | 4.5:1 on every surface but the inverse, `color.hover`, `color.selection`, `color.chart.tooltip` |
| `color.text.subtle` | Hints, placeholders, times, units. | Anything a person has to read to go on. | 4.5:1 on every surface but the inverse, `color.hover`, `color.selection`, `color.chart.tooltip` |
| `color.text.disabled` | Words on a control that is not available. | Anything that can be used. | 3:1 on `color.surface.page`, `color.surface.panel`, `color.surface.control` |
| `color.text.inverse` | Words on the inverse surface. | Words on a fill. Every fill has its own `on-fill`. | 4.5:1 on `color.surface.inverse` |
| `color.border.hairline` | Lines between rows and around panels. The one line tone of a page. | The edge of a field, or the only sign that something can be pressed. |  |
| `color.border.control` | The edge of a field, a checkbox, a radio button. | Dividing content. | 3:1 on `color.surface.page`, `color.surface.panel`, `color.surface.overlay`, `color.surface.control` |

<!-- /generated -->

### Focus, pointer, selection

<!-- generated: tokens color.focus color.hover color.selection color.scrim -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `color.focus` | The ring around what has the keyboard focus. | Hover, selection, errors. | 3:1 on every surface but the inverse, `color.selection` |
| `color.hover` | Ground of a row, an option or a quiet button under the pointer. | Something that stays when the pointer leaves. |  |
| `color.selection` | Ground of what is chosen: a row, an option, the current entry of the navigation, marked text. | A status. |  |
| `color.scrim` | What covers the page behind a dialog. | Making something look disabled. |  |

<!-- /generated -->

### Primary action and accent

`primary` is the one action that a page is about. `accent` is the colour by which one recognises the product; links and what is switched on have it. A style may give both the same value.

<!-- generated: tokens color.primary color.accent -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `color.primary.fill` | The main action. | Anything that is not an action. |  |
| `color.primary.on-fill` | Words and icons on that fill. | Anything on another ground. | 4.5:1 on `color.primary.fill` |
| `color.accent.fill` | What is on or filled in: a switch, a ticked box, progress, the mark of the current tab. | A status, or large areas. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.accent.on-fill` | The tick or the words on that fill. | Anything on another ground. | 4.5:1 on `color.accent.fill` |
| `color.accent.text` | Links, and the current entry of a list. | Emphasis in a sentence. | 4.5:1 on every surface but the inverse, `color.selection` |

<!-- /generated -->

### Status

<!-- generated: tokens color.status -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `color.status.neutral.text` | Words and icons that say that there is nothing to judge. | Words that only want attention. | 4.5:1 on every surface but the inverse, `color.status.neutral.soft` |
| `color.status.neutral.soft` | Quiet ground of a badge, a notice or a row that says that there is nothing to judge. | The ground of a page, or decoration. |  |
| `color.status.neutral.fill` | A dot, a bar or a tick that says that there is nothing to judge. | The ground of longer text. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.status.neutral.on-fill` | Words and icons on that fill. | Anything on another ground. | 4.5:1 on `color.status.neutral.fill` |
| `color.status.info.text` | Words and icons that say that something is under way or worth knowing. | Words that only want attention. | 4.5:1 on every surface but the inverse, `color.status.info.soft` |
| `color.status.info.soft` | Quiet ground of a badge, a notice or a row that says that something is under way or worth knowing. | The ground of a page, or decoration. |  |
| `color.status.info.fill` | A dot, a bar or a tick that says that something is under way or worth knowing. | The ground of longer text. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.status.info.on-fill` | Words and icons on that fill. | Anything on another ground. | 4.5:1 on `color.status.info.fill` |
| `color.status.success.text` | Words and icons that say that all is as it should be. | Words that only want attention. | 4.5:1 on every surface but the inverse, `color.status.success.soft` |
| `color.status.success.soft` | Quiet ground of a badge, a notice or a row that says that all is as it should be. | The ground of a page, or decoration. |  |
| `color.status.success.fill` | A dot, a bar or a tick that says that all is as it should be. | The ground of longer text. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.status.success.on-fill` | Words and icons on that fill. | Anything on another ground. | 4.5:1 on `color.status.success.fill` |
| `color.status.warning.text` | Words and icons that say that somebody should look. | Words that only want attention. | 4.5:1 on every surface but the inverse, `color.status.warning.soft` |
| `color.status.warning.soft` | Quiet ground of a badge, a notice or a row that says that somebody should look. | The ground of a page, or decoration. |  |
| `color.status.warning.fill` | A dot, a bar or a tick that says that somebody should look. | The ground of longer text. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.status.warning.on-fill` | Words and icons on that fill. | Anything on another ground. | 4.5:1 on `color.status.warning.fill` |
| `color.status.danger.text` | Words and icons that say that something is broken, or that an action destroys. | Words that only want attention. | 4.5:1 on every surface but the inverse, `color.status.danger.soft` |
| `color.status.danger.soft` | Quiet ground of a badge, a notice or a row that says that something is broken, or that an action destroys. | The ground of a page, or decoration. |  |
| `color.status.danger.fill` | A dot, a bar or a tick that says that something is broken, or that an action destroys. | The ground of longer text. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.status.danger.on-fill` | Words and icons on that fill. | Anything on another ground. | 4.5:1 on `color.status.danger.fill` |

<!-- /generated -->

### Charts

<!-- generated: tokens color.chart -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `color.chart.grid` | Lines behind the marks. | A line that means something, such as a limit. |  |
| `color.chart.axis` | Labels of an axis and of a mark. | The marks. | 4.5:1 on `color.surface.page`, `color.surface.panel`, `color.chart.band` |
| `color.chart.track` | The empty part of a meter or a progress bar. | A value. |  |
| `color.chart.band` | A marked stretch of time or range of values behind the marks. | A series. |  |
| `color.chart.tooltip` | Ground of the card with the values under the pointer. | The tooltip of a control. |  |
| `color.chart.series.1` | The first series, and the only one when there is one. | A status. A chart that shows a status uses the status fills. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.chart.series.2` | Series 2. The order is fixed; a seventh series has the colour `other`. | A status, or a rank. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.chart.series.3` | Series 3. The order is fixed; a seventh series has the colour `other`. | A status, or a rank. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.chart.series.4` | Series 4. The order is fixed; a seventh series has the colour `other`. | A status, or a rank. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.chart.series.5` | Series 5. The order is fixed; a seventh series has the colour `other`. | A status, or a rank. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.chart.series.6` | Series 6. The order is fixed; a seventh series has the colour `other`. | A status, or a rank. | 3:1 on `color.surface.page`, `color.surface.panel` |
| `color.chart.series.other` | The seventh series and all after it, together. Quieter than the six. | A series with an entry of its own in the legend. | 3:1 on `color.surface.page`, `color.surface.panel` |

<!-- /generated -->

- Series take the colours in their order, and a thing keeps its colour when others are hidden. The seventh and all after it are one series, "Other".
- Neighbours in the order differ by at least 0.15 in OKLab, and by 0.08 for people without red or green cones. Every series also has a name in words beside it.
- A series never has the colour of a status. A chart that shows statuses takes the status colours, for all of its series.

### Terminal

<!-- generated: tokens color.terminal -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `color.terminal.background` | The screen of a terminal. | Code on a page. That is the sunken surface. |  |
| `color.terminal.foreground` | Text without a colour of its own. | Anything outside a terminal. | 7:1 on `color.terminal.background`; 4.5:1 on `color.terminal.selection` |
| `color.terminal.cursor` | The cursor. | Anything else. | 3:1 on `color.terminal.background` |
| `color.terminal.selection` | Ground of marked text in a terminal. | Marked text elsewhere. |  |
| `color.terminal.black` | ANSI black. | Anything outside a terminal. |  |
| `color.terminal.red` | ANSI red. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.green` | ANSI green. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.yellow` | ANSI yellow. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.blue` | ANSI blue. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.magenta` | ANSI magenta. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.cyan` | ANSI cyan. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.white` | ANSI white. | Anything outside a terminal. |  |
| `color.terminal.bright-black` | ANSI bright black. | Anything outside a terminal. | 3:1 on `color.terminal.background` |
| `color.terminal.bright-red` | ANSI bright red. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.bright-green` | ANSI bright green. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.bright-yellow` | ANSI bright yellow. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.bright-blue` | ANSI bright blue. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.bright-magenta` | ANSI bright magenta. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.bright-cyan` | ANSI bright cyan. | Anything outside a terminal. | 4.5:1 on `color.terminal.background` |
| `color.terminal.bright-white` | ANSI bright white. | Anything outside a terminal. |  |

<!-- /generated -->

## Type

<!-- generated: tokens font text -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `font.sans` | Everything people wrote. | IDs and numbers that are compared digit by digit. |  |
| `font.mono` | What a machine wrote: IDs, versions, times, commands, logs. | Decoration. |  |
| `font.terminal` | The text of a terminal. A person can choose another for it. | Anything outside a terminal. |  |
| `text.caption` | Help, hints, heads of tables, the second line of a row. | Running text. | at least 12px; line height at least 1.4 |
| `text.body` | Running text, cells, fields. | Titles. | at least 13px; line height at least 1.5 |
| `text.label` | The same size as the body and stronger: names, labels, buttons. | Whole sentences. | at least 13px; line height at least 1.4 |
| `text.heading` | Title of a section, a card, a dialog. | The title of the page. | at least 14px; line height at least 1.35 |
| `text.title` | Title of the page. One on each page. | Anything else. | at least 16px; line height at least 1.3 |
| `text.figure` | A number that is the point of its tile. | Words. | at least 18px; line height at least 1.1 |
| `text.code` | What a machine wrote, in a line or a block. | Emphasis. | at least 12px; line height at least 1.4 |

<!-- /generated -->

- Figures that are compared stand under each other: `font-variant-numeric: tabular-nums`.
- The font lists end with a generic family and contain families for Chinese. The build takes the tracking off Chinese, Japanese and Korean text.

## Space

<!-- generated: tokens space -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `space.tight` | Between parts of one thing: icon and word, name and second line. | Inside a control or a panel. | follows the density |
| `space.close` | Between things used together: the buttons of a row. | Inside a control or a panel. | follows the density |
| `space.normal` | Between entries of one group: the fields of a form. | Inside a control or a panel. | follows the density |
| `space.wide` | Between groups: cards, panels, columns. | Inside a control or a panel. | follows the density |
| `space.section` | Between sections of a page. | Inside a control or a panel. | follows the density |
| `space.control` | Inside a control, at its two ends. | Between things. | follows the density |
| `space.panel` | Inside a panel, a dialog, a cell at the edge of a table. | Between things. | follows the density |

<!-- /generated -->

## Sizes

<!-- generated: tokens size -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `size.control` | Height of every button, field and tab. What stands in one row has one height. | Height of a row in a list. | at least 24px; follows the density |
| `size.row` | Lowest height of a row in a table, a list or a menu. | Height of a control. | at least 24px; follows the density |
| `size.icon` | Width and height of an icon beside words. | Pictures. | at least 12px; at most 24px |
| `size.sidebar` | Width of the navigation beside the page. | The side part of a page. That has a share of the width. |  |
| `size.narrow` | Largest width of a page, a dialog or a drawer that holds a question, a short form, text to read. | The width of a single control. |  |
| `size.regular` | Largest width of a page, a dialog or a drawer that holds a form with two columns, the facts of one object. | The width of a single control. |  |
| `size.wide` | Largest width of a page, a dialog or a drawer that holds a table or a chart. | The width of a single control. |  |

<!-- /generated -->

## Corners, lines, shadows

<!-- generated: tokens radius stroke shadow -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `radius.mark` | Small things: checkbox, tag, key hint, an option in a menu. | Something larger. What lies inside has a smaller radius than what is around it. |  |
| `radius.control` | Buttons and fields. | Something larger. What lies inside has a smaller radius than what is around it. |  |
| `radius.panel` | Panels, menus, dialogs. | Something larger. What lies inside has a smaller radius than what is around it. |  |
| `stroke.hairline` | Width of every line and edge. | The focus ring. | at least 0.5px; at most 2px |
| `stroke.focus` | Width of the focus ring. | An edge. | at least 2px |
| `stroke.focus-offset` | Space between a control and its focus ring. | Space between things. |  |
| `shadow.control` | Seats a button or a field on its ground. May be nothing. | Panels: nothing that is part of the page floats. |  |
| `shadow.overlay` | Menus, popovers, toasts. | A part of the page. |  |
| `shadow.dialog` | Dialogs and drawers. | A part of the page. |  |

<!-- /generated -->

## Movement

[Movement](motion.md) says when each of them is used, and what a rule can count with beside them. The first three, and the curves for coming, going and moving, are the style's own. The others have a quiet value in the base, and give a style its character.

<!-- generated: tokens motion ease -->

| Role | For | Never for | Has to meet |
| --- | --- | --- | --- |
| `motion.fast` | A change of state: hover, press, tick, and most of what goes. | A delay before a person can go on. | at most 250ms |
| `motion.normal` | Something small opens or comes: menu, tooltip, row, notice. | A delay before a person can go on. | at most 400ms |
| `motion.slow` | Something large comes in: dialog, drawer, toast, section. | A delay before a person can go on. | at most 700ms |
| `motion.glide` | What stays goes to another place: sorted rows, the mark of a selection. | A delay before a person can go on. | at most 700ms; may be left to the base |
| `motion.count` | A figure, a bar or a line goes to another value. | A delay before a person can go on. | at most 1200ms; may be left to the base |
| `motion.draw` | A chart is drawn for the first time. | A delay before a person can go on. | at most 1600ms; may be left to the base |
| `motion.page` | One page goes and the next one comes. | A delay before a person can go on. | at most 600ms; may be left to the base |
| `motion.notice` | How long it can be seen that something is new, or that it has worked. | A delay before a person can go on. | at most 4000ms; may be left to the base |
| `motion.pulse` | One beat of what repeats: live, waiting. Faster than this it flickers. | A delay before a person can go on. | at least 800ms; at most 2400ms; may be left to the base |
| `motion.stagger` | How much later each entry of a list begins than the one before it. | Anything that a person waits for. The last entry begins after 400 ms at most. | at most 60ms; may be left to the base |
| `motion.near` | How far away something small begins that comes: a row, a menu, a notice. | Room between things that stand still. | at most 24px; may be left to the base |
| `motion.far` | How far away something large begins that comes: a page, a dialog, a toast. | Room between things that stand still. | at most 96px; may be left to the base |
| `motion.pressed` | The size of something small while it is pressed, as a part of its own size. | Something as wide as a page. It would move under the finger. | at least 0.85; at most 1; may be left to the base |
| `motion.small` | The size from which something grows that comes, as a part of its own size. | Text that is being read. | at least 0; at most 1; may be left to the base |
| `ease.enter` | What comes in. | Going past its place. That is what `ease.spring` is for. |  |
| `ease.exit` | What goes away. | Going past its place. That is what `ease.spring` is for. |  |
| `ease.move` | What stays and changes its place, its size or its colour. | Going past its place. That is what `ease.spring` is for. |  |
| `ease.spring` | What may go past its place a little and come back: a tick, a thumb, a toast, a badge. | A fade, a figure or a chart: they would show a value that never was. | may be left to the base |

<!-- /generated -->

## What is the same in every style

What is above what, and at which width something changes, are part of the behaviour. No style decides them. The layers are custom properties in the base. A media query cannot read a property, so the widths are repeated in it, and the suite accepts no others.

<!-- generated: constants -->

| Layer | z-index | What is on it |
| --- | --- | --- |
| `--lv-layer-sticky` | 10 | Heads and columns that stay while the rest scrolls. |
| `--lv-layer-overlay` | 100 | Everything of the families overlay and dialog, tooltips included. |
| `--lv-layer-toast` | 200 | Toasts, which a dialog must not cover. |

| Breakpoint | Width | What changes |
| --- | --- | --- |
| `narrow` | 40rem | Below it: one column, and dialogs fill the window. |
| `medium` | 64rem | Below it: the sidebar is hidden behind a button. |

Smallest target: 24 by 24 CSS pixels.

<!-- /generated -->

Prefer `@container` to `@media`: a component can stand in a drawer. Only what fills the window asks how wide the window is.
