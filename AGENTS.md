# Working in this repository

For people and for agents. [README.md](README.md) says what Livery is, and [the specification](spec/README.md) says what a style is.

[GOALS.md](GOALS.md) says what Livery is for, what it does not do and what goes first when goals conflict. [What is left, in order](#what-is-left-in-order) says what comes next. Read both before you plan a change.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs. Then once: `pnpm exec playwright install chromium` |
| `pnpm dev` | Shows the example in every style on <http://127.0.0.1:4750> |
| `pnpm dev:site` | Shows the site on <http://127.0.0.1:4760>, made anew from the repository at every request |
| `pnpm build` | Builds the command, the preview and the site |
| `pnpm typecheck` | Checks the types of everything |
| `pnpm lint` | Checks lint rules and formatting. `pnpm format` corrects them |
| `pnpm test` | Builds, then runs all tests but the next one. `pnpm exec vitest run cli` runs those of one file |
| `pnpm press` | Builds, then presses everything in the example of each style and names what does nothing. It takes some minutes |
| `pnpm new-style <name>` | Begins a style: a folder with nothing filled in, and the example with no page drawn |
| `pnpm rename-style <name> <new name>` | Gives a style another name everywhere, as long as its version is below 1.0.0 |
| `pnpm progress <name>` | Says how far a style is: what is missing in each layer, what people can do in it, which tests fail and what comes next |
| `pnpm audit-styles` | Measures the styles and prints every result with its number |
| `pnpm check-styles` | Runs `livery check` on the folder of each style and on its example, with every state opened. It takes some minutes, and has to find nothing |
| `pnpm pictures --out <folder>` | Takes pictures of every screen at 1440 and 390 pixels, in light and dark. `--style` and `--screen` narrow it |
| `pnpm pair <new> <other> --out <folder>` | Takes the pictures of the tests that compare two styles: values exchanged, and grey without text |
| `node cli/bin/livery.js check styles/<name>` | Finds what a style lacks, what it imports from outside of its folder, and values and classes that nothing uses |
| `node trials/run.ts` | Prepares a trial with an agent and scores it. [trials/README.md](trials/README.md) says how one goes |
| `pnpm --filter ./site run serve` | Serves the built site on <http://127.0.0.1:4761> under the headers of the server |
| `pnpm --filter ./site run texts` | Lists the Chinese texts that are missing or older than the English ones |

A change is done when `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, and when you have looked at pictures of every screen that it touches, at both widths, in light and in dark.

## Rules

**Styles**

- A style is free in its looks, its compositions and its components. Do not make two styles share code or structure, and do not add an interface between them.
- When a page needs something that the style has not decided, decide it in the style: in the value, the component or the recipe, and in `RATIONALE.md` when it is a decision. A rule in `example/` of a style is for what the content of the station alone needs.
- Styles are not made compatible with any other product, format or tool.
- What the example needs from behaviour comes from Base UI, or from a library made for that one purpose. Do not write focus, position or keyboard handling by hand when one of them has it. Going through the names of a list with the arrow keys is in none of them, and each style has its own.
- Plain CSS in cascade layers with custom properties. No Tailwind, and no style sheet written into the page while it runs: it has to work under `style-src 'self'`.
- Look at other products to learn what they cover. Do not copy their code, their assets or their values.

**Example**

- `example/` holds content, data and addresses, and no style. Every style shows the same.
- It is about the station Fulmar and nothing else. A screen that a recipe needs is added there first.
- Everything in the example of a style that looks as if it could be pressed does something with the data in memory. Leave out what cannot work there.
- What people can do in every style is listed in [spec/capabilities.md](spec/capabilities.md). A new line goes into the document, into `capabilities.json` and into the declarations of all styles, and gets a check in `test/capabilities.ts`.

**Specification**

- Change it when a style shows that it is wrong or silent, together with that style. Names in `spec/vocabulary.md`, `spec/style.schema.json` and `style.json` change together, and a test compares them.
- The numbers of checks and rules stay as they are. What is dropped leaves its number unused.

**Site**

- [site/README.md](site/README.md) says which pages there are and where their words come from. A page takes them from the specification and the styles. Correct them there.
- It is built from the style Ledger. `site/src/look` holds what only the site has: the stage, the demonstration and the cards of the styles. It takes every colour, size of text, corner and time from the values of Ledger, and a test looks for others. Anything else that the site needs and Ledger lacks is added to Ledger, with a rule.
- What looks as if it could be pressed answers, or is not drawn that way. A test presses everything.
- No code names a style, but for the one line that says in which style the site is built.
- What is chosen above a stage moves nothing on the page. A test measures that.

**Text**

- English, plain and direct. One point in a sentence. A heading is a name. Say what the reader can do and why. No slogans, no jokes, no words of our own for things that have a name, and no list that is there for its sound.
- Chinese is written from the facts for its own reader, and not from the English sentences. Read it aloud before you commit it.
- What Livery is stands in the same words in `README.md`, `GOALS.md`, `spec/README.md` and on the site.
- `GOALS.md` and `GOALS.zh-CN.md` say the same and change together.
- Say what is missing or was not checked.
- No absolute paths of your machine, no names of users or machines, no e-mail addresses, no secrets, no names of projects that are not public. Look at pictures and commit messages as well.

**Dependencies**

- Versions are exact and stand in `pnpm-workspace.yaml`. A style repeats those of its components in its `package.json`, which an agent reads when it copies the style.

## What is left, in order

Each item names the goals in [GOALS.md](GOALS.md) that it serves. Do the same for every other change before you plan it. When it serves none of them, leave it for later.

1. **What a real product showed** (G3, G2). The console of [Beacon](https://github.com/openlinkos/beacon) was redone in Ledger once, and then changed from Ledger to Docket once. An ordinary model did each of them from one sentence. Both were trials, and neither was merged into Beacon. They brought this back:
   - The commands that look at a product changed its data.
   - `livery record` refused to make a record of it.
   - Settings, forms and the pages of single objects got new looks, and were not composed anew in the new style.
   - Both styles lack some things that a real product needs.

   This item is done when all four are corrected.
2. **The next style** (G4, G1). There is one way to make a style now: [Make a style](spec/contribute.md). Nobody has made a whole style in this way yet. The next one is, and its structure differs from that of the first two.
3. **A second kind of product** (G1). Make styles for content sites and documentation sites.

## Commits

One purpose each. The subject is `type(scope): what changed` in English, for example `feat(ledger): add a slider`. Types: `feat`, `fix`, `docs`, `test`, `build`, `ci`, `chore`, `refactor`. Scopes: `spec`, `cli`, `preview`, `example`, `site`, the name of a style, or none. No trailers such as `Co-authored-by`.
