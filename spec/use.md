# Use a style in a new project

This is written for the agent that does the work. <https://livery.openlinkos.com/llms.txt> lists the styles, and the short page of each has two lines to run in the root of the project. They bring the command, which is `node .livery/livery.mjs` from then on. `livery` stands for that here. `livery --help` lists what it can do.

1. **Copy the style into the project.** `livery use <style>` copies the folder to `src/<style>`, writes `.livery/lock.json`, puts three skills for agents into `.claude/skills` and `.agents/skills`, and lists the packages to install. Install them in the versions that it names. The example application of the style does not become a part of the interface. It is in `.livery/cache`, for reading. Commit the copy as it is, before you change anything in it. Later this commit tells your changes from those of the style.
2. **Read.** `RULES.md` in full, `style.json` for what there is, "Page composition" and "Interaction" in `RATIONALE.md`. `livery guide <recipe>` prints the properties of a recipe, its rules and a page of the example that uses it. `livery find "<what you need>"` finds a component. In the example application, read the start of the application and then one page for each recipe that you need, from the data to the frame.
3. **Import `style.css` once**, where the application starts, and connect the router if the style asks for it. `RULES.md` says how, and what to write when the project has no router.
4. **Choose a recipe for each page.** Write down for every page of the application which recipe it is. A page that fits none is composed from components, and the reason is written into the note of step 8. An address that does not exist, or an object that does not exist, is the recipe `empty` inside the frame, with a link to a page that does.
5. **Build the frame first**, then one list with its object and its form, with real data. Look at them at 1440 and 390 pixels, in light and in dark, before you build the rest.
6. **Say what the style leaves to you.** Texts, data, addresses and permissions are the project's. Write the texts in the voice that the rationale describes.
7. **Check.** Run `livery check` until it ends with 0. It opens the pages of the application and measures them, and reads the source. Then go through [Checks](checks.md).
8. **See what the next agent will read.** `livery use` has written these lines into `AGENTS.md`, between two marks. Write what else the project needs above or below them:

   ```markdown
   The interface is built in the Livery style <Style> <version>, in src/<style>.
   - Before you change anything that is seen, use the skill `livery-build-ui`.
   - To give the project another style, use the skill `livery-switch-style`.
   - To judge how a page looks, use the skill `livery-review-ui`.
   - Find a component: `node .livery/livery.mjs find "<what you need>"`
   - When you are done: `node .livery/livery.mjs check`. It has to end with 0.
   ```

The copy belongs to the project. Change it where the project needs something else, and change the value or the component, so that every page follows. Write a comment beside each change that says what the project needed: whoever updates or replaces the style has to know it.
