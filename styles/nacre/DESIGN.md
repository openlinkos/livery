# Nacre: design decisions

Everything lies on thin planes under one light, and the light falls only on what somebody has to see: where one is, what is chosen, what is wrong. The rest is ink on a plane with an exact edge, set close, so that a whole page of work is in view.

所有内容都放在很薄的平面上，光只有一束，只照到需要看见的地方：现在在哪儿、选中了什么、哪里出了问题。其余的只是墨色的字和一条准确的边，排得紧，一屏就能看完要做的事。

This document is above the style sheets. When a value fits no rule here, the value goes or the rule is added.

## What it is for

Consoles that are open all day and watch something that runs: machines, monitors, alerts, jobs. People read far more there than they write, they compare rows, and they have to find the one line that is wrong. It is not for long texts or for a page that somebody sees once.

## Principles

1. **Light is a sign.** Something is lit because it is current, chosen, focused, new or wrong. If one cannot say why a thing is lit, it is not.
2. **A plane is told by its edge.** One pixel of line, brighter above in the dark and darker below in the light. No plane on a page throws a blurred shadow; only what floats above the page does.
3. **Two depths, and a well.** The frame lies lowest, the page on it, and what belongs together on a plane on the page. Fields, code and logs are cut in. There is no plane on a plane.
4. **What is well is quiet.** A good condition is an outlined sign and a plain word, a warning has a filled sign, a failure a filled sign and a red word. Eight failures in a column are eight red words and not eight red boxes.
5. **As much as one can read.** Room is spent between groups and not inside of them. Words about a title stand beside it, not below.
6. **Movement shows a way.** The light goes from the old place to the new one, digits roll, rows go to where they stand now.

## Colour

All values are OKLCH. Greys, light and ink have one hue, 205 to 215, with so little chroma that one sees grey and not blue. The accent is that hue with chroma.

| | Light | Dark |
| --- | --- | --- |
| Frame, page, plane (lightness) | 0.94, 0.976, 1 | 0.14, 0.174, 0.204 |
| Words: normal, second, third | 0.225, 0.445, 0.505 | 0.945, 0.755, 0.68 |
| Edge of a plane | the lower one is darker | the upper one is brighter |
| Light | teal ink, `0.475 0.078 207` | pale teal, `0.85 0.062 194` |
| Primary action | near black with white words | near white with dark words |

Both modes are drawn by hand and follow the system until somebody chooses. Light is paper: white planes on a cool ground, ink for what matters, colours dark enough to be read as words. Dark is not the same picture turned over: steps of lightness carry the planes, edges are lit, and colours are pale.

**Accent.** For what is current, chosen and focused, for links and for the first series. It fills only small things: a line, a tick, a switch.

**Primary.** The highest contrast there is, and no hue. There is one on a page.

**Status.** Green 158, amber 66 to 82, red 25, blue 264 for what is under way. Red has a ground only in a message, on a button that destroys something, and in a line of a log.

Text has at least 4.5:1 on every ground on which it stands, in both modes.

## Type

Hanken Grotesk for words: open forms, even at 12 and 13 pixels, and digits of one width. Red Hat Mono for addresses, code, logs and the terminal. A person can have Atkinson Hyperlegible Mono in terminals, or Inconsolata where more has to stand in a line. Chinese comes from the system.

| Style | Size, line | Weight |
| --- | --- | --- |
| Caption | 12, 17 | 400 |
| Body, label | 13, 20 | 400, 500 |
| Heading | 14, 20 | 600 |
| Title | 20, 26 | 600 |
| Figure | 24, 28 | 500 |
| Code | 12, 18 | 400 |

Order comes from weight and ink before it comes from size. On a line with several facts the name has weight 500 and full ink, the others are lighter, and what only explains them is lighter still.

## Space and density

Steps of 4, 8, 12, 16 and 20. A control is 28 high and a row 36, or 43 with a second line; in the compact density they are 24 and 28. A plane is padded with 9 and 12. In a window of 1440 by 900 a list shows 16 machines with their descriptions, and the overview its figures, open alerts, latest events and all services.

In little room a row of a table becomes a name with its facts below, two beside each other.

What a row of a table opens lies in a well cut into the plane, and the light goes along its upper edge once when it opens. Rows under a row hang on a line and are not as bright as it.

## Shape and depth

Corners are 4 for marks, 6 for controls, 8 for planes. The page fills the window to its edges, and only the corner where the sidebar and the bar meet is round, because there one sees that it lies on the frame. An area without a sidebar has no such corner.

Glass is for what floats: menus, dialogs, drawers, the bars at the foot. They let a tenth of the page through and blur it. Nothing else is translucent.

## Movement

| Name | Value | For |
| --- | --- | --- |
| `motion.fast` | 130 ms | hover, press, what leaves |
| `motion.normal`, `slow` | 240, 380 ms | what comes, what opens |
| `motion.glide` | 360 ms | light and rows on their way |
| `motion.count`, `draw` | 700, 900 ms | digits, lines and bars |
| `motion.stagger` | 18 ms | from one row to the next |

- **A page opens from above.** Light runs once along its upper edge, then it reaches one plane after the other in the order of reading. What stands on a plane comes with it, charts are drawn, meters fill.
- **One light for a choice.** The line at the current page, area, tab, segment, option and page number goes from the old to the new one. The line of a page lights the side of the plane that the sidebar stands at. The line of an area lights the upper edge, because the areas stand above it, and goes along that edge.
- **Digits** roll, the last one first, and come into focus on the way.
- **Rows** go to their new places after a sort. What is new is lit and calms down in 2.6 seconds.
- **The outcome** of an action runs along the lower edge of the button that was pressed.
- **From page to page** the frame stands still, and the title changes in its place.

Nothing repeats, except while something loads. Everything can be used while it comes in. Who asks the system for less movement gets a fade.

## Icons

Phosphor, regular outlines at 16 pixels. Bold for the smallest signs, such as a tick or an arrow, where a thin line would be lost. Filled for danger, warning and the three signs of a player: a filled sign means that something is asked of somebody.

## Charts and status

A line is 1.5 pixels, an area below it at most a tenth of its colour, and the grid is just seen. The first series has the accent; the others differ in lightness as well as in hue, also for people who see fewer colours. A limit is a dashed line with its name.

In a strip of days, a day that went well is a low mark in a faint green, and one with trouble is more than twice as high in its full colour. A meter is a grey line of 4 pixels and gets a colour with a status.

## Components

What several components share is in `css/families.css`: fields, overlays, dialogs, options, days, tips. `css/charts.css`, `css/calendar.css` and `css/options.css` hold what a few related components draw in the same way. `css/planes.css` says what stands on a plane by itself, and `css/movement.css` what moves in the same way everywhere. Every component has a sheet of its own, except Stack, Inline, Split and Icon, which only arrange or draw something else and have nothing to be seen.

## Never

- a light without a reason that one can say in a word
- a gradient as decoration, on a button, behind a title or in a border
- a blurred shadow under something that lies on the page
- a frame in a frame, or an icon in a box in every row of a list
- a red ground for a word in a table
- colour as the only sign of a condition
- movement that delays an input, or that goes on when nothing happens

## Brand

Change `accent.fill`, `accent.text`, `focus` and `selection` together, and `chart.series.1` with them. Edges, planes and lights are made from the roles and follow. Keep the lightness of the values, and keep the hue away from green, amber, red and blue, which are taken.
