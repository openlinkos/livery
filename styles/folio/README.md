# @openlinkos/livery-style-folio

Folio is a style of [Livery](https://livery.openlinkos.com) for consoles in which people run things: machines, services, accounts, records. One sheet, ruled lists from edge to edge, words in ink, and colour only for what differs.

It has a light and a dark mode that were designed together, a comfortable and a compact density, fonts for Latin text and code with system fonts for Chinese, and one set of icons. The reasons are in [DESIGN.md](https://github.com/openlinkos/livery/blob/main/styles/folio/DESIGN.md).

The name: a folio is one sheet, and the page of a ledger.

[See it on whole pages](https://livery.openlinkos.com/pages/console?style=folio), in light and dark.

## Use it

```sh
npm install @openlinkos/livery @openlinkos/livery-style-folio
```

```tsx
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-folio/style.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-folio";

export function App() {
  return (
    <LiveryProvider style={style} mode="system">
      …
    </LiveryProvider>
  );
}
```

The fonts come from the package and no style is added while the page runs, so `style-src 'self'` and `font-src 'self'` are enough for a content security policy.

## What a project has to do

<!-- generated: asks folio -->

1. **Put its own accent there.** Blue is the accent of the style. `DESIGN.md` says under “Brand” which tokens go together and within which limits.
2. **Put its pages in an `AppShell`.** Without it, a page is a card in the middle of the window, which is right for signing in.
3. **Give a page about one object a path.** `PageHeader` then has the larger title. A list has none.
4. **Put a list directly on the page, not in a `Card` and not in a `Section`, when it is what the page is for.** Then it goes to the edges of the sheet and ends with it.
5. **Keep descriptions of pages to a few words.** They stand beside the title.
6. **Name what is wrong with a status.** `StatusBadge` colours the word only for `warning` and `danger`.
7. **Give `navigate` to `LiveryProvider`, and show the next page in it by setting state in React.** Then pages follow each other with movement. Everything else moves without it.
8. **Leave the font files whole when a content security policy says `font-src 'self'`.** A bundler turns small files into `data:` addresses, which the policy refuses. With Vite, `build.assetsInlineLimit: 0` keeps them.

<!-- /generated -->

## Licences

The style is under the MIT licence. The fonts are Geist and Geist Mono, under the SIL Open Font License 1.1, the icons are from Lucide, under the ISC and the MIT licence. [THIRD-PARTY.md](https://github.com/openlinkos/livery/blob/main/styles/folio/THIRD-PARTY.md) has the texts, and is in the package.
