# Working in this repository

For people and for agents. [README.md](README.md) says what Livery is. [The specification](docs/spec/README.md) says how it is made. To write a component, start with [the checklist](docs/contributing/component-checklist.md).

## Commands

Run them from the root.

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs. Then, once: `pnpm exec playwright install chromium` |
| `pnpm generate` | Writes the indexes, and the tables in the documents, from the specification |
| `pnpm build` | Writes the indexes, then builds every package and the site, in the order they depend on each other. `pnpm build:packages` leaves the site out |
| `pnpm typecheck` | Type checks everything, tests and configuration included |
| `pnpm lint` | Checks lint rules and formatting with Biome, and that the tables in the documents are current. `pnpm format` and `pnpm generate` fix them |
| `pnpm test` | Builds, then runs all tests. Tests run against `dist`, which is what ships |
| `pnpm test:styles` | Builds, then runs the conformance suite on the styles in `styles`. They are candidates and may fail, so it is not part of `pnpm test` |
| `pnpm exec vitest run text-input` | Runs the test files with this in their path, without building |
| `pnpm exec vitest run pages` | Runs the checks of whole pages, without building |
| `pnpm changeset` | Asks what changed for the users of a package, and writes it down |
| `node scripts/pack.ts --out <folder>` | Packs every package as it is published, after a build, checks what is in it and prints the sizes |
| `node scripts/registry.ts <folder>` | Serves what was packed as a registry on this machine, to try it in another project |
| `node packages/cli/bin/livery.js check <file or folder>` | Finds code that ties a page to one style, after a build |
| `pnpm dev` | Runs the site and rebuilds the packages as you type |

Before you call a change done, `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.

## Layout

| Folder | Package | Depends on |
| --- | --- | --- |
| `packages/spec` | `@openlinkos/livery-spec` | nothing here |
| `packages/conformance` | `@openlinkos/livery-conformance`, for tests | the spec |
| `packages/livery` | `@openlinkos/livery` | the spec |
| `packages/tokens-build` | `@openlinkos/livery-tokens-build` | nothing here |
| `packages/cli` | `@openlinkos/livery-cli` | the spec |
| `styles/<name>` | `@openlinkos/livery-style-<name>` | the spec, livery |
| `pages` | `@openlinkos/livery-pages` | the spec, livery |
| `site` | `@openlinkos/livery-site`, never published | everything |

[What is in each package](docs/contributing/packages.md) says which file decides what.

**Generated files are not committed.** Their names contain `.generated`. `scripts/generate.ts` writes them from the folders in `packages/spec/src/components`, so a component registers by having its files in place.

`tsc -b` is the build tool of every library. CSS ships as it is written, except what is generated from tokens. A file named `*.browser.test.ts(x)` runs in Chromium, any other `*.test.ts(x)` in Node.

## Rules

**The interface**

- A prop says what is meant, never how it looks. Choices are closed lists of words. There is no `className`, no `style`, no size, no colour. [The conventions](docs/spec/conventions.md) have the names, the shared words and the states.
- Prefer fewer concepts. Before you add a word, a prop, a part or a role, look for the one that already says it.
- The definition in `packages/spec` comes first. Types, tests and the site are derived from it. An implementation does not add a prop, a part or a state that the definition does not have.
- Parts, choices and states show in the DOM as `data-livery` and `data-*` attributes. [`packages/spec/src/dom.ts`](packages/spec/src/dom.ts) decides how. Styles select on nothing else.
- Every requirement a machine can check is a check in the conformance suite. A new check comes with a broken example that it has to refuse. [Conformance](docs/spec/conformance.md) says where.

**Behaviour**

- Behaviour and accessibility have one implementation, in `packages/livery`. It uses Base UI where Base UI has the component, React Aria for dates, TanStack Table and Virtual for tables, and otherwise the best library for that one purpose.
- React 19 only. TypeScript is strict: no `any`, no non-null assertion to silence the checker.

**Pages**

- [The readme of `pages`](pages/README.md) says how a page is written. It uses components and nothing else: no `className`, no `style`, no element for which there is a component.
- What cannot be written like that is a gap in the specification. Close it there, with a line in [the decisions](docs/spec/decisions.md). Do not work around it in the page.
- A question that several components answer together has its answer in [the patterns](docs/spec/patterns.md).
- A change to a component or to the base can break a page. Run the checks of the pages, and look at the screens that have the component.

**CSS**

- Plain CSS. No Tailwind, no CSS-in-JS, no `<style>` element or style sheet added at run time.
- Every rule is in one of the layers in [`packages/livery/css/layers.css`](packages/livery/css/layers.css). [The readme](packages/livery/README.md#cascade-layers) says which.
- Colours, sizes, fonts and shadows come from [token roles](docs/spec/tokens.md). Tokens are DTCG 2025.10 JSON. Generated CSS is not committed.

**The site**

- [`site`](site) is the site of the design system: what Livery is, its documentation, its styles. [Its design decisions](site/DESIGN.md) say what it looks like, how it is written and why, and [its README](site/README.md) how a page gets to a device and what a page has to do for that. Read both before you add a page or an import to one.
- The site wears the chosen style on every page, on the whole document. Its own rules stand in `livery.project`, use the token roles only and never name a style. See `site/DESIGN.md`.
- When you change a document in `docs/components` or `docs/spec`, its Chinese has to follow, or a test of the site fails and names the sentence. [The readme of the site](site/README.md#translations) says how.
- The pictures of the screens are taken by `site/scripts/shots.ts` before the site is built. It needs Chromium and a font with Chinese characters, takes them again only when something that they show has changed, and leaves them in `site/public/assets/shots`, which is not in Git.
- `site/server/nginx.conf` is how the site is served. Its Content-Security-Policy is the proof that Livery works under `style-src 'self'`; `vite preview` and the tests use the same one. The tests in `site/test` run against another address with `LIVERY_SITE=http://…`.
- [`site.yml`](.github/workflows/site.yml) builds the site once, tests the image `ghcr.io/openlinkos/livery-site` with it, and publishes that for every push to `main`. Its tags begin with the time, and the cluster takes the newest.
- Search engines may read the site. The one switch that asks them to stay away is `$hidden` at the top of `nginx.conf`.
- A script, a font or a picture never comes from somewhere else.

**Work of others**

- Look at other products to learn what they cover. Do not copy their code, their assets or their exact set of values.

**Documents**

- What a table repeats from the data stands between `<!-- generated: … -->` and `<!-- /generated -->`. Change the data and run `pnpm generate`.
- A line that begins with `Screens:` names screens of the page set by their ids. A test looks for them in the manifest.
- Every `tsx` block in `docs/components` and `docs/spec` is type checked. Mark one that shows a mistake `tsx wrong`.

**Text**

- English, plain and direct. Say what is there. If something is missing or not implemented, say that, in the documentation and in the program.
- No absolute paths from your machine, no user names, no e-mail addresses, no secrets, no names of other projects that are not public. Check pictures as well, and commit messages.
- npm shows the readme of a package to people who do not have this repository. It is written for them, and every link in it is a whole address.

**Dependencies**

- Versions are exact and live in `pnpm-workspace.yaml`. Look up the current one, do not guess it.
- A new version of what a published package depends on needs a changeset. CI does not notice that by itself.

## Commits

One purpose each. The subject is `type(scope): what changed`, in English, for example `feat(spec): add the Select interface`. Types: `feat`, `fix`, `docs`, `test`, `build`, `ci`, `chore`. Scopes: `spec`, `conformance`, `livery`, `tokens`, `cli`, `pages`, `site`, `styles`, or none. No trailers such as `Co-authored-by`.

## Versions

All packages have one version and are released together, so a project never has to find out which fit.

A change that a user of a package can notice needs a changeset: run `pnpm changeset`, name the package, and say what changed and what the user has to do. It becomes a line in the changelog of that package. CI fails when a package was changed and there is none. A change that nobody can notice gets an empty one: `pnpm changeset --empty`.

What has another name or is gone stands in the changeset as data too, so that `livery upgrade` can change the code of a project: [how to write it](docs/contributing/releasing.md#what-has-another-name).

| | From 1.0 on | Before, while it is 0.x |
| --- | --- | --- |
| A project's code or a style has to change: a prop, a value, a part, a state or a token role was removed or renamed, a token role was added, or a conformance check became stricter | major | minor. `major` would publish 1.0 |
| Something was added | minor | minor |
| Something was corrected | patch | patch |

## Releases

A release is a tag. `.github/workflows/release.yml` packs, tests and publishes, after a maintainer has approved it. [Releasing](docs/contributing/releasing.md) has the steps.

- Never publish from your own machine, and never push a tag without the maintainer's word.
- A version that is published stays as it is. A mistake is corrected with the next one.
