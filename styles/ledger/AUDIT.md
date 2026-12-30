# Ledger: what the checks found

Version 2.0.3, 30 December 2026, with the example application. The numbers are those of [Checks](https://github.com/openlinkos/livery/blob/main/spec/checks.md). "Script" means `pnpm test`, `pnpm audit-styles` or `pnpm check-styles`. "Agent" means the agent that made the style, looking at pictures. It judged its own work, and no person has judged anything yet. The results of checks 1, 3, 5, 7, 8, 9, 20, 26 and 28 are of version 1.0.0 and 1.1.0, and those of check 4 of version 1.2.0. The searches by an agent in checks 17 and 19 are of version 1.3.2. What is new since then was looked at in pictures, and these checks were not repeated.

## Reasons

| No. | Result | By |
| --- | --- | --- |
| 1 | Twenty values and placements were drawn at random. Five had no design in them, such as `min-height: 0`. Seven led to a reason. Five did not (a curve, a line height, the ground of the present place, and what a link and a button do under the pointer), and the rationale was completed. Three are taste: two distances and a line height. | Script drew, agent |
| 2 | Not done | |
| 3 | One page broke a rule: the overview had a red entry after amber ones. It was corrected. The list of field parties has no counts, and rule 5 now says when a list needs them. | Agent |
| 4 | Passed against Docket 1.1.0: 10 of 10 pairs with the values exchanged, 10 of 10 without colour and text, and two descriptions that share no sentence. [Its audit](../docket/AUDIT.md#difference-from-ledger) has the details | Script, another agent |

## Tasks

| No. | Result | By |
| --- | --- | --- |
| 5 | Find what is wrong: the first entry of the overview, the counts and the first rows of each list say it. Read one object: state, reason, last hours and figures are in the first window. Find by name: `/` in a list, `⌘K` everywhere. No step failed. | Agent |
| 6 | An experiment is found, opened, read and left with the keyboard, and the focus returns to its name in the list | Script |
| 7 | Named first from a picture 1000 pixels wide: the seismometer array. The agent knew the data, so this has to be repeated by one that does not. | Agent |
| 29 | Passed at 1440 and 390 pixels for 59 of the 61 lines, among them all 54 that are required. A list is not divided into groups, and does not stay beside an open object. `style.json` gives the reasons. That a list has pages is shown with the component alone, because no list of the example is long enough. Before 1.3.0 a tap on a chart, a heartbeat or a band showed no value on a touch screen. This was found by hand, because the script moved a chart with the arrow keys only. It taps and clicks every drawing of values now. At 390 pixels it finds 50 without an answer in the code before the correction, and none after it. A script also reads every page of the example in Chinese at 1440 and 390 pixels and finds no English word. It puts longer names on five of these pages at 1440, 1024, 768 and 390 pixels, and no page name, tab, button or head of a column breaks inside a short name | Script |
| 30 | Failed at first: 34 controls did nothing at 1440 pixels and 22 at 390. 21 and 16 of them were on the pages of single components, and the others were in the application, such as the button that edits a flight. Now passed: 1,721 presses in 366 states at 1440, 1,583 presses in 366 states at 390. The numbers differ by a few from run to run | Script |

## What is seen

| No. | Result | By |
| --- | --- | --- |
| 8 | With a list, an object, the overview and a dark list blurred by 8 pixels, the main action and what is red are found first, then the title. On the overview the blue chart is as strong as the red entries. | Agent |
| 9 | Failed twice. In grey the parts of a bar in a chart looked alike, and every second part is hollow now. Before that, amber bars of a heartbeat looked like green ones in light, and red ones like green ones in dark. The bars got colours of three lightnesses. Now passed in grey, and with simulated blindness to red and to green, in both modes. | Agent |
| 10 | Passed on 80 pictures of 20 screens | Script |
| 11 | Passed. Sizes 12, 13.5, 15, 16, 17, 20, 24 and the display size at 34 and 54; weights 400, 450, 500, 560; corners 2, 4, 6, 8, 10, 12, 14 | Script |
| 12 | 14 rows, as promised | Script |
| 13 | The same place on every list at 1440 pixels | Script |

## What is measured

| No. | Result | By |
| --- | --- | --- |
| 14 | Lowest 4.55:1 in light, 5.71:1 in dark. Before 1.3.2 the chosen day of a calendar had 1.1:1 under the pointer in both modes. No script had tried it there. By APCA, text that is read has at least Lc 69 in light and Lc 55 in dark | Script |
| 15 | In light the green dot has 2.9:1 and the amber one 2.1:1, always beside a word. All others have at least 3:1. The rationale gives the reason, and the numbers for the bars of a heartbeat | Script |
| 16 | Nothing found on 80 pictures of 20 screens | Script |
| 17 | Passed. Before 1.3.0 the head of a `Disclosure` had 32 pixels on a touch screen, and a segment that had the focus could lie behind the bar with the button in the settings. Before 1.3.2 the ring of the focus was cut off on a phone in the menu of a public page and on the contents of a document, and a function that had the focus could stand where its row fades. An agent found this by drawing the ring of every kind of control in 65 pages and 767 states, at both widths and in both modes. That search is not in this repository | Script, agent |
| 18 | Failed at first between the two widths: six figures were a row of five and one at 768 pixels. Now passed at 390, 768, 1280 and 1440 pixels and at 200 per cent. A name of 64 characters breaks into two lines in a list, at 1440 and at 390. It was cut off there before 1.2.0. Before 1.3.0 a long title of a list pushed the filters onto the menu beside it, and four figures of the overview were a row of three and one between 680 and 768 pixels. The names in the lists were measured with 62 characters at 28 widths from 360 to 1440, and nothing is cut off or lies on something else. Before 1.3.1 a long unit was cut off on the overview and in `Figures`, and on a phone the names of columns with a declared width lay over each other. An application of the trials showed both, because the example had no unit longer than "litres" and no width on a column that sorts. It has both now, and `livery check` finds these places in version 1.3.0. An agent also tried units of 34 letters, numbers of seven digits and names of columns of 30 letters at 16 widths from 320 to 1920. That search is not in this repository | Script, agent |
| 19 | Nothing moves when the data comes. `livery check` also holds every font back until the page was drawn without it, at 1440 and at 390 pixels, and finds nothing. An agent compared 51 pages before and after the font came at 37 widths from 360 to 1440. Something went into another line or moved by more than 8 pixels in 84 of these 1,887 comparisons with 1.3.1, and in 34 with 1.3.2. What is left is a line of text, a name or what stands beside it that breaks one word earlier or later. That search is not in this repository | Script, agent |
| 20 | 1.4:1 in light and 1.6:1 in dark, with the reason in section 12 of the rationale. 4.9:1 and more when the system asks for more contrast | Agent |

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
| 25 | Nothing found in the application of check 28. On the example itself, with every state opened: 4 errors and 1 thing to look at in 65 pages and 764 states with version 1.2.0. The check has become stricter since, and found one more in 1.3.1, and one in 2.0.0 before it was published. Now nothing is found and nothing is left out, in 65 pages and 843 states, at 28 widths from 360 to 1440, as a phone, in light and dark. CI repeats the check | Script |
| 26 | Read through once | Agent |
| 27 | Failed at first: the policy refused the rules of the library that rolls the digits, and every count read 0123456789. Corrected, and now passed. The browser still reports the refusal unless the hash from the rules is allowed | Script |
| 28 | A small application of a tree nursery was built with one list. It looks as it should at both widths and in both modes, and `livery check` finds nothing. An application of eight pages was built as well, and given Ledger again after it had had Docket. [Its report](https://github.com/openlinkos/livery/blob/main/trials/loans.md) names what had to be corrected | Another agent |

## Not checked

- With a screen reader, in Safari and in Firefox. All checks ran in Chromium.
- On a real phone. The pictures at 390 pixels come from Chromium with a touch screen.
- With more than a few hundred rows.
- In a language that is written from right to left.
- Replacing an interface that is not a Livery style.
