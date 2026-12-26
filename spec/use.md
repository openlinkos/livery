# Use a style in a new project

This is written for the agent that does the work. `livery --help` lists the commands. In a clone of this repository the command is `node <clone>/cli/bin/livery.js`.

1. **Copy the style into the project.** `livery add <style> --to src/<style>` copies the folder, writes `livery.json` and lists the packages to install. Install them in the versions that it names. The example application of the style is not copied. The command prints where it is. Commit the copy as it is, before you change anything in it. Later this commit tells your changes from those of the style.
2. **Read.** `RULES.md` in full, `style.json` for what there is, "Page composition" and "Interaction" in `RATIONALE.md`. Open the source of a recipe before you use it: its properties are documented there. In the example application, read the start of the application and then one page for each recipe that you need, from the data to the frame.
3. **Import `style.css` once**, where the application starts, and connect the router if the style asks for it. `RULES.md` says how, and what to write when the project has no router.
4. **Choose a recipe for each page.** Write down for every page of the application which recipe it is. A page that fits none is composed from components, and the reason is written into the note of step 8. An address that does not exist, or an object that does not exist, is the recipe `empty` inside the frame, with a link to a page that does.
5. **Build the frame first**, then one list with its object and its form, with real data. Look at them at 1440 and 390 pixels, in light and in dark, before you build the rest.
6. **Say what the style leaves to you.** Texts, data, addresses and permissions are the project's. Write the texts in the voice that the rationale describes.
7. **Check.** Run `livery check`, then go through [Checks](checks.md).
8. **Leave a note for the next agent** in the project's `AGENTS.md` or `CLAUDE.md`:

   ```markdown
   The interface is built in <Style> <version>, in src/<style>. Read src/<style>/RULES.md before you change
   anything that is seen. Run `livery check` afterwards; it has to find nothing.
   ```

The copy belongs to the project. Change it where the project needs something else, and change the value or the component, so that every page follows. Write a comment beside each change that says what the project needed: whoever updates or replaces the style has to know it.
