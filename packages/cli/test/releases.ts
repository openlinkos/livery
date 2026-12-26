// Two releases of a small made-up Livery and of a style for it, to upgrade from one to the other. They
// have the names of the real packages and nothing else of them.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

type Files = Readonly<Record<string, string>>;

const component = (
  names: Readonly<Record<string, string>>,
) => `import { createElement as h } from "react";
export const LiveryProvider = ({ children }) => children;
export const ${names.press} = ({ ${names.kind} = "plain", ${names.size ?? "ignored"}, children, onPress }) =>
  h("button", { "data-livery": "button", "data-${names.kind}": ${names.kind}, onClick: onPress },
    h("span", { "data-livery": "button.${names.words}" }, children));
export const ${names.notice} = ({ title }) => h("p", { "data-livery": "${names.notice?.toLowerCase()}" }, title);
export const Table = ({ label, columns, rows }) =>
  h("table", { "data-livery": "table", "aria-label": label }, h("tbody", null,
    rows.map((row) => h("tr", { key: row.id }, columns.map((column) =>
      h("td", { key: column.id, "data-${names.column}": column.${names.column} }, row[column.id]))))));
`;

/** What the specification of a release has. The newer one takes away `dense`, and nobody says so. */
const specification = (names: Readonly<Record<string, string>>): Files => {
  const string = { type: "string", description: "" };
  const words = (values: string) => ({
    type: "enum",
    values: Object.fromEntries(values.split(" ").map((word) => [word, ""])),
  });
  const {
    press = "",
    kind = "",
    size,
    notice = "",
    column = "",
    dense,
    accent = "",
    danger,
  } = names;
  const component = (name: string, props: object, parts = {}) => ({
    [name]: { name, props, parts: { root: {}, ...parts }, states: {} },
  });
  return {
    "index.js": "",
    "dist/spec.json": JSON.stringify({
      components: {
        ...component(
          press,
          { [kind]: words(`plain ${danger}`), ...(size && { [size]: words("small") }) },
          { [names.words ?? ""]: {} },
        ),
        ...component(notice, { title: string }),
        ...component("Table", {
          label: string,
          columns: { type: "items", fields: { id: string, [column]: words("text number") } },
          ...(dense && { [dense]: { type: "boolean", description: "" } }),
        }),
      },
      tokens: { [accent]: {} },
      icons: {},
    }),
  };
};
const older = {
  press: "Button",
  kind: "kind",
  size: "size",
  danger: "delete",
  words: "text",
  notice: "Notice",
  column: "type",
  dense: "dense",
  accent: "color.accent",
};
const newer = {
  press: "Button",
  kind: "intent",
  danger: "danger",
  words: "label",
  notice: "Callout",
  column: "kind",
  accent: "color.accent.fill",
};

const livery: Readonly<Record<string, Files>> = {
  "0.1.0": {
    "index.js": component(older),
    "base.css": "@layer livery.tokens { :root { --lv-color-accent: blue; } }\n",
    "CHANGELOG.md": "# @openlinkos/livery\n\n## 0.1.0\n\n- The first release.\n",
  },
  "0.2.0": {
    "index.js": component(newer),
    "base.css": "@layer livery.tokens { :root { --lv-color-accent-fill: blue; } }\n",
    "CHANGELOG.md": `# @openlinkos/livery

## 0.2.0

### Minor Changes

- 1a2b3c4: \`Notice\` is called \`Callout\`, and \`kind\` of \`Button\` is called \`intent\`. \`delete\` is \`danger\` there.

  \`\`\`json livery
  [
    { "rename": "component", "from": "Notice", "to": "Callout" },
    { "rename": "prop", "in": "Button", "from": "kind", "to": "intent" },
    { "rename": "value", "in": "Button.kind", "from": "delete", "to": "danger" },
    { "rename": "prop", "in": "Table.columns", "from": "type", "to": "kind" },
    { "rename": "part", "from": "button.text", "to": "button.label" },
    { "rename": "part", "from": "notice", "to": "callout" },
    { "rename": "token", "from": "color.accent", "to": "color.accent.fill" },
    {
      "decide": "prop",
      "in": "Button",
      "name": "size",
      "what": "It is gone. Take it away, or put the button into a \`Toolbar\`."
    }
  ]
  \`\`\`

## 0.1.0

- The first release.
`,
  },
};

const ask = {
  id: "frame",
  what: "Put its pages in a frame.",
  why: "Without it they have no edge.",
};
const paper = (version: string, colour: string, asks: readonly object[]): Files => ({
  "index.js": 'export const style = { name: "paper", icons: {} };\n',
  "style.css": `@layer livery.style { [data-livery="button"] { background: ${colour}; } }\n`,
  "dist/manifest.json": JSON.stringify({
    name: "paper",
    title: "Paper",
    spec: 1,
    fonts: {},
    asks,
    values: { base: {}, dark: {}, compact: {} },
  }),
  "CHANGELOG.md": `# @openlinkos/livery-style-paper\n\n## ${version}\n\n- Buttons are ${colour}.\n`,
});

/** Writes the tarballs of both releases into a folder. */
export function packReleases(folder: string): void {
  type Packed = readonly [name: string, version: string, files: Files, more: object];
  const own = {
    ".": "./index.js",
    "./base.css": "./base.css",
    "./package.json": "./package.json",
  };
  const releases = [
    { version: "0.1.0", names: older, style: paper("0.1.0", "white", []) },
    { version: "0.2.0", names: newer, style: paper("0.2.0", "yellow", [ask]) },
  ];
  const packages = releases.flatMap(({ version, names, style }): readonly Packed[] => [
    [
      "@openlinkos/livery",
      version,
      livery[version] ?? {},
      { exports: own, dependencies: { "@openlinkos/livery-spec": version } },
    ],
    ["@openlinkos/livery-spec", version, specification(names), {}],
    [
      "@openlinkos/livery-style-paper",
      version,
      style,
      {
        exports: { ".": "./index.js", "./style.css": "./style.css" },
        peerDependencies: { "@openlinkos/livery": `^${version}` },
      },
    ],
  ]);
  mkdirSync(folder, { recursive: true });
  for (const [name, version, files, more] of packages) {
    const short = `${name.replace("@", "").replace("/", "-")}-${version}`;
    const root = join(folder, short, "package");
    const manifest = JSON.stringify({ name, version, type: "module", ...more });
    for (const [file, text] of Object.entries({ ...files, "package.json": manifest })) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
    }
    execFileSync("tar", [
      "-czf",
      join(folder, `${short}.tgz`),
      "-C",
      join(folder, short),
      "package",
    ]);
  }
}
