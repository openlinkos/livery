# Working in this repository

For people and for agents. [README.md](README.md) says what Livery is, and [the specification](spec/README.md) says what a style is.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs. Then once: `pnpm exec playwright install chromium` |
| `pnpm dev` | Shows the example in every style on <http://127.0.0.1:4750> |
| `pnpm build` | Builds the command and the preview |
| `pnpm typecheck` | Checks the types of everything |
| `pnpm lint` | Checks lint rules and formatting. `pnpm format` corrects them |
| `pnpm test` | Builds, then runs all tests. `pnpm exec vitest run cli` runs those of one file |
| `pnpm audit-styles` | Measures the styles and prints every result with its number |
| `pnpm pictures --out <folder>` | Takes pictures of every screen at 1440 and 390 pixels, in light and dark. `--style` and `--screen` narrow it |
| `pnpm pair <new> <other> --out <folder>` | Takes the pictures of the tests that compare two styles: values exchanged, and grey without text |
| `node cli/bin/livery.js check styles/<name>` | Finds what a style lacks, and values and classes that nothing uses |

A change is done when `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, and when you have looked at pictures of every screen that it touches, at both widths, in light and in dark.

## Rules

**Styles**

- A style is free in its looks, its compositions and its components. Do not make two styles share code or structure, and do not add an interface between them.
- When a page needs something that the style has not decided, decide it in the style: in the value, the component or the recipe, and in `RATIONALE.md` when it is a decision. A rule in `example/` of a style is for what the content of the station alone needs.
- Styles are not made compatible with any other product, format or tool.
- What the example needs from behaviour comes from Base UI, or from a library made for that one purpose. Do not write focus, position or keyboard handling by hand.
- Plain CSS in cascade layers with custom properties. No Tailwind, and no style sheet written into the page while it runs: it has to work under `style-src 'self'`.
- Look at other products to learn what they cover. Do not copy their code, their assets or their values.

**Example**

- `example/` holds content, data and addresses, and no style. Every style shows the same.
- It is about the station Fulmar and nothing else. A screen that a recipe needs is added there first.

**Specification**

- Change it when a style shows that it is wrong or silent, together with that style. Names in `spec/vocabulary.md`, `spec/style.schema.json` and `style.json` change together, and a test compares them.
- The numbers of checks and rules stay as they are. What is dropped leaves its number unused.

**Text**

- English, plain and direct. One point in a sentence. A heading is a name. Say what the reader can do and why. No slogans, no jokes, no words of our own for things that have a name, and no list that is there for its sound.
- Say what is missing or was not checked.
- No absolute paths of your machine, no names of users or machines, no e-mail addresses, no secrets, no names of projects that are not public. Look at pictures and commit messages as well.

**Dependencies**

- Versions are exact and stand in `pnpm-workspace.yaml`. A style repeats those of its components in its `package.json`, which an agent reads when it copies the style.

## Commits

One purpose each. The subject is `type(scope): what changed` in English, for example `feat(ledger): add a slider`. Types: `feat`, `fix`, `docs`, `test`, `build`, `ci`, `chore`, `refactor`. Scopes: `spec`, `cli`, `preview`, `example`, the name of a style, or none. No trailers such as `Co-authored-by`.
