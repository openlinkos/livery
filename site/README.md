# The site

What Livery is, its documentation and its styles, at <https://livery.openlinkos.com>. [What it looks like and why](DESIGN.md) is a document of its own. This one says how a page gets to a device, and what a page has to do so that it gets there fast.

## How a page is delivered

The build writes every page as HTML, in English and in Chinese. The HTML has the words of the page and names one style sheet, so the first picture needs two files and no script. Then the application comes and takes the HTML over.

| Folder | What it does |
| --- | --- |
| `build/stills.ts` | Renders the pages. It starts from `seeds` in `src/delivery/server.tsx` and follows every link, so a new page is found when something leads to it. |
| `build/sheets.ts` | Leaves in the first sheet of a page what its HTML needs. The whole sheet comes after the first picture. |
| `build/chunks.ts` | Says which file a module goes into. |
| `build/markdown.ts` | Writes every page as text too, see [Pages as text](#pages-as-text). |
| `build/llms.ts` | Writes `/llms.txt`: what there is to read. |
| `build/pack.ts` | Packs every text with Brotli and gzip, so that the server does not have to. |
| `src/delivery` | What runs in the browser for this, and what a page can use. |
| `server/nginx.conf` | Sends the HTML in the language of the visitor, and lets hashed files be kept for ever. |

- **A visitor who has chosen a look** gets the same HTML. `src/delivery/first.js` stands in its head and puts on dark, compact, the direction or another style before anything is drawn. It also asks for the two fonts of that style, so that nobody fetches those of another. The policy allows it by its hash. The build stops when the hash in `server/nginx.conf` is not right, and says which one is.
- **What somebody does before the application is there** waits for it. `src/delivery/first.js` notes every press, key, choice and letter, and keeps them from React. The browser does its own part at once: it ticks the box, writes the letter and follows an ordinary link. When React has taken the page over, `src/delivery/handover.ts` does everything again in the same order, in one go. No page has to do anything for it.
- **A screen in a page** (`stillAddress` in `src/place.ts`) is HTML as well. Its application starts when somebody points at it, or at once with `isAwake`.

## What a page has to do

1. **Its first render is the same everywhere.** The server renders it once for everybody. What only the device knows comes from a hook that changes a moment later:

   | For | Use |
   | --- | --- |
   | Anything that depends on the device: its clock, its zone, its window, what it has kept | `useAlive()`, which is false in the HTML and in the first render |
   | A moment, written in the zone of the reader | `useWritten(at)` |
   | "Now", in an example | `useOpened()` |
   | The language, for words | `useLooks().place.view` |
   | How the document looks: mode, density, direction, motion | `useLooks().worn` |
   | The title of the page | `useTitle(title)`, which the HTML needs too |

2. **What one can read the page without comes later.** Put it into `<Near>` with `lazy`, in a place that has its size. Its script is fetched when it is about to be seen. `whenIdle` does the same for something that is not a component.
3. **What only one page needs is imported by that page.** An import from `src/frame`, `src/parts` or `App.tsx` is paid for by every page. What the specification says about the components is 43 kB, so a page that only says how many there are takes the number from `virtual:counts`, and one that only names them `docs/groups.ts`.
4. **A component that opens something** (`Dialog`, `Menu`, `CommandPalette`) brings 63 kB with it, and a table or a form 84 kB. Neither belongs on `/`, `/start`, `/foundations`, `/patterns`, `/styles` or `/pages/console`. `src/parts/PageText.tsx` shows how a menu comes when somebody is about to press its button.
5. **A picture below the first view** has `loading="lazy"`, its size, and `sizes`.
6. **No `style` with a value that changes from build to build.** The build turns `style` into a rule in the first sheet, and the sheet would change its name each time.

## What a page wears

The document wears the style, on every page. `ownStyle` in `src/place.ts` says which addresses have one of their own: those of the styles. Everything else has the one that was chosen, and the usual one is the first in `src/order.ts` that has a folder in `styles/`.

A part of a page can be light or dark whatever the page is, with `data-mode="light"` or `"dark"` on it. That is part of every style, and how the colours are shown beside each other.

The site is a project like any other: its rules are in the layer `livery.project`, use the token roles and never ask which style it is. `scripts/values.ts` reads the values of the styles, so that a page can write them beside what they do.

## Where a page comes from

| Pages | Come from |
| --- | --- |
| `/components/<name>`, `/spec/<name>` | `docs/`, read by `plugins/documents.ts` when the site is built. The examples of the documents run on the page: `src/docs/Snippet.tsx` shows them, and `src/docs/given.tsx` has the data that they ask for |
| More examples of a component | `src/components/<name>.tsx`. `plugins/examples.ts` finds the code of each |
| `/patterns/<name>` | `docs/spec/patterns.md`: each heading is a page, and the last line of each names its screens |
| `/foundations/<name>` | `src/foundations/topics/<name>.tsx`, with the values of the style that one wears |
| `/pages/console/<screen>` | [`pages`](../pages/README.md) |
| The pictures of screens and components | `scripts/shots.ts`, before the site is built |
| What a style passes, on its page | `pnpm --filter @openlinkos/livery-site measure <style>` runs the checks and keeps the result in `src/style/measured.json`. When a file of the style has changed since, the page says so |

A new address needs its first word in `server/nginx.conf` and in `src/routes.ts`.

## Translations

The site is there in English and Chinese. What a page of the site says stands in its file, in both languages (`copy` in `src/words.ts`).

The documents in `docs/` are written in English and change often. Their Chinese is not a second document: `translations/zh-CN` has it for each paragraph, heading, entry and cell, found by the English words. When somebody changes a sentence there, the Chinese page shows the new sentence in English, and `test/words.test.ts` names it. To translate it:

```sh
node scripts/translations.ts list /tmp/list.txt          # what has no Chinese, numbered
node scripts/translations.ts take /tmp/list.txt /tmp/answers.txt   # the same numbers in Chinese
node scripts/translations.ts tidy                        # throws away what no document says any more
```

A word that several documents use stands in `shared.json`. Where it means something else in one of them, that document's own file says so: “Space” is a key, and in `spec/tokens.json` a distance.

`take` refuses a piece whose code or links are not those of the English one. `docs/spec/decisions.md` is there in English only, and the page says so.

## Pages as text

Every page is there as Markdown at its address with `.md`, in both languages: `/components/button.md`, `/pages/console/machines.md?language=zh-CN`. A document is sent as it was written, with links that work anywhere. The text of a screen is its code. Everything else is made from the HTML of the page by `build/markdown.ts`, so the two say the same: it leaves out what is there to be pressed or looked at (`stage`, pictures, buttons), and writes headings, lists, tables, facts, code and differences. `data-label` on an element puts a colon after it.

## Budgets

`test/delivery.test.ts` has one for each kind of page: the files, and the packed size of the scripts, of the first sheet, of all sheets and of the fonts. It also checks that the words of every page are in its HTML, that one sheet and one short script are all that the first picture waits for, that the application goes on with the HTML instead of making it anew, and that no script is larger than 100 kB.

```sh
pnpm build
LIVERY_SITE=http://127.0.0.1:8080 pnpm exec vitest run --project site
```

The budgets need the image, or nginx with `server/nginx.conf`, because Vite's preview packs nothing. When a page is over its budget, look first whether something can come later. Raise the number only with the reason in the commit.

`test/early.test.ts` presses, chooses and writes on pages whose application is not there yet, before their scripts have come and while they start on a slow phone. `LIVERY_SLOW=6` runs every test on a machine that is six times slower.
