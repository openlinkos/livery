# Folio: design decisions

A folio is one sheet, and in bookkeeping it is the page of a ledger. This style shows a console as that: one white or nearly black sheet on a quiet ground, ruled rows from edge to edge, words in ink. The person who opens it already knows what they are looking for, so the page is a list with a title and gets out of the way.

This document is above the style sheets. When a value fits no rule here, the value goes or the rule is added.

## What it is for

Consoles in which people run things: machines, services, accounts, secrets, records. They are open all day, most pages are a list or one object from a list, and a person reads a hundred rows for each word that they type. It should feel like a tool that is already warm: dense, sharp, and at once.

It is not for a page that somebody sees once, for long texts, or for a product whose pages are mostly pictures.

## Principles

1. **One sheet.** Everything a page has to say stands on one surface. The navigation and the bar lie on the ground beside it. There is no second level of panels, only lines on the sheet.
2. **Lines, not boxes.** A list goes from one edge of the sheet to the other, and what separates two rows is a line. Something gets a line all around it only if it has no edge of its own and would otherwise float: a drawing, a group of figures, a list beside something else.
3. **Ink first.** Names are ink, what is said about them is a step lighter, and what is only there to help is grey. Weight goes no further than 560. Who squints still sees the names.
4. **Colour means one of two things.** It can be followed or is chosen (the accent), or it is a status. Nothing is coloured to look nice, and what is as it should be stays calm.
5. **Close and exact.** A row is 46 high, a control 30, an edge 24. Things that belong together are 6 to 8 apart, things that do not are 18 or more. When something does not fit, take a word away, not a pixel.
6. **Answer at once.** What a person does has an answer in the same tenth of a second. Movement is there to say where something came from and where it went, and it is over before one could wait for it.

## Colour

Grounds and ink are neutral with a trace of blue, hue 264. Lines and tints are ink with some of it taken away and not greys of their own, so they are right on every ground.

| | Light | Dark |
| --- | --- | --- |
| Ground, sheet, what floats (lightness) | 0.972, 1, 1 | 0.143, 0.178, 0.222 |
| Ink, a step lighter, grey | 0.205, about 0.36, 0.505 | 0.95, about 0.8, 0.68 |
| What tells the sheet from the ground | the step, and a line of 9 % | the step, and a line of 10 % |
| What tells a menu from the sheet | the shadow, and a line of 12 % | the step in lightness, and the line |
| Main action | nearly black with white words | nearly white with black words |

Dark is not light turned around. The steps between the grounds are smaller there because the eye sees them better, status colours are lighter and less strong, and shadows only help where something floats.

**Main action.** It is ink and has no colour. There is one on a page, and it is found because it is the only dark thing. So the accent stays free for what can be followed.

**Accent.** Blue, hue 256 to 260. It is for links, for what is chosen (a tick, a switch, a chosen row), for the focus, and for the first series of a chart. It is a colour of the style and not of a product. A project puts its own there.

**Status.** Green, amber, red and grey are for conditions, blue for what is under way. The small shape beside a word has the colour; the word itself has it only when something is wrong. Then one finds the three red words in a list of a thousand.

**Fields.** Their line has 3:1 against the sheet, which is darker than the lines of buttons. A person has to see where they can type.

## Type

Geist for words and figures, because it is even at 12 to 14 pixels and its figures can stand under each other. Geist Mono is for what a machine reads: addresses, code, logs. It is not for figures in a list.

| Style | Size, line | Weight | For |
| --- | --- | --- | --- |
| Caption | 12, 18 | 400 | heads of a table, notes under a name, times |
| Label | 13, 19.5 | 500 | controls, labels, navigation |
| Body | 13.5, 20.25 | 400 | rows and text |
| Heading | 14.5, 21 | 500 | sections |
| Title | 17, 22 | 560 | the page |
| Figure | 24, 30 | 500, drawn at 450 | the figure of a tile |

The title of a page is not much larger than its text. It says where one is, and the list below it is why one came. A page about one object has a title of 20, because there the name is the content.

Chinese comes from the system, PingFang SC first. It has the same sizes. Lines of text are about one and a half times as high as their size, so that both scripts fit in the same row.

## Space and density

The steps are 4, 8, 14, 16 and 28. The edge of the sheet is 24, and 14 on a phone. What stands above a list always has the same height, so that the first row is at the same place on every page.

Compact is for people who compare many rows: a row is 34 instead of 46 and a control 26 instead of 30. Text keeps its size. Nothing is left out.

A long list scrolls in itself and ends with the sheet. Its heads, its tools and the title stay where they are. When rows are chosen, the list gives up some height for the bar of what can be done with them, so that no row is hidden behind it.

## Shape and depth

Corners are 5 for marks and tags, 8 for controls, 10 for what has a line around it, 12 for the sheet and what floats, 14 for dialogs. What stands in something has the smaller corner.

Only what floats has a shadow. The bar for chosen rows, the bar for unsaved changes and messages are glass, because what is behind them goes on moving. Buttons have the least shadow that still says that they can be pressed.

## Movement

The character is that of a good drawer: a short way, a quick start, a soft stop, no swing. Things come from 4 to 8 pixels away, because they belong where they are. Only what comes from outside of the page travels further.

| Name | Value | For |
| --- | --- | --- |
| `motion.fast` | 120 ms | hover, press, focus, what leaves |
| `motion.normal` | 200 ms | menus, words that change, marks |
| `motion.slow` | 300 ms | dialogs, drawers, what opens to its height |
| `motion.glide` | 320 ms | the mark of what is current, on its way to the next |
| `motion.page` | 340 ms | from page to page |
| `motion.count` | 460 ms | digits that turn |
| `motion.draw` | 900 ms | a line that is drawn |
| `motion.stagger` | 16 ms | from row to row |
| `ease.enter` | `0.23, 1, 0.32, 1` | what comes in |
| `ease.exit` | `0.4, 0, 0.9, 0.5` | what leaves |
| `ease.move` | `0.32, 0.72, 0, 1` | what changes its place |

- **A page** goes in 90 ms and the next one comes up by 6 pixels, while the frame stands still. Rows follow each other by 16 ms, faster than one can count.
- **What is current** has one ground, and it goes from entry to entry: in the navigation, in tabs, in segments, in the pages of a list.
- **Charts** are drawn from the oldest value to the latest, as they were measured. Bars grow from their ground. The dot at the end comes when the line has reached it.
- **Figures** turn like a counter, only the digits that differ.
- **What is new** lies on the colour of a choice for a moment and gives it back slowly.
- **What succeeded** draws its tick in the button that was pressed. **What was refused** shakes twice, by 5 pixels.
- **What is live** sends out a ring three times and is still after that. A page that never rests is hard to read. Only what is under way moves for as long as it takes.

Nothing waits for a movement: a row can be pressed while it comes in. Who asks the system for less movement gets things fading in and out, and nothing travels.

## Icons

Lucide, outlines of 1.75 on a grid of 24, drawn at 16. In a field, a chip or a small button they are 13 to 15, so that they are not louder than the words. In front of a name in a list they stand on a small square of a faint tint, so that rows of different things keep one edge.

A status does not use an icon in a list but a shape of 7 pixels: a disc when it is well, a square for what is under way, a triangle for a warning, a turned square for something wrong, a ring for what nobody knows. They can be told apart without colour.

## Charts and status

Lines are 1.5 thick, grounds under them 10 % of their colour. The first series is the accent, and the next ones are chosen so that neighbours can be told apart without red or green cones. When a series is a status, it has the colour of the status. The grid is as faint as the lines between rows.

In a strip of days, a good day is a low and calm bar, a bad one is higher and full. A day without an answer is a line on the ground.

## Components

What several components share is in `css/families.css` and `css/shared`. A component has a file of its own when it needs more.

- **AppShell.** The bar and the navigation lie on the ground. The sheet is drawn behind the page and not around it, so that lists can go up to its edges. Where an area has no sidebar, the place of its button stays empty, so that the areas never move.
- **PageHeader.** The description stands beside the title, not under it: one line, then the list. With a path above it the page is about one object, and it gets the larger title and a square for its icon.
- **Page.** A page without the frame of the product, for signing in, is a card of 376 pixels in the middle of the ground, with the name of the product as its first line.
- **Table.** It goes to the edges of the sheet, or has a line around it when it stands in something else. The heads are 34 high on the faintest ground there is. The name is ink and 500, all other cells are a step lighter. An open row and what it shows are one sheet: no line between them, the ground of the heads, and a line of ink at the side. Rows under a row hang on a line from its sign.
- **Stat.** Tiles in a grid are one group with lines between them, not cards beside each other.
- **Section.** It has no line around it, except around a drawing, because a drawing has no edges. After a section with fields there is a line across, so that one sees where the next questions begin.
- **Split** and **ListDetail** have one line between their two sides.
- **Lists to pick from**, in a menu, a select, the palette. Where the keyboard is, the row has a tint and a short bar in the accent at its start, because the tint alone is too quiet to be found. In a menu, where the row itself has the focus, it has the ring instead.
- **NavList.** What is current is a tint and stronger ink. It has no colour, because the accent is for what is chosen on the page. In the bar the areas are words without icons on the same tint. A number is small, high and red, because it asks for somebody, and a short line stands where a group begins. In the dark the other areas are a little darker than a note, so that the current one is 3:1 from them.
- **Button.** Every button has a line, the main one is filled with ink. One that destroys is red in words and line; it is filled with red only in the dialog that asks again.
- **Dialog, ConfirmDialog, Drawer.** The main action is the last one in reading direction, as in the head of a page. On a phone a dialog comes up from the foot of the window.
- **Drawer.** It is a sheet with a gap to the window, so that one sees that the page is still there. On a phone there is no room for that, and it fills the window.
- **SegmentedControl.** The chosen segment has a line of 3:1 as well as a ground, because a tint alone is not seen by everybody.
- **Progress.** While nobody knows how far it is, the track has a trace of the accent and a piece of the bar runs along it.
- **CommandPalette.** The line below the field is the focus. A ring around a field that is as wide as the dialog says nothing.
- **Terminal.** It is dark in both modes, until a person has chosen a palette. Words that are found have the even tint of a felt pen, and only the place where one is has a line around it. The palettes are made from the cool grey of the pages, and only `soft-light` is a warm paper, because it is for long hours in a bright room. For `narrow` it has Iosevka, and for `legible` Atkinson Hyperlegible Mono.

## Never

- a card in a card, or a ground under a list
- the accent on something that can neither be followed nor is chosen
- a second filled button on one page
- a coloured word for something that is as it should be
- bold, capitals or wide letters to make something matter
- a shadow under something that does not float
- centred text on a page, except where there is nothing else to show
- movement that swings, that travels far, or that goes on after the thing has happened

## Brand

A project changes the accent: `accent.fill`, `accent.text`, `accent.on-fill`, `focus`, `selection` and the first series of the charts, together, in both modes. The ground of a choice, the ring of the focus and the light behind new rows are made from them and follow.

Keep the lightness: about 0.53 in light and 0.72 in dark, so that words on it and next to it can be read. Choose a hue that is at least 30 degrees away from green 155, amber 64 and red 25.

A logo stands in the `brand` of the AppShell, at most 24 high. The main action stays ink. A project that wants it in its own colour changes `primary.fill` and `primary.on-fill`, and then the accent should not be a second colour beside it.
