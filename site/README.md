# The site

<https://livery.openlinkos.com> is made from this repository. `pnpm dev:site` shows it on <http://127.0.0.1:4760> while you write. `pnpm build` writes it into `site/dist`, and `pnpm --filter ./site run serve` serves that on <http://127.0.0.1:4761> under the same headers as the server.

## Pages

Every page is in English and, below `/zh`, in Chinese. Every page is also there as Markdown with `.md` at the end of its address, and `/llms.txt` lists them.

| Address | Kind | What it says, and from where |
| --- | --- | --- |
| `/` | `home` | What Livery is, the text for an agent, the example in every style, what a style contains and how a change of style is counted |
| `/styles` | `gallery` | Every style of `preview/src/styles.ts` with the same screen of the example |
| `/styles/<style>` | `style` | Every screen, whom the style suits, its answers to the eighteen questions: `style.json` |
| `/styles/<style>/rationale`, `/rules` | `document` | `RATIONALE.md` and `RULES.md` |
| `/styles/<style>/values` | `values` | The custom properties in `values/`, in the groups of their comments |
| `/styles/<style>/components`, `/recipes` | `parts` | What `style.json` lists, with a picture of each |
| `/styles/<style>/components/<name>`, `/recipes/<name>` | `part` | The part as it runs, its properties and comments from the source, the rules that name it, the files that use it |
| `/styles/<style>/checks` | `checks` | `spec/checks.md` and `AUDIT.md` in one table |
| `/styles/<style>/changes`, `/changes` | `changes` | `CHANGES.md` of the style, and of all styles and the specification |
| `/spec`, `/spec/<document>` | `document` | The documents in `spec/` |
| `/spec/vocabulary` | `vocabulary` | `spec/vocabulary.md`, with a link from each name to the part in every style |
| `/replace/loans` | `document` | `trials/loans.md`. The home page and `/replace` take their numbers from its tables |
| `/agents`, `/replace`, `/contribute` | `guide` | What an agent reads and runs, how a style is replaced, how one is made |

A new style needs no work here: its line in `preview/src/styles.ts` adds its pages.

## Where things are

| Folder or file | What it holds |
| --- | --- |
| `src/model.ts` | The slots of each kind of page. `pnpm typecheck` fails when one is missing |
| `src/sources/` | Reads the specification, the styles and their source |
| `src/site.ts` | Fills the slots, for both languages |
| `src/text/en.ts`, `src/text/zh.ts` | The words that no document of the repository has |
| `content/zh/` | The documents in Chinese, under the same paths as the English ones |
| `src/pages/` | Turns a page into HTML with the components and recipes of a style |
| `src/text.ts` | Turns the same page into Markdown |
| `src/islands/` | The parts that a person operates |
| `server/nginx.conf`, `Dockerfile` | How it is served |

## Change the look

The look is in `src/pages/`, `src/islands/` and the style. `src/style.css` imports the style and adds nothing. The words, their order within a slot and the addresses come from the model and stay as they are when the look changes.

These hold for every look, and `site/test` checks them:

- What is chosen above a stage changes nothing outside it: not the height of the page, not the place of the stage, not the scrolling.
- The page can be read without scripts, and nothing in it needs a style or a script in the HTML. The policy of the server refuses both.
- Nothing is wider than a window of 390 pixels, and axe finds nothing in light or in dark.
- The first page loads at most 215 kB before it can be used.

## Chinese texts

The first line of a document in `content/zh/` names the version of the English text that it was written to. When the English text changes, the site shows the English one with a note until the Chinese one has followed:

1. `pnpm --filter ./site run texts` lists what is missing or older.
2. Write the text. Keep the sections, tables and numbers of rules, which the pages are made from.
3. `pnpm --filter ./site run texts <path>` notes that it is up to date.
