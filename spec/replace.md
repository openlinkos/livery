# Replace the style of a project

This is written for the agent that does the work. The interface of an existing project gets another style: every page is composed anew from the recipes of the new style, and nothing the project does is lost.

What stays as it is: data and where it comes from, addresses, permissions, behaviour, texts. What is replaced: values, components, the composition of every page, movement.

## 1. Count what is there

Do this before you change anything, on a branch of its own.

1. List every page with its address and the states that can be reached on it: the form that a button opens, a menu, a tab, an empty list, an error. Write them into a file for the command:

   ```json
   [
     { "name": "orders", "url": "http://localhost:3000/orders" },
     { "name": "orders, new", "url": "http://localhost:3000/orders", "press": ["New order"] }
   ]
   ```

2. `livery inventory --pages pages.json --source src --out before.json` counts links, fields, buttons, headings and what the handlers of the source call.
3. Take pictures of every page at 1440 and 390 pixels.
4. Write down what only the old style has: the path of its components, the prefix of its classes, the names of its values. These texts go into `replaces` in `livery.json`.
5. Run the tests of the project and keep the result.

## 2. Bring the new style in

1. `livery add <style>` copies it. The old one stays until the last page has changed.
2. Read `RULES.md`, "Page composition" in `RATIONALE.md`, and `style.json`.
3. Write a table with one line for each page: the page, the recipe it becomes, what moves to another place, what the new style shows in another way. An example: "Orders: `list`. The filter by state in the side column becomes the counts. Export goes into the menu after the main action."
4. Write a second table for the components: old part, its name in the vocabulary, the part of the new style. When both styles have a `style.json`, the two maps give it.
5. For something that neither the vocabulary nor `own` of the new style covers, build a component from the values and rules of the new style, in the project and not in the folder of the style.

## 3. Change it

1. The frame first, then one list with its object and its form. Compare them with the example of the style before you go on.
2. Then page by page, following the table. Compose each page anew from its recipe. Exchanging the components inside the old composition gives neither the old style nor the new one.
3. Keep every handler, every field and every link. Where the new composition has no place for something, look in the rationale for where the style puts things of that kind.
4. Keep the texts. Change one only where the new style says the thing in another way, and note each change.
5. Remove the old style: its files, its packages, its values, its fonts.

## 4. Verify

The change is complete when all of these hold:

| What | How | Complete |
| --- | --- | --- |
| Old values and components left | `livery check` | 0 |
| Values that are not from the new style | `livery check` | 0 |
| Links, fields, buttons and headings lost | `livery inventory` again with the same pages, then `livery compare before.json after.json` | 0, or each one that moved is named with its new place |
| Handlers lost | The same command | 0 |
| Tests of the project | As before | The same result as before |
| Pictures of every page at 1440 and 390, light and dark | Beside the example of the style and the rules | Each page is recognised as the style, and no rule is broken |
| The checks for a project | [Checks](checks.md) | All passed |

Buttons and headings can change their place or their name on purpose, for example when a filter becomes a count. Go through the list that the command prints, and write beside each entry where the thing is now. An entry without such a place is a loss.

Report the counts, the two tables and the pictures to the person who asked for the change.
