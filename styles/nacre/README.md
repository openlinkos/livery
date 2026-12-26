# @openlinkos/livery-style-nacre

Nacre is a style of [Livery](https://livery.openlinkos.com) for consoles that are open all day. Thin planes with exact edges under one light, set close, and the light falls only on what somebody has to see.

It has a light and a dark mode that were each drawn by hand, a comfortable and a compact density, fonts for Latin text and code with system fonts for Chinese, and one set of icons. The reasons are in [DESIGN.md](https://github.com/openlinkos/livery/blob/main/styles/nacre/DESIGN.md).

[See it on whole pages](https://livery.openlinkos.com/pages/console?style=nacre), in light and dark.

## Use it

```sh
npm install @openlinkos/livery @openlinkos/livery-style-nacre
```

```tsx
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-nacre/style.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-nacre";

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

<!-- generated: asks nacre -->

1. **Put its own accent there.** The colour of the light is the accent of the style. `DESIGN.md` says under “Brand” which tokens go together and within which limits.
2. **Give `navigate` to `LiveryProvider`, and show the next page in it by setting state in React.** Then pages follow each other with movement. Everything else moves without it.
3. **Leave the font files whole when a content security policy says `font-src 'self'`.** A bundler turns small files into `data:` addresses, which the policy refuses. With Vite, `build.assetsInlineLimit: 0` keeps them.

<!-- /generated -->

## Licences

The style is under the MIT licence. The fonts are Hanken Grotesk and Red Hat Mono, under the SIL Open Font License 1.1, the icons are from Phosphor, under the MIT licence. [THIRD-PARTY.md](https://github.com/openlinkos/livery/blob/main/styles/nacre/THIRD-PARTY.md) has the texts, and is in the package.
