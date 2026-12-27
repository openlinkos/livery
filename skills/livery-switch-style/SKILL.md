---
name: livery-switch-style
description: Give a project that has an interface another Livery style, bring a Livery style into it for the first time, or update the style it has. Use it when asked to restyle, redesign, reskin, migrate or replace the whole interface. 给已有界面的项目换一套 Livery 风格、第一次套用 Livery 风格、升级风格时使用，例如“把整个项目换成 Docket”。
---

# Give a project another Livery style

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project. When the project has no `.livery/` yet, run the two lines from the page of the style first, for example <https://livery.openlinkos.com/ledger.md>.

Every page is composed anew from the recipes of the new style. What the project does stays: data, addresses, permissions, behaviour, texts. Four commands do the counting, and each prints what comes next.

## Rules

1. **Record the old interface before you change a file of it.** Afterwards nothing can show what is lost.
2. **Say what the new style does not do before you begin**, in one short list. When the person has named the style and the list is short, go on without waiting for an answer. Ask when something that people do every day has no place in the new style.
3. **Compose pages anew.** The old composition with new components is neither the old style nor the new one.
4. **Keep every link, every field and what every form sends.** These are counted.
5. **Do not change what a flow has to end with.** You may change its steps, because the way can be another one in the new style.
6. **Nothing disappears without a word.** Each thing that is gone is written down with its reason, with `livery drop`. The next change of style reads it.
7. Correct a mistake of the style in the component, not in a page.

## Change to another style

1. Work on a branch with a clean working tree. Run the build and the tests of the project and note what fails already.
2. `livery switch <style> --plan` compares what the project does with what the new style can do. It changes nothing. Give the person the list of what will be different.
3. `livery record` opens the application and writes down its links, its fields, what its forms send, what can be read on each page, and pictures. It asks you for the flows: `livery guide flows` says how to write them. Write three to ten, one for each thing that people come for, with at least one on a phone. Every flow has to pass before you go on.
4. `livery switch <style>` copies the new style beside the old one and prints which packages to install. Commit.
5. Write down for each page which recipe it becomes and what moves to another place.
6. Exchange the style sheet, then compose the frame, one list, one object and one form. Compare them with `livery look`. When these four are right, do the other pages, one after another.
7. After each page: `livery check --page /its/address` and `livery compare --page /its/address`.
8. Remove the old folder and the packages that only it needed. `livery check` finds what is left.
9. `livery compare` for everything. Its one line counts what is still there, what has moved, what was dropped with a reason and what is nowhere. Go on until nothing is nowhere, and until nothing is left that was not compared.
10. `livery check`, the tests of the project, then `livery look` with the skill `livery-review-ui`. Another agent that has not written the pages gives a better review.

With fewer than five pages, step 5 is a few lines, and steps 6 and 7 are one round.

For an interface that is not made with Livery the steps are the same. `livery use <style>` takes the place of step 4 and may have been done already. Write into `replaces` in `.livery/lock.json` what only the old interface has, such as the path of its components or the prefix of its classes, so that `livery check` finds what is left.

## Update the style

1. Commit first. Then run `livery update`.
2. Files that the project has not changed are replaced. Files that it has changed are merged. Where both changed the same lines, your file stays and the new one lies beside it with `.new` in its name. Put the two together, keep what the project needed, and remove the `.new` file.
3. Read the list of changes that it prints and go through what it names.
4. `livery check`, the tests of the project, `livery look`.

## In your answer

Give the line of `livery compare`, the first line of `livery check`, what was dropped and why, which tests you changed and why, and what nobody has looked at. Do not say that everything was kept when the counts say something else.
