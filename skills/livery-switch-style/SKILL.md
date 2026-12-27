---
name: livery-switch-style
description: Give a project that has an interface another Livery style, or bring a Livery style into it for the first time. Use it when asked to restyle, redesign, reskin, migrate or replace the whole interface. 给已有界面的项目换一套 Livery 风格、第一次套用 Livery 风格时使用，例如“把整个项目换成 Docket”。
---

# Give a project another Livery style

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project. When the project has no `.livery/` yet, run the two lines from the page of the style first, for example <https://livery.openlinkos.com/ledger.md>.

Every page is composed anew from the recipes of the new style. What the project does stays: data, addresses, permissions, behaviour, texts.

## Rules

1. **Count and picture the old interface before you change a file of it.** Afterwards nothing can show what is lost.
2. **Compose pages anew.** The old composition with new components is neither the old style nor the new one.
3. **Keep every link, every field, every handler and what every form sends.** The first three are counted. What a form sends is not, so compare it yourself or with the tests of the project.
4. **Nothing disappears without a word.** Write down each thing that is gone, with its reason.
5. **Say early what has no place in the new style**, in one short list. Ask the person only when people do it every day.
6. Correct a mistake of the style in the component, not in a page.

## Steps

1. Work on a branch with a clean working tree. Run the build and the tests of the project and note what fails already. When the old interface is a Livery style too, `livery changes` shows what the project has changed in it. Each change had a reason, which the new style has to meet too.
2. `livery use <style>` copies the new style beside the old one. It does not touch a page. Do what it prints. It also names places that use a value of which both styles have one with the same name.
3. Write `.livery/record/pages.json`: every page, and every state that can be reached on it, such as an open form, a menu, a tab, an error.

   ```json
   [
     { "name": "orders", "url": "http://localhost:3000/orders" },
     { "name": "orders, new", "url": "http://localhost:3000/orders", "press": ["New order"] },
     { "name": "orders, error", "url": "http://localhost:3000/orders",
       "press": ["New order", { "fill": "Weight", "with": "-4" }, "Save"] },
     { "name": "filters", "url": "http://localhost:3000/orders", "press": ["Filters"], "only": 390 }
   ]
   ```

4. Start the application and count: `livery inventory --pages .livery/record/pages.json --out .livery/record/before.json --pictures .livery/record/before`. Correct the steps that it could not take. Open some of the pictures, to see that each shows the state that it is named after. Commit.
5. Write down for each page which recipe it becomes and what moves to another place.
6. Import the sheet of the new style in place of the old one. Compose the frame, one list, one object and one form, and look at them with `livery look`. When these four are right, do the other pages, one after another, each with `livery check --page /its/address`.
7. Remove the folder of the old style and the packages that only it needed.
8. Count again into `.livery/record/after.json`. The steps to a state may be others now. Its name stays. Then `livery compare .livery/record/before.json .livery/record/after.json`. For each thing it says on which page it is now, or that it is nowhere. Begin with what is nowhere. Each of these is brought back or written down with its reason.
9. `livery check` until it ends with 0. It also finds what is left of the old style. Then the tests of the project. A test may take another way to the same thing. What it expects of the behaviour does not change.
10. `livery look`, with the skill `livery-review-ui`.

When the old interface was not made with Livery, write what only it has into `replaces` in `.livery/lock.json`, such as the path of its components or the prefix of its classes. `livery check` then finds what is left of it.

## A newer version of the same style

No command brings it in yet. Do not copy it over the folder of the style: what the project has changed there would be gone.

## In your answer

Give the last line of `livery compare`, the first line of `livery check`, what is gone and why, which tests you changed and why, and what nobody has looked at. Do not say that everything was kept when the counts say something else.
