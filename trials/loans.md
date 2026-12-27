# A style replaced in a small application, and back

This is the record of a change of style in one application, on 26 December 2026. One agent replaced Ledger with [Docket](../styles/docket), and another one replaced Docket with [Ledger](../styles/ledger) again. The first change took 82 minutes and the second 63. After each of them all 97 tests passed, and no value, component or package of the old style was left.

Both agents worked alone. They had [Replace the style of a project](../spec/replace.md), what the `livery` command printed, and the files that it copied or pointed to. The second one did not know that the application had been made with Ledger first.

![The overview, the list, a loan and the form with errors: with Ledger, with Docket, and with Ledger again](pictures/loans-1440-light.jpg)

From left to right: with Ledger, with Docket, and with Ledger again. From top to bottom: the overview, the list of loans, one loan, and the form with errors.

## The application

Loans is the desk of a maritime museum that lends objects to other museums and gets them back. Agents wrote it for this trial, with Ledger. It is not in the repository.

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
| Tests that passed at the end | 97 of 97 | 97 of 97 |
| Values, components and packages of the old style left | 0 | 0 |
| Values from outside of the new style | 0 | 0 |

Most changes in the tests are another way to the same thing, for example to a form that has become a page. The others follow from decisions of Docket that are named below.

The agent that wrote the styles built both results again and ran types, tests and `livery check` itself, with the same outcome. The numbers of tokens come from the tool that ran the agents, and serve to compare the two changes with each other.

## Links, fields and handlers

`livery compare` lists everything that is not where it was. These numbers are from today's command on both builds.

| | Ledger to Docket | Docket to Ledger |
| --- | --- | --- |
| Pages and states that were counted | 45 | 70 |
| Things that stand on another page now | 97 | 159 |
| Things that are there as words only, such as a heading that names a group now | 3 | 13 |

The other entries of the list were looked up one by one. They are new names for the same button, texts that are put together in another way, a heading, a label, local names in the code, and the differences in the next section. Apart from these differences, every link, field and handler has something that does its work.

## What the two styles decide differently

An agent names these differences when it is done. The person who asked for the change accepts each one, or has the copy of the style changed for the project.

With Docket:

- Reports stand in full under each object. The 24 buttons that unfolded them are gone.
- The list has a group for each state that has loans. A state without loans is not named, so "Late 0" is gone.
- The count of a state stands at its group. A list that is sorted by a column has no sum for a state.
- Colour says a state and nothing else. The coloured signs for the kind of a loan are gone.
- "Needs somebody" says what is the matter with a loan. The town and the day are on the loan.
- The pages of a function stand at the head of the page. The menu at the side is gone, and with it the button that folded it.
- A form begins with the name of the thing. The first field of a new loan is the exhibition.
- A row has no buttons, and the functions stand in a column of their own. It takes one press more to remove a courier, to go from a loan to the couriers, and on a phone to go from a loan to another function.

With Ledger again:

- On a phone people act on one object at a time. Rows have no ticks there, and loans are handed over one by one.
- The overview shows what needs somebody and changes nothing. The next step of a loan is on its page, one press further.
- An open loan takes the place of the list. "Previous", "next" and "16 of 23" lead through the list.
- Counts stand above the list in place of groups, so there is no group to fold.
- The counts are for the six states that need somebody most. The number of closed loans is in the filter.

## What needed a judgement

- Eight states became seven groups in Docket and six counts in Ledger. In Docket, "Returned" and "Cancelled" are one group, because both need nobody.
- An order by a column had gone across all states. The agent kept it so in Docket, where the list is made of groups by state, and gave each run of rows with one state a head of its own.
- Three dialogs became pages with addresses of their own, and dialogs again on the way back. The addresses stayed.
- A courier had buttons in its row. Docket has no buttons in rows, so a courier got a page.
- The course of a loan from request to return has no part in Ledger. The agent built it from the values of the style.

## After both replacements

The overview, the list and the forms have the same composition as in the original. The application kept four things from Docket:

- The loans have no coloured signs.
- Previous and next stand beside the way back.
- The second line of a loan says what is the matter with it.
- The form for a new loan begins with the name of the exhibition.

An agent starts from the application as it finds it. Keep the commit before a replacement if you may want exactly that state again.

![On a phone in dark: the overview, the list and a loan, each with Ledger, with Docket, and with Ledger again](pictures/loans-390-dark.jpg)

## What was improved because of it

- The specification: [Replace a style](../spec/replace.md) was written anew after the first replacement, and the second one followed the new text. The 21 notes of the second agent are worked in as well.
- The command: `livery inventory` fills in fields, presses keys, counts at the width of a phone and takes pictures. It names words that are cut off or lie on others, and buttons that lie on each other, in four widths. `livery changes` shows what a project has changed in its copy of a style. `livery add` prints the names of values that both styles have. `livery compare` recognises a thing under a slightly different name, so its list is short enough to go through.
- Docket: the names of an open group stay in sight while the others are folded, also between 768 and 900 pixels. An order by a column stays inside the groups.
- Ledger: a screen reader reads the values of the charts. The parts of a bar can be told apart without colour. The button of the filters says on a phone how many are on. Six figures stand in one row or in two of three. [Changes of Ledger](../styles/ledger/CHANGES.md) lists the rest.
