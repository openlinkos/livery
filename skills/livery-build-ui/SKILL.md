---
name: livery-build-ui
description: Add or change anything that is seen in a project with a Livery style - a page, list, form, chart, menu, dialog, message, colour or text. Use it before writing interface code, also for small changes. 在使用 Livery 风格的项目里新增或修改页面、列表、表单、图表、弹窗、文字、颜色时使用，写界面代码之前先读。
---

# Build interface with the Livery style of this project

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project. It is in the project already and needs Node 22. When `.livery/lock.json` is missing, the project has no style yet: open <https://livery.openlinkos.com/llms.txt>, choose a style with the person, and run the two lines that the page of the style gives.

## Rules

1. **Begin a page with a recipe.** A recipe is the whole page as a component. Run `livery guide <recipe>` for its properties, its rules and a page that uses it. The table below names the recipes.
2. **Look for a component before you write one.** `livery find "success message"` finds it by what you need, in English or Chinese. `livery guide <name>` prints how it is used.
3. **Take colours, sizes of text, weights, corners, shadows and times from the values of the style**, as `var(--name)`. Write no hex colour, no size in pixels for text and no duration. `livery guide values` lists them.
4. **Change the style in its folder and not from a page.** Do not write rules for its classes in a file of the project. When every page needs something else, change the value or the component and write a comment that says what the project needed.
5. **A page that shows data has four more states:** nothing there yet, nothing found, on its way, could not be loaded. Each is a recipe.
6. **One main action on a page.** Its name is a verb.
7. **Write no code for small windows in a page.** The recipes and components do that. When a page breaks at some width, correct the component.
8. **Keep every colour readable in light and in dark.** A colour of the project itself is written `light-dark(…, …)`.
9. **Use the words of the project's trade.** No sentence under a title that explains the page, no praise, no emoji. An error says what to do.

<!-- livery:style -->
The rules of the style itself: `livery guide rules`.
<!-- /livery:style -->

## Steps

1. Decide which recipe each page is. A page that fits none is composed from components.
2. Run `livery guide <recipe>` once for each recipe that you need, and open the page of the example that it names. Reading more of the style than this is rarely necessary.
3. Build one page with the data of the project and check it: `livery check --page /its/address`. Then build the others.
4. Try the data that breaks pages: no entry, one entry, very many, a name of 60 characters.
5. Run `livery check` for the whole project. It starts the application, opens every page it can reach, opens menus, dialogs and tabs, and measures at widths from 360 to 1440 pixels, in light and in dark.
6. Correct each finding at the place that it names, then run it again. The work is done when it ends with 0.
7. Look at each new page yourself, in the pictures that `livery look` makes. It puts your page beside the same kind of page of the style and asks questions about them. The skill `livery-review-ui` says how to answer.

## What `livery check` says

| It ends with | Meaning |
| --- | --- |
| 0 | Nothing was found, and everything it knows of was looked at |
| 1 | There are findings. Each names the element, what was measured, what is required and how to correct it |
| 2 | Something could not be looked at. It is not passed. The report says what, and what to do |

- It cannot reach some states by itself, for example a page after three steps of a form. Add them: `livery guide states`.
- A finding that is right for this project gets an exception with its reason: `livery guide states`. Do not leave out a finding because it is laborious.
- Do not change a check, a threshold or a file in `.livery/` to make a finding go away.

## In your answer

Repeat the first line that `livery check` printed. Name what it could not look at, and what you changed in the folder of the style.
