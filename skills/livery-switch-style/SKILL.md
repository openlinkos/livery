---
name: livery-switch-style
description: Give a project that has an interface another Livery style, bring a Livery style into it for the first time, or take over a newer version of the style it has. Use it when asked to restyle, redesign, reskin, migrate or replace the whole interface, or to update the style. 给已有界面的项目换一套 Livery 风格、第一次套用 Livery 风格、升级风格版本时使用，例如“把整个项目换成 Docket”。
---

# Give a project another Livery style

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project. When the project has no `.livery/` yet, run the two lines from the page of the style first, for example <https://livery.openlinkos.com/docket.md>. Every command prints what comes next in its last lines. `livery record` and a complete `livery compare` can take ten minutes: run them in the background and wait.

## Rules

1. **No page changes until `livery record` says that the record is locked.** Afterwards nothing can show what was lost. While it runs, only read.
2. **What the project does stays:** its data, addresses, permissions and texts, every link, every field, and what every form sends.
3. **Every page is composed anew from a recipe of the new style.** The change is not finished while one of these is there:
   - a page with its old composition, although the components in it were rewritten
   - a style sheet or a component of the old interface, also in a layer below the new style or with its values inside
   - old markup with the classes of the new style written into it
   - a file of the new style that was changed so that an old page fits
4. **Never change `record.json`, or the goal, start or end of a flow, to make a comparison pass.** The steps of a flow may become others.
5. **Nothing disappears without a reason that is written down.** `livery compare` asks for each. "Not compared" is not "still there".
6. **A test may take another way to the same thing. It never asks for less.** When it has to, name it to the person.
7. **Ask the person once, at the plan,** and only when it says that something will be gone.

## Steps

1. Commit everything. Run the build and the tests of the project, and note what fails.
2. **Plan:** `livery switch <style> --plan`. It lists every page with the recipe that it becomes, what has to be gone at the end, and what the new style cannot do.
3. **Copy:** `livery switch <style>`, or with `--agreed` when the person was asked. It stands beside the old one.
4. **Record:** `livery record --url <address>`. It locks pages, forms, data and a few flows.
   - **Serve a built version for this and for `livery compare`.** A server for development takes much longer. Use one only for data in the source.
   - Build with source maps and do not minify, as in `vite build --sourcemap --minify false`. This shows which files a page uses. More: `livery guide states`.
   - While the old interface is there, add about five flows to `.livery/record/flows.json`: what people do here every day. `livery record` then tries only these.
   - Try by hand what stands under "Not in the record", now and after the change. Commit.
5. **Change the pages.** Set the new style up: `livery guide start`. Begin with the frame, the list that people open most, and the object it leads to. Then go through the plan page by page. Read `livery guide <recipe>` before the first page of each recipe, and write the page from it. For each page run `livery check --page /its/address`, and see to these:
   - **On a phone nothing goes missing.** Give every column of a list its place at 390, such as `phone: "under"` in Docket. Leave one out only when the page of the object shows it.
   - **What a page waits for keeps its place.** It shows that it is loading until the parts that stand above others are there.
   - **A mark or a button holds a few words.** A sentence or a long identifier is text.

   Remove an old style sheet or component with the last page that uses it, and at the end the folder and the packages of the old style.
6. **Compare:** build again, then `livery compare --url <address>`. Go through what it lists: bring it back, or answer it.
   - `livery compare --found <id> --why "…"` when it is there in another place or form, and you have seen it.
   - `livery compare --drop <id> --why "…"` when it is gone on purpose. A link, a field or what a form does is only dropped when the person has said so.
   - A control that it could not open has an id too. Open it by hand, and answer with `--found` when everything behind it is there.
   - After a change, build and compare again: only the pages that it affects are opened.
7. **Check:** `livery check` until it ends with 0. When its first line says that the change is not finished, go back to step 5. For a control that it could not open, it prints an exception: open the control by hand first, then add the exception with what you saw. Then the tests of the project.
8. **Look:** `livery look`, with the skill `livery-review-ui`. Change what was answered with no.
9. Before you say it is done: `livery compare --again --url <address>`. It opens every page, and ends with 0 when everything has an answer and the pictures show the pages of now.

## A small project

With up to five pages in a Livery style and no form, the source is enough for the plan: `livery switch <style> --plan --files`. Make the record all the same, with two flows.

## When it does not run by itself

- The application is not found, or asks to sign in: `livery guide states`.
- What a form sends is kept from the server, so no command changes data. `livery record` says how a flow can end with it, or, with data for trying, send it.
- `livery check` says that Git does not have the interface before: name what only that has under `replaces` in `.livery/lock.json`, such as the path of its components.

## A newer version of the same style

Commit, then `livery update`. It keeps what the project has changed, and puts a file with `.new` beside each one in which both changed the same lines. Merge these by hand. Never copy a new version over the folder.

## In your answer

Repeat the first lines of `livery compare` and `livery check`. When it says that the change is not finished, say so first. Say what is gone and why, what was not compared, and which tests ask for something else now.
