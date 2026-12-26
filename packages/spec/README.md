# @openlinkos/livery-spec

The specification of [Livery](https://livery.openlinkos.com) as data: the interface of every component, the shared vocabulary, the token roles, the icons, and the schema of a style's manifest. It depends on nothing.

A product does not install this by hand. It comes with [`@openlinkos/livery`](https://www.npmjs.com/package/@openlinkos/livery). Install it to write a program that reads the specification, or a style:

```sh
npm install @openlinkos/livery-spec
```

```ts
import { components, tokenRoles } from "@openlinkos/livery-spec";

console.log(Object.keys(components.Button.props));
console.log(Object.keys(tokenRoles).length);
```

| Import | What it is |
| --- | --- |
| `@openlinkos/livery-spec` | All of it as TypeScript data, with the types that follow from it |
| `…/runtime` | The same types, and the data without what only people read. For an implementation, because it ends up in every product |
| `…/spec.json` | The same for readers that do not run TypeScript |
| `…/guide.json` | What the pages of the components say, as data: when to use one and when not, the smallest example, the rules, and other names to search with |
| `…/docs/components/<component>.md`, `…/docs/spec/<document>.md` | The documents, at the version that is installed. An agent that works in a project reads these |
| `…/manifest.schema.json` | JSON Schema of a style's `manifest.json` |
| `…/layout` | For any browser: `layoutProblems()` finds [what is wrong with the layout of a whole page](https://livery.openlinkos.com/spec/conformance#whole-pages) |

Before version 1.0 of the package, an interface may change with a minor version. The changelog says what a project has to do.

The same documents to read in a browser: [the specification](https://livery.openlinkos.com/spec), [the components](https://livery.openlinkos.com/components).

## Licence

The code is under the MIT licence, the documents in `dist/docs` are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
