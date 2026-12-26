import { expect, test } from "vitest";
import { importantIn, inLegacyLayer, statementsIn } from "../dist/legacy.js";

const head = '@import "@openlinkos/livery/layers.css";\n';

test("puts the rules of a sheet into the layer, with their order and their lines", () => {
  const css = `/* Ours */
.a { color: red; }

@media (width > 600px) {
  .b { content: "}"; }
}
`;
  expect(inLegacyLayer(css)).toBe(`${head}
@layer livery.legacy {
/* Ours */
.a { color: red; }

@media (width > 600px) {
  .b { content: "}"; }
}
}
`);
});

test("leaves a sheet alone that is in a layer of Livery already", () => {
  const once = inLegacyLayer(".a { color: red; }\n");
  expect(inLegacyLayer(once)).toBe(once);
});

test("keeps what has to stand first there, and gives the layer to what is loaded", () => {
  const css = `@charset "utf-8";
@import url(https://example.com/a;b.css) print;
@import "./theme.css" layer(theme);
@import "./more.css" layer;
.a { background: url(data:image/png;base64,AA==); }
`;
  expect(
    inLegacyLayer(css),
  ).toBe(`${head}@import url(https://example.com/a;b.css) layer(livery.legacy) print;
@import "./theme.css" layer(livery.legacy.theme);
@import "./more.css" layer(livery.legacy);

@layer livery.legacy {
.a { background: url(data:image/png;base64,AA==); }
}
`);
});

test("leaves what Tailwind reads outside of the layer", () => {
  const css = `@import "tailwindcss" source("../src");
@theme {
  --color-brand: red;
}
.card { @apply p-4; }
@utility tab-4 {
  tab-size: 4;
}
.row { @apply m-2; }
`;
  expect(
    inLegacyLayer(css),
  ).toBe(`${head}@import "tailwindcss" layer(livery.legacy) source("../src");

@theme {
  --color-brand: red;
}
@layer livery.legacy {
.card { @apply p-4; }
}

@utility tab-4 {
  tab-size: 4;
}
@layer livery.legacy {
.row { @apply m-2; }
}
`);
});

test("only an empty sheet has nothing in the layer", () => {
  expect(inLegacyLayer("")).toBe(head);
});

test("does not end a rule at a brace in a string, a comment or an address", () => {
  const css = `.a::before { content: "\\"}"; } /* } */ .b { background: url(a}b.png) } @layer x, y;`;
  expect(statementsIn(css).map(({ text }) => text)).toEqual([
    `.a::before { content: "\\"}"; }`,
    ".b { background: url(a}b.png) }",
    "@layer x, y;",
  ]);
});

test("counts what wins over every layer", () => {
  expect(importantIn("/* !important */ .a { color: red !important; top: 0 ! important }")).toBe(2);
});
