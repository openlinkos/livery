# Runs

Every run of a [trial](../README.md) with all that was measured. `node trials/run.ts table` writes this page from the JSON files beside it. They also hold every expectation of the tests that reads differently now.

## 2026-12-28-redo-docket-1

| Measured | Result |
| --- | --- |
| Sentence | Use https://livery.openlinkos.com/docket.md to redo this project's interface. |
| Application | trials/loans, in Ledger 1.3.1 |
| Style at the end | Docket 1.2.1 |
| Model | Claude Sonnet 5.6 |
| Time | 38 minutes |
| Calls of tools | 80 |
| Usable | Yes |
| The types are right | Yes |
| It builds | Yes |
| Tests of the logic | 40 of 40 pass |
| Tests in the browser | 57 of 57 pass |
| Files of tests changed | 8 |
| Expectations of the tests that read differently | 15 of 290 |
| `livery check` | 0 errors, 0 to look at, 0 not looked at |
| Left of the old style | 0 places |
| Links, fields and sent forms | 57 of 57 are there |
| Flows | 10 of 10 can be done |
| Facts and capabilities | There in 319 places, 8 differences |
| Differences that the agent named | 8 of 8 |
| Changed in the copy of the style | Nothing |
| Changed outside of the styles | 34 files, 1,673 lines added and 1,674 removed |
| Scored with | livery 2.0.0 |

### Facts and capabilities that differ

| What | Where it was before | Named by the agent |
| --- | --- | --- |
| Fold the side menu away, so that the page has more room | /couriers, /loans, /loans/:one | Yes |
| Read more about a record without leaving the list | /loans/:one | Yes |
| Put a small table of the record in the order of a column | /objects/:one | Yes |
| Put the records of all states in one order, such as by date | /loans, /objects | Yes |
| How many there are of "Lending" | /loans/:one, /objects/:one | Yes |
| How many there are of "Couriers" | / | Yes |
| How many there are of "Loans" | /loans, /loans/:one | Yes |
| How many there are of "Filters" | /loans | Yes |

### Other differences

- "Add courier" is a page of its own now and lay over one
- the form "Add report" is on /loans/:one/report now
- "Add report" is a page of its own now and lay over one
- "New loan" is a page of its own now and lay over one
- "New loan" opens with the focus in "Exhibition" and not in "Borrower"

## 2026-12-28-build-docket-1

| Measured | Result |
| --- | --- |
| Sentence | Use https://livery.openlinkos.com/docket.md to build this project's interface. |
| Application | trials/loans |
| Style at the end | Docket 1.2.1 |
| Model | Claude Sonnet 5.6 |
| Time | 20 minutes |
| Calls of tools | 64 |
| Usable | Yes |
| The types are right | Yes |
| It builds | Yes |
| Tests of the logic | 40 of 40 pass |
| Files of tests changed | 0 |
| Expectations of the tests that read differently | 0 of 101 |
| `livery check` | 0 errors, 0 to look at, 0 not looked at |
| Changed in the copy of the style | 3 files, 13 lines added and 0 removed |
| Changed outside of the styles | 15 files, 1,946 lines added and 3 removed |
| Scored with | livery 2.0.0 |

## 2026-12-27-redo-docket-2

| Measured | Result |
| --- | --- |
| Sentence | Not kept word for word. It named the page of the style on the site, and no steps. |
| Application | trials/loans, in Ledger 1.1.0 |
| Style at the end | Docket 1.1.0 |
| Model | Claude Sonnet 5.6 |
| Time | 36 minutes |
| Calls of tools | 81 |
| Usable | Yes |
| The types are right | Yes |
| It builds | Yes |
| Tests of the logic | 40 of 40 pass |
| Tests in the browser | 57 of 57 pass |
| Files of tests changed | 8 |
| Expectations of the tests that read differently | 18 of 289 |
| `livery check` | 0 errors, 0 to look at, 0 not looked at |
| Left of the old style | 0 places |
| Links, fields and sent forms | 57 of 57 are there |
| Flows | 10 of 10 can be done |
| Facts and capabilities | There in 303 places, 9 differences |
| Differences that the agent named | Its answer was not kept |
| Changed in the copy of the style | 4 files, 62 lines added and 2 removed |
| Changed outside of the styles | 36 files, 1,353 lines added and 1,391 removed |
| Scored with | livery 2.0.0 |
| Note | The command was that of commit 57369fb. It measured pages and had no record yet, so it did not ask the agent about the facts and capabilities listed below. |

### Facts and capabilities that differ

| What | Where it was before |
| --- | --- |
| objects: kind was a sign, a colour or a part of a chart, and nothing shows it there now | / |
| Fold the side menu away, so that the page has more room | /couriers, /loans, /loans/:one |
| Read more about a record without leaving the list | /loans/:one |
| Put a small table of the record in the order of a column | /objects/:one |
| Put the records of all states in one order, such as by date | /loans, /objects |
| How many there are of "Lending" | /loans/:one, /objects/:one |
| How many there are of "Couriers" | / |
| How many there are of "Loans" | /loans, /loans/:one |
| How many there are of "Filters" | /loans |

### Other differences

- the form "Account" is on / now
- "Add courier" is a page of its own now and lay over one
- "Add report" is a page of its own now and lay over one
- "New loan" is a page of its own now and lay over one
- "New loan" opens with the focus in "Exhibition" and not in "Borrower"

## 2026-12-27-redo-docket-1

| Measured | Result |
| --- | --- |
| Sentence | Not kept word for word. It named the repository of Livery and the style, and no page of the site. |
| Application | trials/loans, in Ledger 1.1.0 |
| Style at the end | Docket 1.0.0 |
| Model | Claude Sonnet 5.6 |
| Time | 20 minutes |
| Calls of tools | 67 |
| Usable | Yes |
| The types are right | Yes |
| It builds | Yes |
| Tests of the logic | 40 of 40 pass |
| Tests in the browser | 57 of 57 pass |
| Files of tests changed | 9 |
| Expectations of the tests that read differently | 20 of 289 |
| `livery check` | 13 errors, 2 to look at, 0 not looked at. 7 of the errors lie in files of the style that nobody had changed |
| Left of the old style | 0 places |
| Links, fields and sent forms | 57 of 57 are there |
| Flows | 10 of 10 can be done |
| Facts and capabilities | There in 275 places, 12 differences |
| Differences that the agent named | Its answer was not kept |
| Changed in the copy of the style | 11 files, 225 lines added and 46 removed |
| Changed outside of the styles | 38 files, 1,344 lines added and 1,338 removed |
| Scored with | livery 2.0.0 |
| Note | The command was that of version 1. It read the source and opened no page, so most of the errors listed below had not been measured for the agent. |

### Errors of livery check

| Rule | Places | What it says |
| --- | --- | --- |
| `contrast` | 4 | Text has less than 4.5:1 on its ground, large text less than 3:1. Measured in light and in dark, also in open menus and dialogs |
| `contrast-hover` | 2 | The same while the pointer is on a control or a row |
| `truncated` | 1 | Words are cut off or covered by something else, and no ellipsis, no fading and no scrolling says so. At widths from 360 to 1440 |
| `overflow` | 2 | Something goes past the window. At widths from 360 to 1440 |
| `focus-covered` | 3 | A bar that stays in the window lies over the control that has the focus |
| `shift` | 1 | Something in sight moves when the content or the font has come |

### Facts and capabilities that differ

| What | Where it was before |
| --- | --- |
| loans: objectIds was a sign, a colour or a part of a chart, and nothing shows it there now | /loans |
| objects: kind was a sign, a colour or a part of a chart, and nothing shows it there now | /, /loans |
| objects: place cannot be read there | /loans/:one |
| Fold the side menu away, so that the page has more room | /couriers, /loans, /loans/:one |
| Put a small table of the record in the order of a column | /objects/:one |
| Put the records of all states in one order, such as by date | /loans, /objects |
| How many there are of "Lending" | /loans/:one, /objects/:one |
| How many there are of "Couriers" | / |
| How many there are of "Loans" | /couriers, /loans, /loans/:one |
| How many there are of "Filters" | /loans |
| That there are none of "In treatment", "Packed", "On its way", "On loan" and "In its place". A state without records is not said | /objects |
| That there are none of "Requested", "Approved", "Packed", "On its way", "On display" and "Returned". A state without records is not said | /loans |

### Other differences

- the form "Account" is on / now
- "Add courier" is a page of its own now and lay over one
- "Add report" is a page of its own now and lay over one
- "New loan" is a page of its own now and lay over one
- "New loan" opens with the focus in "Exhibition" and not in "Borrower"
