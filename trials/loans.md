# Loans, the application of the trials

Loans is the desk of a maritime museum that lends objects to other museums and gets them back. In a trial an agent gets a fresh copy of it and one sentence. Afterwards [a script](README.md) measures what the agent made. This page names the application and the tasks, and has a row for every run.

![Four pages of Loans, on the left in Ledger and on the right in Docket](pictures/2026-12-27-redo-docket-2-1440-light.jpg)

On the left is Loans in Ledger, as the agent got it. On the right is the same application in Docket, as the second run of 27 December 2026 left it. From top to bottom: the overview, the list of loans, one loan, and the form for a new loan.

## The application

[`loans`](loans) was written by agents, for the trials.

| What it has | How much |
| --- | --- |
| Pages | Overview, loans, one loan, objects, one object, couriers, settings, addresses that do not exist |
| Forms | New loan, condition report, courier, settings |
| Data | 23 loans, 40 objects, 26 weeks of climate for each loan |
| Source outside of the style | 33 files, 4,900 lines, React and TypeScript, without a server |
| Tests | 40 of the logic, and 57 in a browser that find things by role and name |

## The tasks

| Task | What the agent is told | What it begins with |
| --- | --- | --- |
| `build` | "Use https://livery.openlinkos.com/ledger.md to build this project's interface." | Loans without its interface |
| `redo` | "Use https://livery.openlinkos.com/docket.md to redo this project's interface." | Loans in Ledger, or in Docket for the way back |
| `add` | "Add a page listing the borrowers." | Loans in Ledger |

## Runs

<!-- runs:begin, written by `node trials/run.ts table` -->

| Run | Task | Model | Time | Usable | Tests | Links | Flows | Differences | Errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [27 Dec 2026 #1](runs/README.md#2026-12-27-redo-docket-1) | `redo`, Ledger → Docket | Claude Sonnet 5.6 | 20 min | Yes | 97/97 | 57/57 | 10/10 | 12 | 13 |
| [27 Dec 2026 #2](runs/README.md#2026-12-27-redo-docket-2) | `redo`, Ledger → Docket | Claude Sonnet 5.6 | 36 min | Yes | 97/97 | 57/57 | 10/10 | 9 | 0 |
| [28 Dec 2026 #1](runs/README.md#2026-12-28-build-docket-1) | `build`, Docket | Claude Sonnet 5.6 | 20 min | Yes | 40/40 | — | — | — | 0 |
| [28 Dec 2026 #1](runs/README.md#2026-12-28-redo-docket-1) | `redo`, Ledger → Docket | Claude Sonnet 5.6 | 38 min | Yes | 97/97 | 57/57 | 10/10 | 8 | 0 |

<!-- runs:end -->

| Column | What it says |
| --- | --- |
| Usable | The project builds and all its tests pass |
| Tests | Tests that pass at the end. An agent may change one so that it takes another way to the same thing. What it expected before and expects now is kept with the run |
| Links | Links, fields and sent forms of the application at the start that are there at the end |
| Flows | What people come to Loans for, such as entering a loan or approving two requests at once, that can still be done at a desk and on a phone |
| Differences | Facts and functions that are not where they were. Many follow from a decision of the style |
| Errors | What `livery check` finds on all pages |

[`runs`](runs/README.md) has everything else that was measured, and names every difference and every error.

## What the two styles decide differently

With Docket:

- The list has a group for each state. An order by a column holds inside the group.
- A row has no buttons. A tick brings what can be done with the loan to the foot of the window.
- A loan opens beside the list and shows its reports in full, so nothing unfolds inside the list.
- A form is a page of its own, and the menu at the side does not fold away.
- Colour says a state, or tells the courses of a chart apart. The signs for the kinds of objects have the colour of the text.

With Ledger:

- The loans of all states are one table, which can be put in the order of any column. Counts above it show one state alone.
- An open loan is a sheet over the list and has the whole width. The way to the next loan is at its head.
- A form lies over the page that it was opened from.

![The same pages on a phone, in dark: above in Ledger, below in Docket](pictures/2026-12-27-redo-docket-2-390-dark.jpg)

## The first two changes of style

On 26 December 2026 one agent replaced Ledger with Docket in 82 minutes, and another one replaced Docket with Ledger in 63. All 97 tests passed after both. The agents had several pages of steps to follow and not one sentence, and nothing recorded what the interface did before, so these runs have no row in the table. Their notes led to the plan, the record and the comparison that the `livery` command has now.
