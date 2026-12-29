---
name: livery-switch-style
description: Give a project that has an interface another Livery style, bring a Livery style into it for the first time, or take over a newer version of the style it has. Use it when asked to restyle, redesign, reskin, migrate or replace the whole interface, or to update the style. 给已有界面的项目换一套 Livery 风格、第一次套用 Livery 风格、升级风格版本时使用，例如“把整个项目换成 Docket”。
---

# Give a project another Livery style

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project. When the project has no `.livery/` yet, run the two lines from the page of the style first, for example <https://livery.openlinkos.com/docket.md>. Every command prints what comes next in its last lines. `livery record`, and `livery compare` after a change, open every page many times. For a large product each takes ten minutes or more: run them in the background and wait for their end.

## Rules

1. **No page changes until `livery record` says that the record is locked.** Afterwards nothing can show what was lost. While it runs, read. Do not write.
2. **What the project does stays:** its data, addresses, permissions and texts, every link, every field, and what every form sends.
3. **Every page is composed anew from a recipe of the new style.** The old composition with new components belongs to neither style.
4. **Never change `record.json`, or the goal, start or end of a flow, to make a comparison pass.** The steps of a flow may become others.
5. **Nothing disappears without a reason that is written down.** `livery compare` asks for each. "Not compared" is not "still there".
6. **A test may take another way to the same thing. It never asks for less.** When it has to, name it to the person. `livery compare` lists every expectation that has changed.
7. **Ask the person once, at the plan,** and only when it says that something will be gone.

## Steps

1. Commit everything. Run the build and the tests of the project, and note what fails already.
2. **Plan:** `livery switch <style> --plan`. It opens the pages and says what the new style cannot do, what it does in another way, which recipe each page becomes, what the project had changed in the old style, and what an earlier change left out that can come back. When something will be gone, ask the person the question that it prints.
3. **Copy:** `livery switch <style>`, or with `--agreed` when the person was asked. The new style stands beside the old one, and no page has changed.
4. **Record:** `livery record`. One run writes down the pages, the forms and the data, drafts flows from the forms into `.livery/record/flows.json`, and locks all of it. Read the guides of the recipes in the plan while it runs. Then, with the old interface still there:
   - Add to `flows.json` what people do here every day and no form shows, about five flows with an end that can be checked. Run `livery record` once more. It only tries the new flows and takes a minute.
   - Under "Not in the record" stands what it could not see. Try that by hand now, and once more after the change.
   - Commit.
5. **Change the pages.** Put the sheet of the new style in place of the old one. Take the recipes from the plan, and read `livery guide <recipe>` before the first page of each. Begin with the frame, the list that people open most, and the object it leads to. Then the other pages, each with `livery check --page /its/address`. For each page:
   - **On a phone nothing goes missing.** Give every column of a list its place at 390, such as `phone: "under"` in Docket. Leave one out there only when the page of the object shows it.
   - **What a page waits for keeps its place.** When a page asks for its parts one after the other, show it as loading until those that stand above others are there.
   - **A mark or a button holds a few words.** A sentence, an error or a long identifier stands beside it as text.

   At the end remove the folder of the old style and the packages that only it needed.
6. **Compare:** `livery compare`. Go through what it lists: bring it back, or answer it.
   - `livery compare --found <id> --why "…"` when it is there in another place or form, and you have seen it.
   - `livery compare --drop <id> --why "…"` when it is gone on purpose. A link, a field or what a form does is only dropped when the person has said so.
7. **Check:** `livery check` until it ends with 0. Then the tests of the project.
8. **Look:** `livery look`, with the skill `livery-review-ui`. Change what was answered with no.
9. `livery compare` once more. It is the last command. It ends with 0 only when everything has an answer and the pictures are of the pages as they are now.

## A small project

With up to five pages and no form that sends something, the plan can be read from the source: `livery switch <style> --plan --files`. Make the record all the same. Two flows are enough there.

## When it does not run by itself

- The change has begun, and there is no record: `livery record` names the commit from which the old interface can still be started beside this folder.
- The application is not found: name it with `--url <address>`, or write `start` into `.livery/project.json`. `livery guide states` says how, also for signing in and for states that no press reaches.
- No command changes the data of the application. Forms are filled in and sent, and what would change something is kept from the server. A flow can end with that request: `"sends": ["POST /api/orders"]`. When it has to reach the server, use data that is only for trying, and write `"send": true` into `flows.json`.
- A page stays empty because it asks for its data with POST: name that request under `reads` in `.livery/project.json`. The end of each report says which ones were kept back.
- The old interface was not made with Livery: write what only it has into `replaces` in `.livery/lock.json`, such as the path of its components or the prefix of its classes. `livery check` then finds what is left of it.

## A newer version of the same style

Commit, then `livery update`. It takes over what the project had not touched, brings together what both have changed, and puts a file with `.new` beside each one in which both changed the same lines. Merge these by hand and keep what the project needed. Do not copy a new version over the folder: what the project has changed there would be gone.

## In your answer

Repeat the first lines of `livery compare` and the first line of `livery check`. Say what is gone and why, what was not compared, and which tests ask for something else now.
