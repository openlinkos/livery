# Checks

A style passes them with the example application of this repository. A project passes those marked with a P with its own pages. "Who" says who can judge: a script, an agent that looks at pictures, or a person.

The scripts of this repository are `pnpm audit-styles` for the measurements, `livery check` for the files, `pnpm pictures` for the pictures and `pnpm pair` for the pictures of two styles beside each other.

## Reasons

| No. | Check | Passed when | Who |
| --- | --- | --- | --- |
| 1 | Take twenty values and placements at random and follow each to its reason | Each reaches a fact about the people or their work, and at most three are marked as taste | Agent, person |
| 2 | Principles | Each one rules something out that another good style does | Person |
| 3 | Pages and principles (P) | No page does what the principles or the rules exclude | Agent |
| 4 | [Difference](difference.md) from every other official style | The three tests are passed | Agent, person |

## Tasks

| No. | Check | Passed when | Who |
| --- | --- | --- | --- |
| 5 | Go through the first three tasks of the rationale step by step (P) | At each step the right thing is in sight, is recognised, can be reached, and shows its result | Agent |
| 6 | The same with the keyboard alone (P) | All are done and the focus is never lost | Script |
| 7 | Find what is wrong in a full list | An agent names it first from a picture 1000 pixels wide | Agent |
| 29 | Do each line of [What people can do](capabilities.md) in the example, at its widths | Each has the result that the line names, or `style.json` says that the style has not got it. Nothing required is missing | Script |
| 30 | Press everything in the example that looks as if it could be pressed, at 1440 and 390 pixels | Each press changes what is shown, the address or the focus, or gives a file | Script |

## What is seen

| No. | Check | Passed when | Who |
| --- | --- | --- | --- |
| 8 | Blur a page by 8 pixels (P) | Title, main action and what is wrong are found first | Agent |
| 9 | The pages in grey, light and dark (P) | Every state and every choice can still be told apart, and so can the courses of a chart that has several | Agent |
| 10 | Main actions (P) | At most one on a page, and one more in an open dialog | Script |
| 11 | Sizes of text, weights and corners | Only those in `promises`, where a size that follows the width of the window is a pair of its smallest and its largest | Script |
| 12 | Rows in view at 1440 by 900 | The number in `promises`, one more or less | Script |
| 13 | Title and main action on every list (P) | In the same place. The main action may be measured from the title, or from a side of the window when the style ties it to one | Script |

## What is measured

| No. | Check | Passed when | Who |
| --- | --- | --- | --- |
| 14 | Contrast of text on every ground, light and dark (P) | 4.5:1, large text 3:1 | Script |
| 15 | Contrast of signs, chart lines, planes of a state and the focus (P) | 3:1, or a word beside it or on it says the same. A word on it has the contrast of number 14 | Script |
| 16 | The rules of WCAG 2.2 AA that axe can check (P) | None broken | Script |
| 17 | What is pressed (P) | At least 24 by 24 pixels with the room around it, and 34 high on a touch screen. What lies behind a bar that stays in the window is measured when it has been scrolled free | Script |
| 18 | Width (P) | No words lie on other words, no button on another, no words are cut off without a sign of it, and nothing goes past the edge. Look at 390, 768, 1280 and 1440 pixels, and at 200% in a window of 1440. Repeat it with a name of 60 characters | Script, agent |
| 19 | From loading to loaded (P) | Nothing that was in sight moves | Script |
| 20 | Edges of fields | 3:1, or the rationale says what makes a field known as a field, and a person who asks the system for more contrast gets 3:1 | Agent |

## Movement

| No. | Check | Passed when | Who |
| --- | --- | --- | --- |
| 21 | Every movement against the table in the rationale | Each explains something, and none is longer than `promises` allows | Script, agent |
| 22 | A second press during a movement (P) | It is followed at once, and nothing jumps | Script |
| 23 | Less movement asked for (P) | Nothing moves, and nothing is missing | Script |

## Files

| No. | Check | Passed when | Who |
| --- | --- | --- | --- |
| 24 | `livery check` in the folder of the style | It finds nothing | Script |
| 25 | `livery check` in a project (P) | It finds nothing | Script |
| 26 | Words (P) | One word for one thing, buttons say a verb, an error says what to do | Agent, person |
| 27 | The example under the content security policy `script-src 'self'; style-src 'self'` | It looks the same and works. What the browser reports is named in the rules of the style | Script |
| 28 | A new project outside this repository, made with [Use a style](use.md) alone: one list with its counts | It builds, `livery check` finds nothing, and the page is recognised as the style | Agent |

`AUDIT.md` of a style records the result of each number with the date and the version, and says who judged it. A check that was not done is listed as not done.
