# The site

<https://livery.openlinkos.com> is made from this repository. `pnpm dev:site` shows it on <http://127.0.0.1:4760> while you write. `pnpm build` writes it into `site/dist`, and `pnpm --filter ./site run serve` serves that on <http://127.0.0.1:4761> under the same headers as the server.

## Pages

Every page is in English and, below `/zh`, in Chinese. Every page is also there as Markdown with `.md` at the end of its address, and `/llms.txt` lists them.

| Address | Kind | What it says, and from where |
| --- | --- | --- |
| `/` | `home` | What Livery is, with a demonstration that plays by itself. Every style with a finished screen, what it is like and what it is made for. The text for an agent, what a style contains and how a change of style is counted |
| `/styles` | `gallery` | The same cards of every style in `preview/src/styles.ts` |
| `/styles/<style>` | `style` | Every screen, whom the style suits, what people can do in it, its answers to the eighteen questions: `style.json` |
| `/styles/<style>/rationale`, `/rules` | `document` | `RATIONALE.md` and `RULES.md` |
| `/styles/<style>/values` | `values` | The custom properties in `values/`, in the groups of their comments |
| `/styles/<style>/components`, `/recipes` | `parts` | What `style.json` lists, with a picture of each |
| `/styles/<style>/components/<name>`, `/recipes/<name>` | `part` | The part as it runs, its properties and comments from the source, the rules that name it, the files that use it |
| `/styles/<style>/checks` | `checks` | `spec/checks.md` and `AUDIT.md` in one table |
| `/styles/<style>/changes`, `/changes` | `changes` | `CHANGES.md` of the style, and of all styles and the specification |
| `/spec`, `/spec/<document>`, `/contribute` | `document` | The documents in `spec/`. The one that says how a style is made stands in the bar at the top |
| `/spec/vocabulary` | `vocabulary` | `spec/vocabulary.md`, with a link from each name to the part in every style |
| `/replace/loans` | `document` | `trials/loans.md`. `/replace` takes its numbers from `trials/runs` |
| `/agents`, `/replace` | `guide` | What an agent reads and runs, how a style is replaced |

A new style needs no work here: its line in `preview/src/styles.ts` adds its pages. A style below version 1.0.0 is not finished, and has none.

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
| `src/look/` | The style sheets of the stage, the demonstration and the cards |
| `server/nginx.conf`, `Dockerfile` | How it is served |

## Change the look

The look is in `src/pages/`, `src/islands/`, `src/look/` and the style that `src/style.css` imports. The words, their order within a slot and the addresses come from the model, and stay as they are when the look changes. A new look can replace every file in these folders. It gets each page as one object of `src/model.ts`, and `pnpm typecheck` names what it does not use correctly.

What each kind of page has to say is written in `model.ts` beside its slots. For the first page that is:

| Slot | What a visitor learns from it |
| --- | --- |
| `title`, `lead`, `more` | What Livery is and what one does with it |
| `demo` | What happens when one says a sentence to an agent. The first act builds an interface, and each later act gives it another style. Every act has its sentence, the four steps of the agent, and the colours of its style |
| `styles` | Which styles there are, seen beside each other: a finished screen, one line about the character, whom it is for |
| `start` | The text to copy |
| `contains`, `replace` | What is in a style, and what stays and what changes with another one |

These hold for every look, and `site/test` checks them:

- Everything that looks as if it could be pressed answers (`press.test.ts`).
- What is chosen about a stage changes nothing outside it: not the height of the page, not the place of the stage, not the scrolling (`stage.test.ts`).
- The wheel over the application moves the page until somebody uses the application (`demo.test.ts`).
- On a machine at a quarter of the speed of a laptop, no task takes 200 ms, every press is answered within 200 ms, and another style is drawn within 300 ms (`speed.test.ts`).
- Nothing on a page moves as it loads, also when a font comes late (`speed.test.ts`).
- The page can be read without scripts. Its HTML has no style and one script, a line in the head that has the font read before the page is drawn. The policy of the server names that line by its hash and refuses everything else.
- Nothing is wider than a window of 390 pixels, and axe finds nothing in light or in dark.
- The first page loads at most 215 kB before it can be used, and at most 900 kB with its pictures and the application in every style.

## The application on a page

`/view/<style>/<address>` is the example application alone in one style. A stage shows it in a frame, and `src/islands/apps.ts` holds the frames: one for each style, all in the same place and at the same address. Another style is therefore there when it is chosen, and another screen is a step inside the application.

The application imports its files in several steps, each of which would take a journey to the server. `scripts/build.ts` therefore writes a document for each style, `view/<style>.html`, that names all of them. The page around it names those of the style that is seen first as well, as files that the browser may bring ahead.

`preview/src/view.tsx` hears three messages from the page around it:

| Message | What the application does |
| --- | --- |
| `{ go: "/science" }` | Goes to an address |
| `{ hold: true }` | Scrolls none of its lists, so that the wheel and the finger move the page. A press inside it ends that |
| `{ rest: true }` | Stops every movement, because nobody sees it |

It tells the page its own address with `{ at: "/science" }`.

`src/islands/moves.ts` reads what the application shows: its words, its planes, its drawings and its controls. With that it lets one style grow out of another. A word that both say moves from its old place to its new one. It knows nothing about a style, so a new one needs no work there.

## How a page loads

The server is far from many visitors and speaks HTTP/1.1. A browser has six connections to it, opening one takes three journeys, and each file takes at least one more. `scripts/build.ts` and `scripts/pictures.ts` keep the number of files small:

- The first font is in the style sheet of the pages. Both come over the connection that is already open, and the page is drawn in its own font from the start.
- Small pictures that stand together are one file, a sheet with a screen below the other. `src/sources/screens.ts` says which.
- The mark in the bar is part of the page.
- Everything under `/assets/` has a hash in its name, is kept by the browser for a year, and is served as Brotli or gzip that the build has made.

## The demonstration

`src/islands/player.ts` is its clock and `src/islands/demo.tsx` what one sees of it. All of its times stand at the top of `player.ts`. Its sentence is the first sentence of the text for an agent in `src/text/`, so the two cannot differ.

- The page is written as the first act ends, with a picture of the finished interface, and the demonstration goes on from there. The application takes the place of its picture when it has come, and an empty window is seen from the second round on.
- On a phone the title, the sentence, the keys and the window stand together on the first screen, and all other text comes after them.
- It wakes when a letter or a step is due, and nothing runs in between.
- It stands while less than a third of the stage is seen, and while the window is hidden.
- A press or a key inside the application ends it, and the application stays as it is. The buttons below then change the style of what is being used.
- Who asked for less movement sees every act as it ends, and chooses between them. Without scripts there is a picture.

## Chinese texts

The first line of a document in `content/zh/` names the version of the English text that it was written to, and `english` does the same in a `style.json`. A change of an English text and of its Chinese one belong together: `test/model.test.ts` fails while one is older, and the site says so above the text.

1. `pnpm --filter ./site run texts` lists what is missing or older.
2. Write the text. Keep the sections, tables and numbers of rules, which the pages are made from.
3. `pnpm --filter ./site run texts <path>` notes that it is up to date.
