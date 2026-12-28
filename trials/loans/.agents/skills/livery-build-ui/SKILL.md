---
name: livery-build-ui
description: Add or change anything that is seen in a project with a Livery style - a page, list, form, chart, menu, dialog, message, colour or text. Use it before writing interface code, also for small changes. 在使用 Livery 风格的项目里新增或修改页面、列表、表单、图表、弹窗、文字、颜色时使用，写界面代码之前先读。
---

# Build interface with the Livery style of this project

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project. When `.livery/lock.json` is missing, the project has no style yet: open <https://livery.openlinkos.com/llms.txt>, choose a style with the person, and run the two lines on the page of that style.

## Rules

1. **Begin a page with a recipe.** A recipe is the whole page as a component. `livery guide <recipe>` prints its properties, its rules and a page that uses it.
2. **Look for a component before you write one.** `livery find "success message"` finds it by what you need, in English or Chinese. `livery guide <name>` prints how it is used.
3. **Take colours, sizes of text, weights, corners, shadows and times from the values of the style**, as `var(--name)`. Write no hex colour, no size in pixels for text and no duration. `livery guide values` lists them.
4. **Change the style in its folder and not from a page.** Do not write rules for its classes in a file of the project. When every page needs something else, change the value or the component and write a comment that says what the project needed.
5. **A page that shows data has four more states:** nothing there yet, nothing found, on its way, could not be loaded. Each is a recipe.
6. **One main action on a page.** Its name is a verb.
7. **Write no code for small windows in a page.** The recipes and components do that. When a page breaks at some width, correct the component.
8. **Keep every colour readable in light and in dark.** A colour of the project itself is written `light-dark(…, …)`.
9. **Use the words of the project's trade.** No sentence under a title that explains the page, no praise, no emoji. An error says what to do.

## Ledger

Ledger 1.3.2 is in `src/ledger`. Every object carries a row of bars of one height, one bar for each stretch of its recent time, right beside its name and its state.

| Recipe | What it is |
| --- | --- |
| `frame` | What stays around every page: the navigation, the search, the account |
| `overview` | The first page: how things are going and what needs somebody |
| `list` | Many objects of one kind, to be found, compared and acted on |
| `object` | One object: what it is, how it stands, what happened to it |
| `single` | A page about the only thing of its kind, such as the weather |
| `form` | What is filled in to add or change an object |
| `settings` | Choices that stay, saved together |
| `sign-in` | The door of the application |
| `public` | A page for people who do not use the application |

Its states: `empty`, `no-match`, `loading`, `error`.

Ledger does not have:

- Cards on the sheet, and panels inside panels
- An icon in front of every title, and icons in the bar at the top
- Badges with a filled ground for states
- Colour gradients, glows, coloured shadows, borders on one side of a panel
- A row of four large numbers that lead nowhere
- Illustrations, emoji, pictures of people
- Text smaller than 12 pixels, letters in capitals with wide spacing
- Tooltips that repeat a visible word
- A second main button, or a coloured one
- "Successfully saved!", "Oops", "Welcome back", "Manage your …"

All its rules: `livery guide rules`. How it is set up: `livery guide start`.

## Steps

1. Decide which recipe each page is. A page that fits none is composed from components.
2. Run `livery guide <recipe>` once for each recipe that you need. More reading is rarely necessary.
3. Build one page with the data of the project and check it: `livery check /its/address`. Then build the others.
4. Try the data that breaks pages: no entry, one entry, very many, a name of 60 characters.
5. Run `livery check` for the whole project. It starts the application, opens every page it can reach with the menus, dialogs and tabs on it, and measures them from 360 to 1440 pixels, in light and in dark. That can take some minutes.
6. Correct each finding at the place that it names. `livery check --again` opens only the pages on which something was found. When nothing is left there, run `livery check` for all pages once more. The work is done when that one ends with 0.
7. Run `livery look` and answer its questions about each new page, as the skill `livery-review-ui` says.

`livery check` ends with 1 when it found something. It ends with 2 when it could not look at something. That is not passed either: the report says what it was.

- Some states it cannot reach by itself, such as the second step of a form. `livery guide states` says how to name them, and how a finding that is right for this project gets an exception with its reason.
- Do not change a check, a threshold or a file in `.livery/` to make a finding go away.

## In your answer

Repeat the first line that `livery check` printed. Name what it could not look at, and what you changed in the folder of the style.
