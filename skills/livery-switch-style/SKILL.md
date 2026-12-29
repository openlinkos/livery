---
name: livery-switch-style
description: Give a project that has an interface another Livery style, bring a Livery style into it for the first time, or take over a newer version of the style it has. Use it when asked to restyle, redesign, reskin, migrate or replace the whole interface, or to update the style. 给已有界面的项目换一套 Livery 风格、第一次套用 Livery 风格、升级风格版本时使用，例如“把整个项目换成 Docket”。
---

# Give a project another Livery style

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project. When the project has no `.livery/` yet, run the two lines from the page of the style first, for example <https://livery.openlinkos.com/docket.md>. Every command prints what comes next in its last lines. `livery record`, the first `livery compare` and `livery compare --again` open every page and can take ten minutes or more: run them in the background and wait for the end.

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
2. **Plan:** `livery switch <style> --plan`. It lists every page with the recipe that it becomes, what has to be gone at the end, and what the new style cannot do. Ask the person what it tells you to ask.
3. **Copy:** `livery switch <style>`, or with `--agreed` when the person was asked. It stands beside the old one.
4. **Record:** build the project as it is now and serve it, then `livery record --url <address>`. It locks pages, forms, data and a few flows.
   - **Run `livery record` and `livery compare` against a built version, not against a server for development.** Both load every page many times, and a server for development can send one page in several hundred files. On a console with 160 pages a comparison took 39 minutes with such a server, and 14 and a half with the built version. Serve the built version with the same data behind it.
   - **Build with source maps, and do not minify,** for example with `vite build --sourcemap --minify false`. From this `livery compare` knows which files of the source a page uses. Otherwise it opens all pages again after every change. When the build stops at a file of the new style, install the packages that `livery switch` has listed first.
   - When the data stands in files of the source and no server sends it, use the server for development. The commands find such data only there.

   Then, with the old interface still there:
   - Add about five flows to `.livery/record/flows.json`: what people do here every day. `livery record` then tries only these.
   - Try by hand what stands under "Not in the record", now and after the change. Commit.
5. **Change the pages.** Set the new style up: `livery guide start`. Begin with the frame, the list that people open most, and the object it leads to. Then go through the plan page by page. Read `livery guide <recipe>` before the first page of each recipe, and write the page from it. For each page run `livery check --page /its/address`, and see to these:
   - **On a phone nothing goes missing.** Give every column of a list its place at 390, such as `phone: "under"` in Docket. Leave one out only when the page of the object shows it.
   - **What a page waits for keeps its place.** It shows that it is loading until the parts that stand above others are there.
   - **A mark or a button holds a few words.** A sentence or a long identifier is text.

   Remove an old style sheet or component with the last page that uses it, and at the end the folder and the packages of the old style.
6. **Compare:** build again, then `livery compare --url <address>`. Go through what it lists: bring it back, or answer it.
   - `livery compare --found <id> --why "…"` when it is there in another place or form, and you have seen it.
   - `livery compare --drop <id> --why "…"` when it is gone on purpose. A link, a field or what a form does is only dropped when the person has said so.
   - After a change, build again and run the same `livery compare`. It opens only the pages on which a changed file has an effect, and says which. Keep the same address, because with another one it opens all pages.
7. **Check:** `livery check` until it ends with 0. When its first line says that the change is not finished, go back to step 5. Then the tests of the project.
8. **Look:** `livery look`, with the skill `livery-review-ui`. Change what was answered with no.
9. **Compare all pages once more** before you say that the change is done: build again, then `livery compare --again --url <address>`, as the last command. The comparisons after a change have opened only some of the pages. This one ends with 0 when everything has an answer and the pictures show the pages of now.

## A small project

With up to five pages in a Livery style and no form, the source is enough for the plan: `livery switch <style> --plan --files`. Make the record all the same, with two flows.

## When it does not run by itself

- The change has begun without a record: `livery record` names the commit from which the old interface can still be started.
- The application is not found: name it with `--url <address>`, or write `start` into `.livery/project.json`. `livery guide states` says how, also for signing in.
- What a form sends is kept from the server, so no command changes data. A flow can end with that request: `"sends": ["POST /api/orders"]`. When it has to reach the server, use data for trying, and write `"send": true` into `flows.json`.
- A page stays empty because it asks for its data with POST: name that request under `reads` in `.livery/project.json`.
- `livery check` says that Git does not have the interface before: name what only that has under `replaces` in `.livery/lock.json`, such as the path of its components.

## A newer version of the same style

Commit, then `livery update`. It keeps what the project has changed, and puts a file with `.new` beside each one in which both changed the same lines. Merge these by hand. Never copy a new version over the folder.

## In your answer

Repeat the first lines of `livery compare` and `livery check`. When it says that the change is not finished, say so first. Say what is gone and why, what was not compared, and which tests ask for something else now.
