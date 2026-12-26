# For agents

**The packages are not published yet.** `npm install @openlinkos/livery` finds nothing. Until the first release, Livery can only be used inside [its repository](https://github.com/openlinkos/livery). What follows is how it works there, and how it will work in a project once the packages are out.

## Read this first

A page says what each thing is. It never says what anything looks like. If you are about to write a colour, a size, a distance or a class name in a page, stop: there is a word for what you mean, or a component is missing.

```tsx
<Button intent="danger">Delete machine</Button>
```

```tsx wrong
<button className="bg-red-600 rounded-md h-9 px-4">Delete machine</button>
```

Every page of this site can be read as text, without a browser. Add `.md` to its address, and `?language=zh-CN` for Chinese:

| You want to | Read |
| --- | --- |
| Know the shared words, the names and the icons | [`/spec/conventions.md`](../../../docs/spec/conventions.md) |
| Arrange a page | [`/spec/layout.md`](../../../docs/spec/layout.md) |
| Know which component answers which question | [`/spec/patterns.md`](../../../docs/spec/patterns.md) |
| Start from a page that is finished | `/pages/console/<screen>.md`, such as `/pages/console/machines.md`: its whole code. All of them: [`/pages/console.md`](../../../pages/README.md) |
| Use one component | `/components/<name>.md`, such as [`/components/button.md`](../../../docs/components/button.md) |
| Move a product that has its own CSS | [`/spec/moving-a-product.md`](../../../docs/spec/moving-a-product.md) |
| Write a style | [`/spec/style-package.md`](../../../docs/spec/style-package.md) |

The same documents are in the package `@openlinkos/livery-spec`, under `docs/`, at the version that the project has installed. Read those, not the ones on this site, once you work in a project.

## Install, when the packages are out

None of these packages is on npm yet. The command will be:

```sh
npx @openlinkos/livery-cli init --style <name>
```

It knows projects with React 19 and Vite. It installs the packages, writes the file below and puts it around the product, moves the CSS that is there into a layer of its own, and writes the rules for pages into `AGENTS.md`. `--dry-run` lists every change and makes none. In any other project, do it by hand:

```sh
npm install @openlinkos/livery @openlinkos/livery-style-<name>
npm install --save-dev @openlinkos/livery-cli
```

One file of the project names the style. Nothing else imports from a style package.

```tsx template
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-<name>/style.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-<name>";

export function Appearance({ children }) {
  return <LiveryProvider style={style} mode="system">{children}</LiveryProvider>;
}
```

To change the style, run `npx livery switch <name>`. It changes the name in this file and in `package.json`, and no page.

## Write a page

1. Start from a page that is like it. [The console](../../../pages/README.md) has whole pages with their empty, loading and failed states. With `.md` after its address, a screen is its code.
2. Ask which component is for something before you write it. The answer has the props, an example and what not to do, in about a fifth of the tokens that the component's page has.
3. Use components only: no `className`, no `style`, no `<div>` for distance. `Page`, `Section`, `Stack`, `Inline`, `Grid` and `Split` arrange things.
4. Show every state: nothing there yet, nothing found, loading, failed, out of date.
5. Run the check on the folder with the pages. It finds what ties a page to one style, and exits with 1 when there is something.
6. Take pictures of the pages. The command says where a text is cut off or things lie on top of each other.

In a project, when the packages are on npm:

```sh
npx livery find delete a machine and ask first
npx livery check src/pages
npx livery shot
```

In the repository, today, after `pnpm build:packages`:

```sh
node packages/cli/bin/livery.js find delete a machine and ask first
node packages/cli/bin/livery.js check pages/src
```

If something cannot be said with the words there are, do not work around it in the page. Say which word or component is missing.
