# Contributing

[README.md](README.md) says what Livery is, [the specification](docs/spec/README.md) how it is made. [AGENTS.md](AGENTS.md) has the rules for whoever changes something here, person or agent. This page is the short way in.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Issues

Report a mistake or say what is missing through the [issue forms](https://github.com/openlinkos/livery/issues/new/choose). Describe it with `example.com` names and made-up values, never with secrets or the data of a real product.

What a page cannot say with the components is the most useful report. Show the page: that a prop is missing is one answer, and often there is a better one.

## Set up

Node 26 and pnpm 12.

```sh
pnpm install
pnpm exec playwright install chromium
pnpm build
pnpm dev
```

Before you call a change done:

```sh
pnpm build && pnpm typecheck && pnpm lint && pnpm test
```

The tests are many and take a while. `pnpm exec vitest run <part of a path>` runs some of them, without building.

## What to change where

| You want to | Start here |
| --- | --- |
| correct how a component behaves | `packages/livery/src/components`, and a check in `packages/conformance` that would have found it |
| change what a component can say | [The conventions](docs/spec/conventions.md), then its definition in `packages/spec`. Open an issue first |
| add a component | [The checklist](docs/contributing/component-checklist.md). Open an issue first |
| correct how a style looks | [The styles](styles/README.md), and the `DESIGN.md` of that style |
| make a style | [The style package](docs/spec/style-package.md). It can be a package of your own, in a repository of your own |
| find your way in a package | [The packages from inside](docs/contributing/packages.md) |

Look at other products to learn what they cover. Do not copy their code, their assets or their exact set of values: such a change cannot be taken.

## Pull requests

- One purpose each. The subject of a commit is `type(scope): what changed`, in English. No sign-off is asked for, and no trailers such as `Co-authored-by`.
- A change that a user of a package can notice comes with a changeset: `pnpm changeset`.
- Pictures of what changed help, light and dark.
- Say what you have not checked.

By contributing you agree that your code is licensed under the [MIT licence](LICENSE) and your documentation in `docs` under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Security

Vulnerabilities go to security@linkos.io and not to the issues: see [SECURITY.md](SECURITY.md).
