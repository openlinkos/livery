# Checks

The first two parts are for every project that is built in a style. A style passes them as well, with the example application of this repository. The other parts are for people who make a style.

`AUDIT.md` of a style records the result of each number with the date and the version, and says who judged it. A check that was not done is listed as not done.

## Measured by `livery check`

The command opens every page that it can reach and names each place that fails, with its file and its line. `livery guide checks` prints its rules.

| No. | Check | Passed when | Found by |
| --- | --- | --- | --- |
| 6 | What people do, with the keyboard alone | Everything that a pointer can press can be pressed, and the focus is seen and never lost. In a style, the first three tasks of the rationale can be done | `keyboard`, `focus-style`, `focus-covered` |
| 10 | Main actions | At most one on a page, and one more in an open dialog | `main-action` |
| 14 | Contrast of text on every ground, light and dark | 4.5:1, large text 3:1, also under the pointer and with the focus | `contrast`, `contrast-hover`, `contrast-focus` |
| 17 | What is pressed | At least 24 by 24 pixels with the room around it, and 34 high on a touch screen. What lies behind a bar that stays in the window is measured when it has been scrolled free | `target-size` |
| 18 | Width | From 360 to 1440 pixels no words lie on other words, no button on another, no words are cut off without a sign of it, and nothing goes past the edge. The same holds with names of 60 characters | `overlap`, `truncated`, `overflow`, `long-name` |
| 19 | From loading to loaded | Nothing that was in sight moves | `shift` |
| 25 | The source of a project | Every colour, size, weight, corner and time is a value of the style, every class and value exists, and nothing of an earlier interface is left: no style sheet, no component for which the style has a part, no name | `raw-value`, `unknown-class`, `undeclared-value`, `old-style`, `old-sheet`, `old-component` |

## Shown by `livery look`

The command puts pages of the project beside the pages of the same kind in the style and prints questions. The agent answers them from the pictures, and so can you.

| No. | Check | Passed when | Found by |
| --- | --- | --- | --- |
| 3 | Pages and principles | A page belongs to the same family as the one beside it, and has no box, icon or line that the other would not have | Agent, person |
| 8 | What is seen first | It is what people come to the page for, and what is wrong is found without reading everything. In a style, title, main action and what is wrong are found first in a page that is blurred by 8 pixels | Agent, person |
| 13 | Title and main action on every list | In the same place. The main action may be measured from the title, or from a side of the window when the style ties it to one | Agent, person. In a style, a script |

## Reasons

The scripts of this repository for the checks from here on are `pnpm audit-styles` for the measurements, `pnpm press` for everything that can be pressed, `pnpm pictures` for the pictures, and `pnpm pair` for the pictures of two styles beside each other.

| No. | Check | Passed when | Found by |
| --- | --- | --- | --- |
| 1 | Take twenty values and placements at random and follow each to its reason | Each reaches a fact about the people or their work, and at most three are marked as taste | Agent, person |
| 2 | Principles | Each one rules something out that another good style does | Person |
| 4 | [Difference](difference.md) from every other official style | The three tests are passed | Agent, person |

## Tasks

| No. | Check | Passed when | Found by |
| --- | --- | --- | --- |
| 5 | Go through the first three tasks of the rationale step by step | At each step the right thing is in sight, is recognised, can be reached, and shows its result | Agent |
| 7 | Find what is wrong in a full list | An agent names it first from a picture 1000 pixels wide | Agent |
| 29 | Do each line of [What people can do](capabilities.md) in the example, at its widths | Each has the result that the line names, or `style.json` says that the style has not got it. Nothing required is missing | Script |
| 30 | Press everything in the example that looks as if it could be pressed, at 1440 and 390 pixels | Each press changes what is shown, the address or the focus, or gives a file | Script |

## Appearance

| No. | Check | Passed when | Found by |
| --- | --- | --- | --- |
| 9 | The pages in grey, light and dark | Every state and every choice can still be told apart, and so can the courses of a chart that has several | Agent |
| 11 | Sizes of text, weights and corners | Only those in `promises`, where a size that follows the width of the window is a pair of its smallest and its largest | Script |
| 12 | Rows in view at 1440 by 900 | The number in `promises`, one more or less | Script |
| 15 | Contrast of signs, chart lines, planes of a state and the focus | 3:1, or a word beside it or on it says the same. A word on it has the contrast of number 14 | Script |
| 16 | The rules of WCAG 2.2 AA that axe can check | None broken | Script |
| 20 | Edges of fields | 3:1, or the rationale says what makes a field known as a field, and a person who asks the system for more contrast gets 3:1 | Agent |

## Movement

| No. | Check | Passed when | Found by |
| --- | --- | --- | --- |
| 21 | Every movement against the table in the rationale | Each explains something, and none is longer than `promises` allows | Script, agent |
| 22 | A second press during a movement | It is followed at once, and nothing jumps | Script |
| 23 | Less movement asked for | Nothing moves, and nothing is missing | Script |

## Files

| No. | Check | Passed when | Found by |
| --- | --- | --- | --- |
| 24 | `livery check` in the folder of the style | It finds nothing | Script |
| 26 | Words | One word for one thing, buttons say a verb, an error says what to do | Agent, person |
| 27 | The example under the content security policy `script-src 'self'; style-src 'self'` | It looks the same and works. What the browser reports is named in the rules of the style | Script |
| 28 | A new project outside this repository, made by an agent that was given [the sentence with the page of the style](use.md) alone: one list with its counts | It builds, `livery check` finds nothing, and the page is recognised as the style | Agent |
