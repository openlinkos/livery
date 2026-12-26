# @openlinkos/livery-conformance

Tells whether an implementation or a style conforms to the specification of [Livery](https://livery.openlinkos.com). It renders every component in a real browser, in every choice and state, and looks at behaviour, accessibility, contrast and what can be seen. [What it checks](https://livery.openlinkos.com/spec/conformance).

It is for whoever writes a style. A project that only uses components does not need it.

```sh
npm install --save-dev @openlinkos/livery-conformance vitest @vitest/browser-playwright playwright
```

A test file for a style named `paper`, which Vitest runs in [browser mode](https://vitest.dev/guide/browser/):

```tsx template
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-paper/style.css";
import { functions, implementation, LiveryProvider } from "@openlinkos/livery";
import { runConformance } from "@openlinkos/livery-conformance";
import { style } from "@openlinkos/livery-style-paper";
import manifest from "@openlinkos/livery-style-paper/manifest.json";

runConformance({
  name: "paper",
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

| Import | What it is |
| --- | --- |
| `@openlinkos/livery-conformance` | For Vitest in browser mode: `runConformance`, the suites of the components, and what they are made of |
| `…/style-package` | For Node: which files a style needs, and what is wrong with the folder of one |

[How a style is written](https://livery.openlinkos.com/spec/style-package) says what a style contains and shows the second test file, for whole pages.

## Licence

MIT
