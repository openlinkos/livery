# Livery

Livery, by OpenLinkOS, is UI infrastructure for products that are built with coding agents.

A livery is the look a product wears. Project code says what a thing is, never what it looks like:

```tsx
<Button intent="danger">Delete</Button>
```

How a dangerous action looks is decided in one place, by the style the project has installed. The interface has no place for a colour or a size, so an agent that uses it has nothing to drift with. A project changes to another style, or to a newer version of its own, without rewriting its screens.

## Three layers

1. **The specification.** Written rules, machine-readable component interfaces, and a conformance test suite. "Conforms" means that the suite passes.
2. **Official styles.** Each one is a complete design system: tokens, component styles, charts, terminal colours, icons and fonts.
3. **A market**, later, where others apply to add conforming work of their own.

| Who owns | What |
| --- | --- |
| The official implementation | Behaviour and accessibility. There is one. |
| The official implementation, by default | Structure. A style may replace a component's structure if it passes the same tests. |
| The style | Appearance: variables, rules for each component, a manifest. |

It is for React 19. Styles are plain CSS in cascade layers, with custom properties generated from [DTCG](https://www.designtokens.org/tr/2025.10/) tokens. Nothing is injected at run time, so it works under `style-src 'self'`.

## Use it

The packages are not on npm yet. When they are:

```sh
npx @openlinkos/livery-cli init
```

It puts Livery and a style into a project with React and Vite. By hand, it is `npm install @openlinkos/livery @openlinkos/livery-style-folio` and the file in the readme.

[The readme of `@openlinkos/livery`](packages/livery/README.md) has the smallest page. [livery.openlinkos.com](https://livery.openlinkos.com) shows [every component](https://livery.openlinkos.com/components), [the screens of a console](https://livery.openlinkos.com/pages/console) in every style, and [how an agent begins](https://livery.openlinkos.com/agents).

## Status

Before version 1.0 of the packages an interface may change with a minor version. The changelog of each package says what a project has to do.

What is here:

- Version 1 of the specification, with [its documents](docs/spec) and the conformance suite.
- Every component of [the catalogue](docs/spec/catalogue.md), each with its checks and [its page](docs/components).
- Two official styles: [Folio](styles/folio) and [Nacre](styles/nacre). [How they stand](styles).
- [The pages of a console](pages) with their empty, loading and failed states, in English and Chinese.
- [The site](site), which is written with Livery and wears its styles. Every push to `main` is deployed.
- [The `livery` command](packages/cli), which puts Livery into a project, answers which component is for something, checks code, takes pictures, changes the style, and follows new versions.

Without a style, everything has the look of a neutral base, which is not a style. There is no market yet. `livery upgrade` has only met releases that were made up for its tests, because there is no second release yet.

## What is where

| Folder | What it holds |
| --- | --- |
| [`packages/spec`](packages/spec) | Component interfaces, vocabularies, token roles |
| [`packages/conformance`](packages/conformance) | The conformance suite |
| [`packages/livery`](packages/livery) | The official React implementation, the cascade layers, the neutral base |
| [`packages/tokens-build`](packages/tokens-build) | DTCG tokens to CSS custom properties |
| [`packages/cli`](packages/cli) | The `livery` command |
| [`styles`](styles) | Style packages. Its readme describes what one contains |
| [`pages`](pages) | Complete page sets, for agents to start from and for styles to be judged on. There is one, a console |
| [`site`](site) | The site: a gallery of the styles and of every screen in each of them, and the documentation of the components, of everything that moves and of the specification |
| [`docs/spec`](docs/spec) | The specification in words: conventions, token roles, styles, layout, patterns |
| [`docs/components`](docs/components) | How to use each component |
| [`docs/contributing`](docs/contributing) | How to write a component, what is in the packages, how a release is made |
| [`docs/inventory`](docs/inventory) | What a console needs, counted before the specification was written |

## Working on it

Node 26 and pnpm 12.

```sh
pnpm install
pnpm exec playwright install chromium
pnpm test
pnpm dev
```

[CONTRIBUTING.md](CONTRIBUTING.md) says how to take part. [AGENTS.md](AGENTS.md) has the rules, for people and for agents. Report a vulnerability as [SECURITY.md](SECURITY.md) says, and not in public.

## Licence

The code is under the [MIT licence](LICENSE). The documentation in `docs` is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Fonts and icons of others have their own licences, which stand in the `THIRD-PARTY.md` of the package that has them.
