# Docket: what the checks found

Version 2.0.4, 30 December 2026, with the example application. The numbers are those of [Checks](https://github.com/openlinkos/livery/blob/main/spec/checks.md). "Script" means `pnpm test`, `pnpm audit-styles` or `pnpm check-styles`. "Agent" means the agent that made the style, looking at pictures. "Another agent" means a vision model that saw only the pictures and was not told which style is which. No person has judged anything yet. The results of checks 1, 3, 5, 7, 8, 9, 20, 26 and 28 are of version 1.0.0, and those of check 4 of version 1.1.0. The searches by an agent in checks 15 and 19 are of version 1.2.2. What is new since then was looked at in pictures, and these checks were not repeated.

## Reasons

| No. | Result | By |
| --- | --- | --- |
| 1 | Twenty values and placements were drawn at random. Nine had no design in them, such as `display: flex`. Five led to a reason. Three did not (the thickness of a chart line, the underline of a link, the height of the public picture), and the rationale was completed. Two are taste, both distances. One was a mistake: the link that skips the navigation had the colour of the main action, against principle 4. It was corrected. | Script drew, agent |
| 2 | Not done | |
| 3 | Two pages broke a rule. A chart without a single value was an empty plane, and now says "No readings yet" in large words. A message covered the bar at the foot on a phone, and now stands above it. | Agent |
| 4 | Passed against Ledger 1.2.0. See the next section | Script, another agent |

## Difference from Ledger

| Test | Result |
| --- | --- |
| Values exchanged | 10 of 10 pairs. The pages of Ledger in the colours, the font and the corners of Docket beside the real Docket, in both modes. Each pair in a random order, with one picture of Docket as the pattern |
| Without colour and text | 10 of 10 pairs. Both styles in grey, with bars for text |
| In words | One agent described both styles from the pictures of the pairs, without colour, font or radius. The descriptions share no sentence |

[Values exchanged](audit/values.jpg) shows Ledger with the values of Docket on the left and Docket on the right. [Without colour and text](audit/blocks.jpg) shows Ledger on the left and Docket on the right. `pnpm pair docket ledger --out <folder>` takes all of them again.

One vision model named all twenty pairs, and the pattern showed it what to look for. That is easier than what a person does who has seen a style once. The column of functions and the bar at the foot gave the answer at the first look. The pairs in grey show the same ten screens as the pairs in colour, which the model had seen before.

## Tasks

| No. | Result | By |
| --- | --- | --- |
| 5 | Take in a matter, decide it, take the next: the first page has the most pressing one open, its answer is at the end of the foot, and the next is one press away. See what waits: the column beside it. Compare many: a press on the head of a column. No step failed. An order across all groups is not possible, as section 13 of the rationale says | Agent |
| 6 | An experiment is found, opened, decided, followed by the next one and left with the keyboard, and the focus returns to its row | Script |
| 7 | Named first from a picture 1000 pixels wide: the seismometer array, because of the plane of its group, and then the two with gaps. The same agent could not tell what the depth of a cut in a silhouette means, and took "90%" beside a stopped experiment for a good sign at first | Another agent |
| 29 | Passed at 1440 and 390 pixels for 59 of the 61 lines, among them all 54 that are required. One of the 59 is done in another way: a row has no buttons, and what can be done with one thing stands at the foot after a tick. An order across all groups and a row that unfolds are missing, and `style.json` gives the reasons. That a list has pages is shown with the component alone, because no list of the example is long enough. Before 1.2.0 a tap on a chart or a silhouette showed no value on a touch screen. This was found by hand, because the script moved a chart with the arrow keys only. It taps and clicks every drawing of values now. At 390 pixels it finds 48 without an answer in the code before the correction, and none after it. A script also reads every page of the example in Chinese at 1440 and 390 pixels and finds no English word. It puts longer names on five of these pages at 1440, 1024, 768 and 390 pixels, and no page name, tab, button or head of a column breaks inside a short name | Script |
| 30 | Failed at first: 40 controls did nothing at 1440 pixels and 40 at 390. 29 of each were on the pages of single components, and the others were in the application, such as the button that edits a flight. Now passed: 1,696 presses in 483 states at 1440, 1,727 presses in 502 states at 390. The numbers differ by a few from run to run | Script |

## What is seen

| No. | Result | By |
| --- | --- | --- |
| 8 | With the desk, a list, a matter and a dark list blurred by 8 pixels, the planes of what is wrong, the main action and the title are found first, in this order | Agent |
| 9 | Failed at first: in grey, the planes of "wrong" and "soon" had the same tone in dark, and the first and third course of a chart in both modes. Their lightness was changed. Now passed in grey, where each state has its word too, and with simulated blindness to red and to green | Agent |
| 10 | Passed on 80 pictures of 20 screens | Script |
| 11 | Passed. Sizes 13, 15, 20, 32, 40, 56, the name of a matter at 44 to 87, and one word that fills a plane at 68 to 274; weights 470, 650, 780; corners 22 | Script |
| 12 | 13 rows, as promised | Script |
| 13 | The same place on every list at 1440 pixels, 20 from the right edge of the window and in the bar at the foot | Script |

## What is measured

| No. | Result | By |
| --- | --- | --- |
| 14 | Failed before 1.2.0. `livery check` with every state opened found 13 places with 3.1:1 to 4.4:1, and the pairs that the script knew had passed. 12 of the 13 were in dark, on the plane of a state or on what lies over a page. Now passed: the lowest is 5.05:1 in light and 4.98:1 in dark for those pairs. A test computes every ink on every plane, under everything that can lie there, and the lowest is 4.6:1. Before 1.2.2 the chosen day of a calendar had 1.5:1 under the pointer, and the button in the field for files 4.0:1 in dark. The test did not know that a button can stand in a filled field or in a row under the pointer, and it does now. By APCA, text that is read has at least Lc 57 in light and Lc 71 in dark | Script |
| 15 | Lowest 3.5:1 in light and 4.5:1 in dark. Before 1.2.2 the ring of the focus had 1.1:1 in light on the present function, and parts of six other rings fell on a plane of their own tone, were cut off or were covered. An agent then drew the ring of every kind of control in 59 pages and 722 states, at both widths and in both modes, and looked at each that was weaker than the others. That search is not in this repository, and `livery check` finds a ring that has nearly no contrast. Before 2.0.4 the ring on a button in a field that is wrong had 2.2:1 in a dialog in light. `livery check` found that in a real product, and the example has such a dialog now. The planes of "soon" and "well" have 1.6:1 to 1.7:1 against the page in light, with their word on them. The rationale gives the reason | Script, agent |
| 16 | Nothing found on 80 pictures of 20 screens | Script |
| 17 | Passed. Before 1.2.0 what had the focus could lie behind the bar at the foot or the row of functions on a phone, in 27 pages and states | Script |
| 18 | Failed at first between the two widths. At 768 pixels a list fell apart when its groups were folded, and at 1280 the names of the two parts of a chart were cut. On a phone the way to the next flight lay under the button of the menu, which no check saw until buttons were looked at too. Now passed at 390, 768, 1280 and 1440 pixels and at 200 per cent. A name of 61 characters breaks into two lines at 1440 and into three at 390 on its page, and into three lines in a list at both widths. It was cut off there before 1.1.0. Before 1.2.0 a chart kept its page 8 pixels wider than a window that had become narrower, the units of three figures were cut at 360 pixels and those of two courses at 1160, the names of steps were cut between 960 and 1160, and the form for a sample stood in a column of 336 pixels. `livery check` reported one unit, and only on the machine of CI. An agent found the rest with a search of all pages at 14 widths, which is not in this repository. Four columns of long words in `Lines` went past the edge at 390 pixels, which an agent met in an application of its own. Tests hold these places. Before 1.2.1 the names of the parts of the open amount on the first page were cut when it had an amount before beside them, and `livery check` finds that in version 1.2.0 since the example has one. With units of 34 letters, numbers of seven digits and names of columns of 30 letters, at 16 widths from 320 to 1920, an agent found five more places: a long number on the first page, in `Poster` and in the figures of the public page, words in place of a number in `Figures`, and the names of columns. They are corrected, and that search is not in this repository. Before 2.0.4 the end of "Monitoring" was covered in the row of functions on a phone, when an application had seven of them. `livery check` found that in a real product as well, and the example has such a row now | Script, agent |
| 19 | Nothing moves when the data comes. Before 1.2.0 the pages of three matters moved by up to 59 pixels on a phone when the font came. Before 1.2.2 a head of a list went into another line on a phone when the font came. `livery check` finds that in 1.2.1, because it holds every font back until the page was drawn without it, at 1440 and at 390 pixels. It finds nothing now. An agent also compared 44 pages before and after the font came at 37 widths from 360 to 1440. Something went into another line or moved by more than 8 pixels in 100 of these 1,628 comparisons with 1.2.1, and in 24 with 1.2.2. What is left is a line of text or a name that breaks one word earlier or later, and the unit beside the number of one `Poster`, which moves by 11 pixels. That search is not in this repository | Script, agent |
| 20 | 1.2:1 in light and 1.4:1 in dark, with the reason in section 12 of the rationale. When the system asks for more contrast, a line of ink goes around each field | Agent |

## Movement

| No. | Result | By |
| --- | --- | --- |
| 21 | None is longer than 900 ms, apart from what repeats while something goes on. Each has its line in the table of the rationale | Script, agent |
| 22 | A second press during the movement of a page is followed | Script |
| 23 | Nothing moves and nothing is missing | Script |

## Files

| No. | Result | By |
| --- | --- | --- |
| 24 | Nothing found | Script |
| 25 | On the example itself, with every state opened: 23 errors in 59 pages and 717 states with version 1.1.0. The check has become stricter since, and found four more in 1.2.1. Now nothing is found and nothing is left out, in 62 pages and 814 states, at 28 widths from 360 to 1440, as a phone, in light and dark. CI repeats the check. An application that was built in Docket 1.0.0 by another agent was not checked again with this version | Script |
| 26 | Read through once | Agent |
| 27 | Passed without an exception | Script |
| 28 | A small application of bridge inspections was built with two lists and one matter. It looks as it should at both widths and in both modes, and `livery check` finds nothing. The agent that built it corrected two things in the style: the height of a short list, and the edge of names on a phone. Both corrections are in the style now. An application of eight pages was then given Docket in place of Ledger, and [its report](https://github.com/openlinkos/livery/blob/main/trials/loans.md) names what was lost and what had to be corrected | Another agent |

## Not checked

- With a screen reader, in Safari and in Firefox. All checks ran in Chromium.
- On a real phone. The pictures at 390 pixels come from Chromium with a touch screen.
- Whether the large planes tire somebody who has them open all day.
- With more than a few hundred rows.
- In a language that is written from right to left, and in Chinese beyond single names.
