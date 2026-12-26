# The style package

A style is a complete design system. It decides how everything looks, and nothing about what things are or do. A person or an agent writes one from this page, [the token roles](tokens.md) and the section "For styles" on the page of each component, without reading the code of a component.

## Files

The folder of an official style is `styles/<name>`.

<!-- generated: style-files -->

| File | What it is |
| --- | --- |
| `package.json` | The package, with the exports below. |
| `README.md` | What it is for and how to install it. |
| `DESIGN.md` | The decisions, under the headings below. |
| `THIRD-PARTY.md` | Where fonts and icons come from, and their licences. |
| `manifest.json` | What a program needs to know and cannot read from CSS. |
| `tokens/<name>.resolver.json` | The sets of tokens, and the modifiers mode and density. |
| `css/style.css` | The entry. It imports the layers, the tokens and the rules. |
| `src/index.ts` | Exports `style` for `LiveryProvider`. |
| `test/conformance.browser.test.tsx` | Runs the conformance suite on the style. |

| Export | What it is |
| --- | --- |
| `.` | `style`, for `LiveryProvider`. |
| `./style.css` | The style sheet. |
| `./manifest.json` | The built manifest, with the values of the tokens. |
| `./package.json` | The package itself. |

<!-- /generated -->

`css/components/<component>.css` is there for each component that needs more than its tokens and its families give it. Most do. Font files are in `fonts/`, as `woff2`, under a licence that allows it.

`stylePackageProblems(folder)` from `@openlinkos/livery-conformance/style-package` says what is missing or wrong. The tests of this repository run it on every folder in `styles`.

## Tokens

[DTCG 2025.10](https://www.designtokens.org/tr/2025.10/) JSON: `base` has every role for light and comfortable, `dark` what differs in dark, `compact` what differs when compact. Only the roles that follow the density may be in `compact`. The build is one command:

```sh
livery-tokens tokens/<name>.resolver.json --layer livery.style --out dist/tokens.css --manifest manifest.json
```

It writes `dist/tokens.css`, and `dist/manifest.json` with the values added.

## CSS

The entry imports, in this order, and does nothing else:

```css
@import "@openlinkos/livery/layers.css";
@import "../dist/tokens.css";
@import "./fonts.css";
@import "./families.css";
@import "./components/button.css";
```

Every rule is in the layer `livery.style`:

```css
@layer livery.style {
  [data-livery="button"][data-emphasis="quiet"]:hover {
    background: var(--lv-color-hover);
  }
}
```

- **Select on parts, choices, states and families only.** No classes, no elements, no `aria-*`. The section "For styles" of a component lists all there is, and an icon anywhere is `[data-livery="icon"]`. If something cannot be reached, a part is missing. What [the style added itself](#arranging-the-parts-of-a-component) it reaches by its own name.
- **No stripes by number.** A long table draws only the rows in view, so the number of a row changes while one scrolls. `[data-even]` stays.
- **Ask far around only with a property.** `:has()` on a page, a section or a table, with something below it in the selector, makes the browser look at the whole page again for every row that is scrolled into view. So does `+` or `~` before something without a name. [Speed](performance.md#what-a-style-may-do) shows what to write instead.
- **The base is under every style.** It makes components work and gives them a plain look. A rule of a style wins over it whatever its selector. Undo what does not fit, and leave the rest.
- **Repeat the states of what you change.** A rule of a style without a state also wins over the rules of the base with one. After `background` on the track of a `Switch`, one that is on looks like one that is off, until the style says it for `[data-checked]` too. The suite finds a state that is lost; the section “For styles” lists them all.
- **Do not undo behaviour.** `display`, `position`, `overflow`, `z-index` and `pointer-events` of the base are there because something depends on them. Where a look needs another arrangement, change them and let the suite decide.
- **Show every choice and every state.** A person has to see the difference between any two words of a choice, and see each state. Where the interface lets two look alike, "For styles" says so. [How much](conventions.md#states) a state needs, too: what is chosen and where one is need a contrast of 3:1 to how it is otherwise, not only another tint.
- **Hide no part.** What is there has something to say: the words of a status, why an answer was refused. Without room, move it.
- **Nothing smaller than 11 pixels,** whatever the size comes from.
- **Think of forced colours.** Some people read all pages in a few colours of their own, as in the contrast themes of Windows. The browser then takes grounds, shadows and the colours of text and lines away. What only a ground told is gone. The base says it with a shape or a colour of the system in `@media (forced-colors: active)`. A style that draws a state in its own way does the same.
- **Think of the other direction.** Logical sides turn around by themselves, `translateX` does not. Give it a second rule with `:dir(rtl)`.
- **Colours come from tokens,** also when they are mixed: `color-mix(in oklab, var(--lv-…) 20%, transparent)` and `oklch(from var(--lv-…) l c h / 0.1)` follow light and dark. Only in forced colours are there others: those of the system, such as `Highlight`.
- **On another ground, set the tokens again.** The parts in an option or a head have colours of their own, and the ring of the focus has one. Where a style makes such a part dark on a light page, naming each of them is long and forgets some. Set the tokens for the part instead, and everything in it follows:

  ```css
  [data-livery="table.header"] {
    --lv-color-text-default: var(--lv-color-text-inverse);
    --lv-color-text-muted: var(--lv-color-text-inverse);
    --lv-color-focus: var(--lv-color-text-inverse);
    background: var(--lv-color-surface-inverse);
  }
  ```

- **Let a component look at its own room.** `@container` can ask for any width. `@media` asks for the window, and there only at the breakpoints.
- **Style a family first,** then what is particular to a component.
- **Movement is written like every other look.** The implementation marks what comes, goes, moves, changes and is pressed, on every part, and gives the distances, the turn and the place of the pointer. [Movement](motion.md) has the list and a recipe for each moment. Move `opacity`, `translate`, `scale` and what is only painted, never a width or a distance between things. A style needs no rule for people who want less movement: the base holds it back.
- **Pictures** are files in the package. No text stands on a picture: its contrast cannot be computed.

## Manifest

What a program needs to know and cannot read from CSS. A person writes everything but `values`. The schema is `@openlinkos/livery-spec/manifest.schema.json`; editors use it when it is named in `$schema`.

| Field | What it is |
| --- | --- |
| `name` | The end of the package's name. Small letters, digits, hyphens. |
| `title`, `description` | For choosing among styles. The description says what the style is for. |
| `spec` | The major version of the specification: `1`. |
| `fonts.sans`, `fonts.mono` | `family` as in the token, `files` in the package, `licence`, and `cjk`: the families for Chinese, Japanese and Korean, which the token has as well. |
| `fonts.terminal` | The same for `legible` and `narrow`, which [a person can choose for terminals](#what-a-person-chooses-for-terminals). |
| `icons` | `source`, `licence`, `grid` (the size of the drawing, such as 24), `draw` (`stroke` or `fill`), and `glyphs`: for each name of [the list](conventions.md#icons) one or more shapes as path data. A shape can be `{ "d": …, "draw": …, "opacity": … }`. |
| `brand` | For a project's own accent: `roles`, the token roles that are changed together, and `limits`, what their values have to keep. Left out when a style has no place for one. `livery init --accent` writes these roles. |
| `asks` | What a project does so that the style looks as it was meant. Each has an `id`, `what` to do in one sentence, and `why`. Two styles that ask the same use the same `id`: `livery switch` lists what is new. An empty list says that loading the style is enough. |
| `values` | Added by the build: every custom property with its value, for light, dark and compact, and what differs in each palette and with each font for terminals. Chart colours and terminal colours are read here by programs that draw without CSS, such as a report generator. |

Icons are paths and not files, so that they need no request, take the colour of the text, and cannot bring anything but a drawing.

## What a person chooses for terminals

Some people work in terminals all day, and [each has them their own way](../components/terminal.md#props). A project offers the words, and a style says what they are. It has two more modifiers in its resolver document:

```json
{
  "palette": {
    "contexts": {
      "own": [],
      "dark": [{ "$ref": "terminal-dark.tokens.json" }],
      "light": [{ "$ref": "terminal-light.tokens.json" }],
      "soft-dark": [{ "$ref": "terminal-soft-dark.tokens.json" }],
      "soft-light": [{ "$ref": "terminal-soft-light.tokens.json" }],
      "contrast": [{ "$ref": "terminal-contrast.tokens.json" }]
    },
    "default": "own",
    "$extensions": { "com.github.openlinkos.livery": { "within": true } }
  }
}
```

- `own` is what the style has when nobody has chosen anything. The others stand on the terminal and not on the page, which is what `within` says. Each of them gives every colour of `color.terminal` a value.
- `font` is written in the same way, with `system`, `legible` and `narrow`, and changes `font.terminal`.
- `system` is `ui-monospace` and what follows it. For `legible` and `narrow` the package brings the files. A browser fetches them when somebody has chosen them, so they cost nobody else anything.
- `legible` has a zero that is no O, and an l that is no 1. `narrow` has at least a tenth more letters in a line.
- The palettes belong to the style: a dark one of a warm style is warm. `contrast` is there for people who cannot read the others, and is not the place for a character.

## The entry for programs

`src/index.ts` exports one thing, `style`:

```ts
import type { LiveryStyle } from "@openlinkos/livery";
import manifest from "../manifest.json" with { type: "json" };

export const style = { name: manifest.name, icons: manifest.icons } as LiveryStyle;
```

## Arranging the parts of a component

CSS can place parts in any order. When that is not enough, a style arranges the parts anew. It gets them finished, by their names, and returns where they stand:

```tsx
import type { Structure } from "@openlinkos/livery";

export const structure: Structure = {
  Button: {
    root: ({ icon, indicator, label }) => (
      <>
        <span data-paper="mark">
          {icon}
          {indicator}
        </span>
        {label}
      </>
    ),
  },
};
```

- `structure` is a field of `style`. The first key is the component, the second the part whose content is arranged.
- Use every part, once. One that is not there is `undefined` or `false`, and can be placed all the same.
- Add plain `span` and `div` elements only, marked with `data-<name of the style>`. That is also how the style's CSS finds them.
- No hooks, no handlers, no attributes for assistive technology. What a part does is in the part.
- The conformance suite has to pass, given the style in the wrapper. The check `parts` sees that every part is where the interface says it is.

So a style does not replace a component. If it did, it would own its behaviour, and every later correction would pass it by. A component whose behaviour has to differ is another component.

## Design decisions

`DESIGN.md` is written for the agent that has to decide something the style does not cover: a new component, a page of a new kind, a customer's wish. Each decision has its reason, so that the agent can tell when it does not apply. These are the headings, in this order:

<!-- generated: design-headings -->

| Heading | What it answers |
| --- | --- |
| What it is for | Which products and which people, and which not. What it should feel like. |
| Principles | Three to five sentences that decide a case nobody thought of. |
| Colour | Grounds, ink, the accent, and what colour is never used for. How dark relates to light. |
| Type | The families and why, the steps, figures, Chinese. |
| Space and density | The steps, and what changes when compact. |
| Shape and depth | Corners, lines, shadows: what separates things. |
| Movement | What moves, how long, and what never does. |
| Icons | The set, how it is drawn, and which names it draws in its own way. |
| Charts and status | The order of the series, and how a condition looks beside them. |
| Components | For each component that departs from the plain reading of the tokens: what and why. |
| Never | What a person may be tempted to do and that breaks the style. |
| Brand | Which tokens a project may change, and within which limits. |

<!-- /generated -->

## Conformance

```tsx template
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-<name>/style.css";
import { functions, implementation, LiveryProvider } from "@openlinkos/livery";
import { runConformance } from "@openlinkos/livery-conformance";
import { style } from "@openlinkos/livery-style-<name>";
import manifest from "@openlinkos/livery-style-<name>/manifest.json";

runConformance({
  name: "<name>",
  components: implementation,
  functions,
  wrapper: ({ children, terminal }) => (
    <LiveryProvider style={style} terminal={terminal}>
      {children}
    </LiveryProvider>
  ),
  manifest,
});
```

A second file shows the style on whole pages, once for each view:

```tsx template
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-<name>/style.css";
import { pageSets } from "@openlinkos/livery-pages";
import { checkScreens } from "@openlinkos/livery-pages/checks";

for (const set of pageSets) {
  checkScreens(set, "layout", { width: 1440 });
  checkScreens(set, "layout", { width: 390, locale: "zh-CN", mode: "dark" });
  checkScreens(set, "accessibility", { mode: "dark" });
}
```

[Conformance](conformance.md) lists what is checked. Neither can see whether a style is good. Before a release, look at the page set in light, dark, comfortable and compact, and at 390 pixels. The site shows every screen, with switches for these.

## How a project uses a style

One file of the project knows which style it wears. Nothing else imports from a style package.

```tsx template
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-<name>/style.css";
import "./brand.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-<name>";

export function Appearance({ children }) {
  return <LiveryProvider style={style} mode="system">{children}</LiveryProvider>;
}
```

- To change the style, change the name in this file and in `package.json`.
- `brand.css` is the project's own, in the layer `livery.brand`. It gives other values to the token roles that the style's `DESIGN.md` names under "Brand", for light and for dark, and contains no rules for components. `livery-tokens --layer livery.brand` writes it from tokens. The pairs that have to keep a contrast are still checked if the project runs the suite with its brand loaded.
