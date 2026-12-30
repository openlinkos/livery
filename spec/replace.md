# Replace the style of a project

Your application works, and you want it to look and behave like one of the styles. An agent does the work. This page says what you tell it, what it asks you before a page changes, and when the work is complete.

| Stays | Changes |
| --- | --- |
| Data and where it comes from, addresses, permissions, what every form sends, texts | Values, components, the composition of every page, movement |

The composition of a page is part of a style: where the main action stands, how an object opens, what a press on a number does. Expect the code of every page to change.

## What you tell your agent

Open the agent in the project, on a branch of its own, and name the page of the style:

> Use https://livery.openlinkos.com/docket.md to redo this project's interface.

The page has two lines that the agent runs. They bring the `livery` command, the style and three skills into the project. The steps of the work are in one of them, [`livery-switch-style`](../skills/livery-switch-style/SKILL.md). The interface of now may come from Livery or from anywhere else.

The command needs Node 22. It opens your application many times, so the project has to start on the machine of the agent and have Playwright installed.

## What you are asked

Two styles do not let people do the same things. [What people can do](capabilities.md) lists what is in every style and what is not. Before a page changes, `livery switch <style> --plan` compares this list with what your application uses. From Ledger to Docket, for example, a list of all loans can no longer be put in the order of one column, because Docket keeps the loans of each state together.

The plan also lists every page of your application, with the recipe of the new style that it becomes and what is on the page now. Below it stand the style sheets and components that have to be gone at the end.

When something would be gone, the agent asks you one question that names all of it. You agree, have the project build one of these things itself, or choose another style. When nothing would be gone, you are not asked.

## When it is complete

`livery record` writes down what the interface does before the first page changes, and locks it. `livery compare` holds the new interface to it. It says first which interface was recorded, and whether anybody has changed the record since. What it could not compare, it lists as not compared. Both need the same data behind your application. When the data is not that of the record, the report begins with that, and what names a record that is not there now is not compared.

| What | Shown by | Complete when |
| --- | --- | --- |
| Wiring: where links lead, the fields of every form, what happens when a form is sent | `livery compare` | All of it is there |
| Flows: what people come for every day, such as entering a loan or approving one | `livery compare` | Each can be done to its end, on a desk and on a phone |
| Facts and capabilities: which field of the data stands on which page, which states are counted, how a list can be ordered | `livery compare` | Each is where it was, or has an answer: where it is now, or why it was left out |
| The pages: each is composed from a recipe, nothing of the old interface is left, and the measurements of the new style are kept | `livery check` | It ends with 0 |
| The tests of the project | The tests, and `livery compare` for what they expect | All pass. A test may take another way to the same thing, and it asks for no less |

An agent can put the new values and buttons into the old components and leave the pages as they are. The colours are then new, and your pages still have their old composition. The first line of `livery check` tells you, for example:

> The change to Docket is not finished: 13 style sheets have rules of the interface before and 12 components of it are used where Docket has a part.

The names of the files stand below it. The command compares with the interface that Git has from before the change. When Git does not have it, the report says that nobody looked for this.

## What you get

The answer of the agent says what is gone and why, what was not compared, and which tests expect something else. What was left out stands with its reason in `.livery/dropped.json`, and the next change of style says which of it can come back. Pictures of your pages beside those of the style are in `.livery/out`, which Git ignores.

No command measures whether the pages are good to work with. Do a day's tasks in the application before you merge the branch, on a phone as well.

[Trials](../trials/loans.md) shows what this came to in one application, with the numbers of every run.
