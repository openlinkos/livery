# @openlinkos/livery-tokens-build

Turns design tokens in the W3C community group's format, [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/), into CSS custom properties.

It is part of [Livery](https://livery.openlinkos.com). Every style is built with it, and a project uses it to put its own accent over a style.

```sh
npm install --save-dev @openlinkos/livery-tokens-build
```

Here a project has a colour of its own for the ring of the focus, one for light and one for dark. `brand.resolver.json`:

```json
{
  "version": "2025.10",
  "sets": {
    "brand": {
      "sources": [
        { "color": { "$type": "color", "focus": { "$value": { "colorSpace": "oklch", "components": [0.53, 0.17, 300] } } } }
      ]
    }
  },
  "modifiers": {
    "mode": {
      "default": "light",
      "contexts": {
        "light": [],
        "dark": [
          { "color": { "$type": "color", "focus": { "$value": { "colorSpace": "oklch", "components": [0.72, 0.13, 300] } } } }
        ]
      }
    }
  },
  "resolutionOrder": [{ "$ref": "#/sets/brand" }, { "$ref": "#/modifiers/mode" }]
}
```

```sh
npx livery-tokens brand.resolver.json --layer livery.brand --out src/brand.css
```

`src/brand.css` then sets `--lv-color-focus`, and wins over the style. `DESIGN.md` in the package of a style says under "Brand" which tokens go together.

## What it reads

The input is a [resolver document](https://www.designtokens.org/tr/2025.10/resolver/): sets of tokens, and modifiers such as `mode` and `density` that change some of them.

## What it writes

- `color.on-primary` becomes `--lv-color-on-primary`. `$root` is left out of the name.
- A reference stays a reference: `{color.text}` becomes `var(--lv-color-text)`, so that a project can change one token and have the others follow.
- The defaults go on `:root`, every context on `[data-<modifier>="<context>"]` with only what differs.
- A modifier with `"$extensions": { "com.github.openlinkos.livery": { "within": true } }` stands on an element in the page and never on the document, as the colours of one terminal do. What it says wins there over the mode, so each of its contexts gives a value to everything that one of them changes. Its default is what the page has.
- A modifier named `mode`, with `light` and `dark`, also sets `color-scheme`, and follows the system while the root has no `data-mode`.
- A typography token becomes five properties: `-font-family`, `-font-size`, `-font-weight`, `-letter-spacing` and `-line-height`.
- Tracking is set to nothing for text in Chinese, Japanese and Korean (`:lang(zh)` and so on).
- A gradient becomes its list of stops, for use inside `linear-gradient()` and the others.

With `--manifest manifest.json` it also writes a copy of that manifest beside the CSS file, with the value of every property added, references followed. Programs that draw without CSS read them there.

## What it refuses

It stops with the token's name and the reason, and writes nothing, when a document is wrong, and also for these parts of the format, which it does not support:

- `$extends`, and `$ref` inside a token
- in a resolver document: remote references, references into a file, inline items in `resolutionOrder`, a modifier without a default
- a stroke style given as a dash array, which CSS cannot express
- two modifiers of the whole page that change the same token

It needs Node 24 or later.

## Licence

MIT
