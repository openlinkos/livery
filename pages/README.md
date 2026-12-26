# @openlinkos/livery-pages

Complete page sets for [Livery](https://livery.openlinkos.com), as code that compiles. Their pages show what a whole screen looks like when it is made of nothing but Livery: for agents to start from, and for every style to be judged on.

```sh
npm install --save-dev @openlinkos/livery-pages
```

The code of the pages is in `src/console/pages`. Copy the page that is most like yours into the project and change it there. A product does not import from this package. [All screens to look at](https://livery.openlinkos.com/pages/console).

There is one set, `console`: the pages of a console that watches machines and services, in all their states. The company, the people and the machines in it are invented.

| Import from `@openlinkos/livery-pages` | What it is |
| --- | --- |
| `pageSets`, `consolePages` | The sets, each with its `manifest` and `Show`, which shows one screen |
| `…/lazy` | `pageSets` once more, where `Show` fetches a page when it is shown, under a `Suspense`. `load(screen)` fetches it before |
| `…/manifest` | The manifests as data, without React: for a list, a test, a script |
| `…/checks` | For Vitest in browser mode: `checkScreens(set, "layout" \| "accessibility", view)`. [What it checks](https://livery.openlinkos.com/spec/conformance#whole-pages) |

## The manifest

`src/console/manifest.ts` lists every screen of the set:

| Field | What it says |
| --- | --- |
| `id` | The name of the screen, such as `machines` or `machines.no-match`: the page, and the state if it is not the usual one |
| `page`, `state` | The same for people |
| `route` | The address that the page would have |
| `shows` | What to look at |
| `usual` | Whether people see it like this most of the time |

An id never changes and is never used again: pictures, documents and styles refer to it. [The patterns](https://livery.openlinkos.com/spec/patterns) name the screens that show each rule.

The manifest also has the languages of the set, and the moment and the time zone of all its screens. `LiveryProvider` gets them as `now` and `timeZone`, so that a screen looks the same whenever it is drawn.

## What is where

| In `src/console` | What it holds |
| --- | --- |
| `manifest.ts` | The screens |
| `screens/` | What each screen shows: a page with its data and its state. A file for each page |
| `screens.tsx`, `lazy.tsx` | All of them at once, and one page at a time |
| `frame.tsx` | The frame that the pages share |
| `pages/` | The pages. This is what one starts from |
| `data/` | The invented data, with its types |
| `words/` | Everything that the pages say, in English and Chinese |
| `conditions.ts` | Which `status` each condition of a machine, a monitor or an alert has |

## Writing a page in this package

- A page uses only components of [the catalogue](https://livery.openlinkos.com/spec/catalogue), imported from `@openlinkos/livery`. No plain elements for what a component covers, no `className`, no `style`. A test runs `livery check` on every file.
- When a page needs something the specification does not have, the specification is extended first.
- Data comes in as props, and what a person does goes out through handlers. One that can fail says whether it worked, and the page speaks of success only then.
- No button does nothing. What a page cannot do is left out.
- Example data is invented and says nothing about a real person, company or machine. Names and addresses are those that are kept for examples: `example.com`, `192.0.2.0/24`.
- Every page has its usual state, and those of the others that people meet: nothing there yet, nothing found, loading, failed, out of date, very long names, something open, something wrong in a form.
- Every text is there in every language of the set.

## Adding a screen

1. Add it to the manifest. The type checker then wants it in `screens/`.
2. Write it there, in the file of its page, and what it needs in `pages`, `data` and `words`.
3. Run `pnpm build`, then `pnpm exec vitest run pages`.
4. Look at it on the site, at `/pages/console/<id>`: light, dark, in Chinese and at 390 pixels.

## Licence

MIT
