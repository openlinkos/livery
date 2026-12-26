# Use a style in a new project

This is written for the agent that does the work. Commands are those of the `livery` command in [cli](../cli/README.md).

1. **Copy the style into the project.** `livery add <style> --to src/<style>` copies the folder, writes `livery.json` and lists the packages to install. Install them in the versions that it names.
2. **Read.** `RULES.md` in full, `style.json` for what there is, "Page composition" and "Interaction" in `RATIONALE.md`. Open the source of a recipe before you use it: its properties are documented there.
3. **Import `style.css` once**, where the application starts, and connect the router if the style asks for it. `RULES.md` says how.
4. **Choose a recipe for each page.** Write down for every page of the application which recipe it is. A page that fits none is composed from components, and the reason is written into the project's notes.
5. **Build the frame first**, then one list with its object and its form, with real data. Look at them at 1440 and 390 pixels, in light and in dark, before you build the rest.
6. **Say what the style leaves to you.** Texts, data, addresses and permissions are the project's. Write the texts in the voice that the rationale describes.
7. **Check.** Run `livery check`, then go through [Checks](checks.md).
8. **Leave a note for the next agent** in the project's `AGENTS.md` or `CLAUDE.md`:

   ```markdown
   The interface is built in <Style> <version>, in src/<style>. Read src/<style>/RULES.md before you change
   anything that is seen. Run `livery check` afterwards; it has to find nothing.
   ```

The copy belongs to the project. Change it where the project needs something else, and change the value or the component, so that every page follows.
