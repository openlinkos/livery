# Replace the style of a project

This is written for the agent that does the work. The interface of an existing project gets another style: every page is composed anew from the recipes of the new style, and nothing the project does is lost.

What stays as it is: data and where it comes from, addresses, permissions, behaviour, texts. What is replaced: values, components, the composition of every page, movement.

## 1. Count what is there

Do this before you change anything, on a branch of its own.

1. List every page with its address and the states that can be reached on it: the form that a button opens, a menu, a tab, ticked rows, an empty list, an error, an address that does not exist. Write them into a file for the command:

   ```json
   [
     { "name": "orders", "url": "http://localhost:3000/orders" },
     { "name": "orders, new", "url": "http://localhost:3000/orders", "press": ["New order"] },
     { "name": "orders, error", "url": "http://localhost:3000/orders",
       "press": ["New order", { "fill": "Weight", "with": "-4" }, "Save"] }
   ]
   ```

   A step is the name of something to press, a field with its text, or `{ "key": "Escape" }`. When several things have the name, `{ "press": "Edit", "number": 2 }` takes the second. A state that exists at one width gets `"only": 390` or `"only": 1440`.

2. Start the project as it is built for use, and count and picture every page at 1440 and 390 pixels:

   ```
   livery inventory --pages pages.json --out before.json --pictures before
   ```

   Go through the steps that it could not take and correct them. Look at some of the pictures, to see that each one shows the state that it is named after.

3. Run the tests of the project and keep the result.
4. Find what the project has changed in its copy of the old style. `livery changes` shows it line by line. It compares with the official style of today. When the copy is older, compare it with the commit that brought the style in. Each change was made for a reason, and the reason has to be met in the new style too.
5. When the old interface is not a Livery style, write down what only it has: the path of its components, the prefix of its classes, the names of its values, its packages. `livery use` finds these for a Livery style.

## 2. Bring the new style in

1. `livery use <style>` copies it. The old one stays in its folder until the last page has changed, so that you can read it. The command writes what only the old style has into `replaces` in `.livery/lock.json`. It also prints the names of values that both styles have. The same name can have another job in the new style, so look at every place that it prints. For an interface that is not a Livery style, write your own list into `replaces`.
2. Read `RULES.md`, "Page composition" in `RATIONALE.md`, and `style.json`. Look at the pictures of the example and read its source. The command prints where they are.
3. Write a table with one line for each page: the page, the recipe it becomes, what moves to another place, what the new style shows in another way. An example: "Orders: `list`. The filter by state in the side column becomes the counts. Export goes into the menu after the main action."
4. Write a second table for the components: old part, its name in the vocabulary, the part of the new style. When both styles have a `style.json`, the two maps give it. Then compare what the two parts can do, such as ticking all rows, an order by a column, or keys. The maps do not say when the new part does less.
   When both styles have `capabilities`, compare them too. An entry with `has-not` in the new style is something that the pages lose, and one with `stands-in` says where people find the same result.
5. For something that the new part does not do, change the copied part. For something that neither the vocabulary nor `own` of the new style covers, build a component from the values and rules of the new style, in the project and not in the folder of the style.
6. Give each state of the project's things its place in the new style before you compose the first list. The new style can have room for fewer groups, or ask for a sentence where the old one had a word.

## 3. Change it

1. Import the sheet of the new style in place of the old one. Both at once set each other's values and give no true picture. A page that has not changed yet looks broken until its turn comes.
2. The frame first, then one list with its object and its form. Compare them with the pictures of the example before you go on. When the pages import each other and nothing builds until all are written, write them all, and look at these four first.
3. Then page by page, following the table. Compose each page anew from its recipe. Exchanging the components inside the old composition gives neither the old style nor the new one.
4. Keep every handler, every field and every link. Where the new composition has no place for something, look in the rationale for where the style puts things of that kind.
5. Keep the texts. Change one only where the new style says the thing in another way, and note each change.
6. Remove the old style: its folder, its packages, its fonts, and what the project had built on its values. A package that the project itself uses stays, and its name comes out of `replaces`. The rest of `replaces` stays in `.livery/lock.json`, so that `livery check` finds what comes back later.
7. Go through what lies outside of the source: the icon of the site, the colours in its manifest and in the head of the page, e-mails, documents that describe the interface. `livery check` does not read them.

## 4. Verify

The change is complete when all of these hold:

| What | How | Complete |
| --- | --- | --- |
| Old values, components and packages left | `livery check` | 0 |
| Values that are not from the new style | `livery check` | 0 |
| Links, fields, buttons, headings and texts lost | `livery inventory` with the same pages, then `livery compare before.json after.json` | 0, or each one that is not there is named with its new place |
| Handlers lost | The same command | 0, or each one is named with what does its work now |
| Tests of the project | As before | The same result as before |
| Changes that the project had made in the old style | The list from `livery changes` | Each reason is met, or named as lost |
| Pictures of every page at 1440 and 390, light and dark | Beside the pictures of the example and the rules | Each page is recognised as the style, and no rule is broken |
| The checks for a project | [Checks](checks.md) | All passed |

The steps to a state can be others in the new style, for example when a dialog has become a page. Keep the name of the page in the file and change its address or its steps.

Things can change their place or their name on purpose, for example when a filter becomes a count. The comparison says on which other page a name is now, and when only its words are there, such as a heading that names a group of fields. Go through its list, begin with what is nowhere, and write beside each entry where the thing is. An entry without such a place is a loss.

The inventory counts an entry at two widths. A thing that is there at 1440 pixels and not at 390 is a loss for whoever works on a phone.

A test can take another way to the same thing. What it expects of the behaviour does not change. Note each test that you change and why.

Look at the pictures yourself, each page at a size at which you can read it. The scripts find what is cut off and what lies on other words. They do not find a page that is weak, empty or crowded. Look at 1280 and 768 pixels too: that is where columns are cut and planes break into a new row.

Report the counts, the two tables, the changed tests, what is lost and the pictures to the person who asked for the change. Two styles do not have room for the same things, so expect losses, and name each one.

[A style replaced in a small application, and back](../trials/loans.md) shows what this came to in one case.
