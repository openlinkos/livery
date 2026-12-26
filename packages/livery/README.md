# @openlinkos/livery

The components of [Livery](https://livery.openlinkos.com) for React 19: behaviour, accessibility and structure, and the CSS that every style builds on.

Code that uses them says what a thing is and never what it looks like. There is no `className`, no `style`, no size and no colour. The style that a project installs decides the look, and can be exchanged without touching a page.

```sh
npm install @openlinkos/livery @openlinkos/livery-style-folio
```

In a project with Vite, `npx @openlinkos/livery-cli init` does this and what follows, and [tells coding agents](https://www.npmjs.com/package/@openlinkos/livery-cli) how pages are written.

```tsx
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-folio/style.css";
import { Button, LiveryProvider, Page, PageHeader } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-folio";

export function App() {
  return (
    <LiveryProvider style={style} mode="system">
      <Page>
        <PageHeader
          title="Machines"
          actions={
            <Button intent="primary" href="/machines/new">
              New machine
            </Button>
          }
        />
      </Page>
    </LiveryProvider>
  );
}
```

- [The components](https://livery.openlinkos.com/components), each with its page: when to use it, its props, examples.
- [Whole pages](https://livery.openlinkos.com/pages/console) of a console, to start from.
- The styles: [Folio](https://www.npmjs.com/package/@openlinkos/livery-style-folio) and [Nacre](https://www.npmjs.com/package/@openlinkos/livery-style-nacre).
- [Moving a product](https://livery.openlinkos.com/spec/moving-a-product) that has CSS of its own.
- For agents: the documents are in the project after the installation, in `@openlinkos/livery-spec/docs`. [How to begin](https://livery.openlinkos.com/agents).

Before version 1.0 an interface may change with a minor version. The changelog says what a project has to do.

## The provider

`base.css` alone gives a neutral, usable page. It is not a style.

`LiveryProvider` stands once, around the product. Components work without it, with the neutral icons, in the language of the document.

| Prop | What it gives | Left out |
| --- | --- | --- |
| `style` | The icons and the structure of a style, whose sheet is loaded. To change it while the page is open, exchange the sheet at the same time | The neutral icons |
| `mode` | `light`, `dark`, or `system` to follow the operating system | What `data-mode` on the document says |
| `density` | `comfortable` or `compact` | What `data-density` on the document says |
| `terminal` | How this person wants [terminals](https://livery.openlinkos.com/components/terminal): `textSize`, `font`, `palette`, `copyOnSelect` | What the style has |
| `locale` | The language of the interface, and the way numbers and dates are written | The `lang` of the document |
| `messages` | Words of components in other languages than English and Chinese, or other words | The words of the specification |
| `timeZone` | The zone in which moments are written and days begin | That of the browser |
| `navigate` | The project's router, for links within the product. One page then turns into the next | The browser follows the link |
| `now` | A moment that counts as now and stands still, for pictures, tests and examples | The clock of the computer |
| `motion` | How much moves: `full`, `reduced` or `none`. See [movement](https://livery.openlinkos.com/spec/motion#how-much-may-move) | `full`, and `reduced` for whoever has asked the system for it |
| `direction` | `ltr` or `rtl`, to try the pages in the other direction without a translation | That of the language |

`settle()` brings everything that moves to its end at once, for a picture or a test. Where nothing about movement is tested, `motion="none"` is simpler.

## On a server

The page can be rendered on a server and taken over in the browser, also under `style-src 'self'`.

- Give `LiveryProvider` a `locale` and a `timeZone`. A server knows neither the language nor the clock of the reader, and React reports what differs.
- Write `lang`, `dir`, `data-mode` and `data-density` on `<html>` on the server. The provider sets them only in the browser, so without them the page changes its look once.
- A policy without `'unsafe-inline'` refuses the `style` attributes in the HTML, and the browser reports each of them. `LiveryProvider` writes them again from the script. Until then a chart is empty and a `Meter` has no bar. What React takes over later, inside a `Suspense`, is not written again.
- A server and a browser do not always know the same words for a moment: `Dec 25, 2026, 5:48 AM` in one is `Dec 25, 2026 at 5:48 AM` in another. Livery keeps those of the server until they change.
- Components are marked `"use client"`, so a server component can render them. Functions do not pass from a server component to one in the browser. A `Table` with `cell`, a `Form` with `onSubmit` and the `navigate` of the provider therefore belong into a file with `"use client"` of its own. `resolveTimeRange` can be called on a server.

## Cascade layers

`css/layers.css` declares the order, weakest first. A rule in a later layer wins over any rule in an earlier one, whatever their selectors.

| Layer | Written by | Holds |
| --- | --- | --- |
| `livery.reset` | this package | What browsers disagree on, and the page's own ground and text |
| `livery.legacy` | a project, while it changes over | The CSS that it had before. [Moving a product](https://livery.openlinkos.com/spec/moving-a-product) |
| `livery.own` | this package | What a component draws begins anew, with nothing from the layers before |
| `livery.tokens` | this package | A neutral value for every token role |
| `livery.components` | this package | What a component needs to work, and just enough look to use it without a style |
| `livery.style` | a style package | Its tokens and its rules for each component |
| `livery.brand` | a project | The project's own values for some tokens, such as the accent. No rules for components |
| `livery.project` | a project | The project's own components, written with the same tokens |

- All of them are inside one layer, `livery`, so that a project's own layer names stay free, and it can place other libraries' CSS before or after Livery as a whole.
- CSS outside any layer wins over all of them. That is how the cascade works, and it is why a project should not write any. [Moving a product](https://livery.openlinkos.com/spec/moving-a-product) says where the CSS that it already has goes.
- A style wins over a component's own rule even with a weaker selector. It never needs `!important`.
- `livery.brand` wins over the style in every mode, so a brand has to give a value for light and for dark. `livery-tokens --layer livery.brand` writes both.

## How a style plugs in

A project loads the base and one style:

```ts
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-<name>/style.css";
```

The order of the two lines does not matter, because the style's sheet starts by importing `layers.css`. Changing the style is changing the second line. [The style package](https://livery.openlinkos.com/spec/style-package) says what is in one, and how a project names it in one file.

## Mode and density

`data-mode="light"` or `"dark"`, and `data-density="comfortable"` or `"compact"`, on the root element. `LiveryProvider` sets them. Without `data-mode` the page follows the system. `data-density` also works on any element, for what is in it.

## Licence

MIT. The neutral icons come from Lucide, and `THIRD-PARTY.md` in the package has their licence and a list of the libraries that are installed with it. A product that puts them into its own bundle has to pass their notices on.
