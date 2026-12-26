# A style replaced in a small application, and back

If you want to know what a change of style takes, what it loses and how far the numbers can be trusted, read this. It describes one application on 26 December 2026. One agent replaced Ledger with [Docket](../styles/docket), and another one replaced Docket with [Ledger](../styles/ledger) again. Both worked alone. They knew [Replace the style of a project](../spec/replace.md), what the `livery` command printed, and the files that it copied or pointed to. The second one did not know that the application had been made with Ledger first.

![The overview, the list, a loan and the form with errors: with Ledger, with Docket, and with Ledger again](pictures/loans-1440-light.jpg)

From left to right: with Ledger, with Docket, and with Ledger again. From top to bottom: the overview, the list of loans, one loan, and the form with errors.

## The application

Loans is the desk of a maritime museum that lends objects to other museums and gets them back. It was written for this trial and is not in the repository. A third agent began to build it from [Use a style in a new project](../spec/use.md) and stopped after 23 minutes. The agent that wrote the styles finished it.

| What it has | How much |
| --- | --- |
| Pages | Overview, loans, one loan, objects, one object, couriers, settings, addresses that do not exist |
| Forms | New loan, condition report, courier, settings |
| Data | 23 loans, 40 objects, 26 weeks of climate for each loan |
| Source outside of the style | 33 files, 3,700 lines, React and TypeScript |
| Tests | 40 of the logic, and 57 in a browser that find things by role and name |
| Changes in the copied style | 15 files, 79 lines added and 25 removed |

## The two replacements

| | Ledger to Docket | Docket to Ledger |
| --- | --- | --- |
| Time from start to report | 82 minutes | 63 minutes |
| Tokens, as reported by the tool that ran the agent | 223,000 | 344,000 |
| Calls of tools | 229 | 223 |
| Files and lines changed, without the folders of the styles and the lock file | 44 files, 2,227 lines added and 1,567 removed | 42 files, 1,799 lines added and 1,873 removed |
| Changed in the data | Nothing | Nothing |
| Changed in the logic | 100 lines added, 13 removed | 20 lines added, 1 removed |
| Changed in the copy of the new style | 18 files, 366 lines added and 74 removed | 19 files, 255 lines added and 48 removed |
| Tests in the browser that failed on the first run | 23 of 57 | 8 of 57 |
| Files of tests that were changed | 8 of 9 | 4 of 9 |

At the end both had 0 values, components and packages of the old style, 0 values from outside of the new one, no error of types, and all 97 tests passed. The agent that wrote the styles built both results again and ran types, tests and `livery check` itself, with the same outcome.

The tool that gives the numbers of tokens does not say what it counts. They can be compared with each other and not with a bill.

## Links, fields and handlers

The count before and after names everything that is not where it was. The command was corrected after each replacement, so the table has the numbers of today's command on the same builds.

| | Ledger to Docket | Docket to Ledger |
| --- | --- | --- |
| Pages and states that were counted | 45 | 70 |
| Not where they were | 134 | 187 |
| of these on another page | 97 | 159 |
| of these with their words only, such as a heading that names a group now | 3 | 13 |
| of these nowhere | 34 | 15 |

What is nowhere was looked up one by one. Going to Docket, 24 of the 34 are buttons that unfolded a report, because the reports are shown in full there. The others are the fold of a menu that Docket does not have, other names for "more", "less" and "save", a heading, a label, and four local names in the code. Going back it is five entries of the overview whose words are put together in another way, eight local names in the code, and two texts. No link, no field and no handler was lost without something that does its work, apart from what the next section names.

When the first agent used the command, it named 923 entries for the same change, and nearly all of them were there under a slightly different name. A list of that length is not read. This was the largest fault of the tools.

## What was lost

Going to Docket:

- Counts of zero. A state without loans has no group, so "Late 0" is no longer said.
- The sum of a state while the list is sorted by a column, because its rows no longer stand together.
- The coloured sign for the kind of a loan.
- The town and the day in "Needs somebody".
- Some paths became longer by one press.

Going back to Ledger:

- Ticking rows on a phone. Ledger has no ticks there, so several loans can no longer be handed over at once.
- The next step on the overview. In Ledger an overview changes nothing, so the step is one press further away.
- The list beside the open loan. "Previous", "next" and "16 of 23" stand there in its place.
- Folding a group in a list.
- The number of closed loans is in the filter and no longer in sight.

All of these follow from what the two styles decide. An agent can name them. Whether the project can live with them is a question for a person.

## What needed a judgement

- Eight states had to become seven groups in Docket and six counts in Ledger.
- An order by a column goes across all states. In Docket this gave the weakest page of the application: many slabs with one row each.
- Three dialogs became pages with addresses of their own, and dialogs again on the way back. The addresses stayed.
- A courier had buttons in its row. Docket has no buttons in rows, so a courier got a page.
- The course of a loan from request to return has no part in Ledger. The agent built it from the values of the style.

## What the scripts did not see

All of these were found in pictures, in the code, or by a script that was written for the purpose:

- An open field that could not be read while the pointer was on it, and text with 3.9:1 in a dark menu.
- €1,022k that read €1,022 at 768 pixels.
- A list at 768 pixels that fell apart when its groups were folded. This one was still in the finished application with Docket, from 768 to 900 pixels: the names of the open group could not be seen. It was found after the end, with the corrected tools. Docket is corrected, and the application of the trial is not.
- 16 of 26 bars under the head "Last 26 weeks" at 1280 pixels.
- Six figures as a row of five and a row of one, at 768 pixels.
- The number of filters that are on, hidden on a phone.
- Two parts of a bar that were the same grey without colour.
- Values of charts that a screen reader could not reach, because they were inside an image.

`livery inventory` now names words that are cut off or lie on others, and buttons that lie on each other, in four widths. With it the finished application has one fault with Docket, the list above, and none with Ledger. The other faults need eyes.

## Compared with the original

The original and the application after both replacements were counted at the 31 addresses that need no step. 31 things are not where they were: the 24 buttons for the reports, the names of the buttons for more and less, the count "Returned", the menu at the side of a loan that does not exist, and the label "Written by". In the pictures the overview, the list and the forms have the same composition. Four things are different:

- The coloured signs of the loans did not come back. The first replacement had dropped them, and nothing told the second agent that they had been there.
- Previous and next beside the way back stayed. They came with Docket.
- The second line of a loan says what is the matter with it, as in Docket.
- The new form still begins with the name of the exhibition, as in Docket.

A way back is another replacement. It does not restore what the first one dropped. Keep the commit before a replacement if you may want the old state again.

![On a phone in dark: the overview, the list and a loan, each with Ledger, with Docket, and with Ledger again](pictures/loans-390-dark.jpg)

## What was changed because of it

- The specification: [Replace a style](../spec/replace.md) was written anew after the first replacement, and the second one followed the new text. It left 21 notes of what was unclear, and none of them needed help from outside. They are worked in now.
- The command: steps with fields, keys and the second of a name, a count at phone width, pictures, `livery changes`, names of values that both styles have, words that are cut off, and a comparison that names less that is not lost.
- Docket and Ledger: every correction that a project had to make in its copy and that holds for others. [Changes of Ledger](../styles/ledger/CHANGES.md) lists them.

## What this does not show

- It is one application of about 3,700 lines that an agent had written for a trial. A project of many years has more ways to do one thing.
- Both styles come from the same agent, and their parts have the same names. An interface that is not a Livery style was not replaced.
- The tests found things by role and name. A project whose tests look for classes will have to change more of them.
- No person has judged the pictures or worked with the result.
- All of it ran in Chromium.
- The last corrections of the command and of the styles were made after the second replacement. They were checked with the tests and with a new count of the same builds, and not with a third replacement.
