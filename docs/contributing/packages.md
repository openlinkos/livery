# The packages from inside

For whoever changes one. What a package is for, and how a project uses it, is in its own readme, which npm shows to everybody. These readmes therefore have no link that leads to a file beside them.

## `packages/spec`

| File in `src` | What it decides |
| --- | --- |
| `definition.ts` | What an interface can say, and the React props that follow from it |
| `vocabulary.ts` | The words that components share, and the states |
| `families.ts` | The looks that components share |
| `icons.ts` | The names of icons |
| `icon-words.ts`, `component-words.ts` | What people and other libraries call them, to find them by |
| `tokens.ts` | The token roles, what each has to meet, and what is the same in every style |
| `dom.ts` | How parts, choices and states show in the DOM |
| `manifest.ts` | What the manifest of a style contains |
| `layout.ts` | What can be wrong with the layout of a page, and the function that finds it |
| `catalogue.ts` | What each component is built on, and what was decided about it |
| `components/<component>/definition.ts` | The interface of one component |

`scripts/guide.ts` takes from the page of each component when to use it, its first example and its rules, and `scripts/write-files.ts` writes them as `guide.json`. `livery find` answers from it.

The conformance suite is a package of its own, because it brings test tools with it.

To change an interface:

1. Edit `definition.ts`.
2. Run `pnpm typecheck`. It reports every use of what is gone: in the implementation, the site, the tests and the examples in the documents.
3. Change the component's suite in `packages/conformance/src/components`, its broken examples in `packages/livery/test/components`, and its style sheet. The type checker does not read CSS; the suite does.
4. Run `pnpm generate` for the tables, and `pnpm test`.

## `packages/conformance`

| File in `src` | What it decides |
| --- | --- |
| `contract.ts` | The checks that every component goes through |
| `style.ts`, `sheets.ts` | The checks of the tokens and the style sheets |
| `looks.ts`, `sight.ts`, `picture.ts`, `color.ts` | What can be seen, and how different it looks |
| `suite.ts`, `variants.ts` | What a suite says about its component, and the variants that follow from it |
| `components/<component>.ts` | What the suite needs to know about one component, and its own checks |
| `shared` | Checks that several suites have |
| `style-package.ts`, `manifest-problems.ts` | What a style package contains |

## `packages/livery`

| Folder | What it holds |
| --- | --- |
| `src/components/<component>` | One component |
| `src/foundation` | What components are built with. Not exported |
| `test/install.test.ts` | Every package as a product gets it: packed, installed into an empty project, rendered on a server and taken over in a browser, with every style |
| `css/components/<component>.css` | What one component needs to work, and its plain look |
| `css/families.css` | The looks that components share |
| `css/motion.css` | What moves without a style, and [how it is marked](../spec/motion.md) |
| `css/reset.css`, `css/constants.css` | The page itself, the focus ring, less movement; what is above what |
| `tokens` | The neutral value of every token role |

[The readme](../../packages/livery/README.md#cascade-layers) says which cascade layer holds what.

## `packages/cli`

Each command has a file with its name, which is read only when the command is called. So `livery --help` takes as long as Node itself.

| File in `src` | What it decides |
| --- | --- |
| `commands.ts` | The commands with their options, and what `--help` says |
| `run.ts`, `result.ts` | How a command is called and how it ends |
| `project.ts`, `packages.ts` | What is read of a project, and how its package manager is called |
| `check.ts`, `elements.ts`, `rewrite.ts` | The rules, the component for each element, and what is certain enough for `--fix` |
| `search.ts`, `interface.ts`, `provider.ts` | How a question finds its component, and how the answer is written |
| `entry.ts`, `legacy.ts`, `brand.ts`, `instructions.ts` | What `init` writes: the file that names the style, the layer for old CSS, the accent, the section in `AGENTS.md` |
| `browser.ts`, `serve.ts`, `pictures.ts`, `report.ts` | How pictures are taken and compared |
| `declared.ts`, `places.ts`, `apply.ts`, `undeclared.ts` | What a release can say about its names, and where a project uses them |
| `test/whole-projects.test.ts` | The commands in real projects: packages from a registry on this machine, a build, a browser |

It depends on the specification and on a parser. Playwright is that of the project and is not among its packages.
