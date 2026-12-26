import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type ComponentDefinition,
  components,
  icons,
  statesOf,
  tokenRoleNames,
} from "@openlinkos/livery-spec";
import { afterAll, describe, expect, test } from "vitest";
import { apply } from "../dist/apply.js";
import { type Declared, declaredIn, mistakeIn, withoutTwins } from "../dist/declared.js";
import { undeclared } from "../dist/undeclared.js";
import { compareVersions, rangeWith, releasesBetween } from "../dist/versions.js";

const folder = mkdtempSync(join(tmpdir(), "livery-upgrade-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));
let count = 0;

/** What becomes of one file when one release says this. */
function after(entries: readonly Declared[], code: string, file = "page.tsx") {
  count += 1;
  const root = join(folder, `${count}`);
  mkdirSync(join(root, dirname(file)), { recursive: true });
  writeFileSync(join(root, file), code);
  const { changes, open } = apply(root, [{ version: "0.2.0", entries }]);
  return {
    code: changes[0]?.after ?? code,
    open: open.flatMap(({ what, places }) => places.map(({ line, why }) => ({ what, line, why }))),
  };
}
const from = (names: string) => `import { ${names} } from "@openlinkos/livery";\n`;

describe("another name for a component", () => {
  const entries = [{ rename: "component", from: "Notice", to: "Callout" }] as const;

  test("is written wherever the old one stood for it", () => {
    const { code, open } = after(
      entries,
      `${from("Button, Notice")}
const kinds = { Notice, other: Notice };
type Props = ComponentProps<typeof Notice>;
export const page = <Notice title="Notice"><Button.Notice /></Notice>;
export { Notice };
`,
    );
    expect(open).toEqual([]);
    expect(code).toBe(`${from("Button, Callout")}
const kinds = { Notice: Callout, other: Callout };
type Props = ComponentProps<typeof Callout>;
export const page = <Callout title="Notice"><Button.Notice /></Callout>;
export { Callout as Notice };
`);
  });

  test("stands only in the import when the file calls it something else", () => {
    expect(after(entries, `${from("Notice as Note")}const page = <Note />;`).code).toBe(
      `${from("Callout as Note")}const page = <Note />;`,
    );
    const shadowed = `const page = <Notice />;\nfunction show(Notice: string) { return Notice; }`;
    expect(after(entries, from("Notice") + shadowed).code).toBe(
      from("Callout as Notice") + shadowed,
    );
  });

  test("follows a whole import and an export of another file", () => {
    expect(
      after(
        entries,
        `import * as L from "@openlinkos/livery";\nexport { Notice } from "@openlinkos/livery";\nconst page = <L.Notice />;`,
      ).code,
    ).toBe(
      `import * as L from "@openlinkos/livery";\nexport { Callout as Notice } from "@openlinkos/livery";\nconst page = <L.Callout />;`,
    );
  });

  test("leaves what has the same name and is something else", () => {
    const code = `import { Notice } from "./notice";\nconst page = <Notice />;`;
    expect(after(entries, code).code).toBe(code);
  });
});

describe("another name for a prop", () => {
  const entries = [{ rename: "prop", in: "Button", from: "kind", to: "intent" }] as const;

  test("is written on that component only", () => {
    const { code, open } = after(
      entries,
      `${from("Button as Press, Card")}const page = <Card kind="a"><Press kind="b">Go</Press></Card>;`,
    );
    expect(code).toContain(`<Card kind="a"><Press intent="b">`);
    expect(open).toEqual([]);
  });

  test("is asked about where it may come from elsewhere", () => {
    const { code, open } = after(
      entries,
      `${from("Button")}const rest = { kind: "a" };
const page = <Button {...rest}>Go</Button>;
const other = <Button {...others}>Go</Button>;`,
    );
    expect(code).toContain('{ kind: "a" }');
    expect(open.map(({ line }) => line)).toEqual([3, 4]);
    expect(open[0]).toMatchObject({ what: "prop kind of Button" });
    // Nobody is asked about a file that does not have the word.
    expect(
      after(entries, `${from("Button")}const page = <Button {...rest}>Go</Button>;`).open,
    ).toEqual([]);
  });

  test("reaches into the entries of a list", () => {
    const inColumns = [{ rename: "prop", in: "Table.columns", from: "type", to: "kind" }] as const;
    const { code, open } = after(
      inColumns,
      `${from("Table")}
const type = "number";
const known = [{ id: "a", type: "number" }] as const;
const page = [
  <Table columns={[{ id: "a", type }, ...more]} rows={[{ type: "x" }]} />,
  <Table columns={known} />,
  <Table columns={useMemo(() => [{ id: "b", "type": "text" }], [])} />,
  <Table columns={columns} />,
];`,
    );
    expect(code).toContain('const known = [{ id: "a", kind: "number" }] as const;');
    expect(code).toContain('columns={[{ id: "a", kind: type }, ...more]} rows={[{ type: "x" }]}');
    expect(code).toContain('[{ id: "b", kind: "text" }]');
    expect(open.map(({ line }) => line)).toEqual([6, 9]);
  });

  test("is written in what a function is given", () => {
    const inToast = [{ rename: "prop", in: "toast", from: "text", to: "title" }] as const;
    expect(after(inToast, `${from("toast")}toast({ text: "Saved" });`).code).toBe(
      `${from("toast")}toast({ title: "Saved" });`,
    );
  });
});

describe("another word for a prop", () => {
  const entries = [{ rename: "value", in: "Button.kind", from: "delete", to: "danger" }] as const;

  test("is written wherever it is said", () => {
    const { code, open } = after(
      entries,
      `${from("Button")}const page = [
  <Button kind="delete" title="delete">A</Button>,
  <Button kind={'delete'}>B</Button>,
  <Button kind={gone ? "delete" : (late && "delete")}>C</Button>,
];`,
    );
    expect(code).toContain(`<Button kind="danger" title="delete">`);
    expect(code).toContain(`<Button kind={'danger'}>`);
    expect(code).toContain(`<Button kind={gone ? "danger" : (late && "danger")}>`);
    expect(open).toEqual([]);
  });

  test("is asked about when it is computed and the file has it", () => {
    const { code, open } = after(
      entries,
      `${from("Button")}const kindOf = (gone: boolean) => (gone ? "delete" : "save");
const page = <Button kind={kindOf(true)}>A</Button>;`,
    );
    expect(code).toContain('"delete"');
    expect(open).toEqual([
      {
        what: "value delete of Button.kind",
        line: 3,
        why: 'kind is computed here, and may be "delete"',
      },
    ]);
    expect(
      after(entries, `${from("Button")}const page = <Button kind={kind}>A</Button>;`).open,
    ).toEqual([]);
  });
});

test("other names for parts, states, token roles and icons", () => {
  const entries: readonly Declared[] = [
    { rename: "part", from: "button.text", to: "button.label" },
    { rename: "state", from: "loading", to: "busy" },
    { rename: "state", in: "Table", from: "old", to: "stale" },
    { rename: "token", from: "color.accent", to: "color.accent.fill" },
    { rename: "icon", from: "trash", to: "delete" },
  ];
  const css = `@layer livery.project {
  .own [data-livery="button.text"][data-loading] { color: var(--lv-color-accent); }
  [data-livery="button.text-end"] { color: var(--lv-color-accent-text); }
  [data-livery="table.row"][data-old] { opacity: 0.5; }
  [data-livery="stat"][data-old], .own[data-old] { opacity: 0.5; }
}
`;
  const sheet = after(entries, css, "own.css");
  expect(sheet.code).toBe(`@layer livery.project {
  .own [data-livery="button.label"][data-busy] { color: var(--lv-color-accent-fill); }
  [data-livery="button.text-end"] { color: var(--lv-color-accent-text); }
  [data-livery="table.row"][data-stale] { opacity: 0.5; }
  [data-livery="stat"][data-old], .own[data-old] { opacity: 0.5; }
}
`);
  expect(sheet.open).toEqual([
    { what: "state old of Table", line: 5, why: "this may be Table or another component" },
  ]);
  const code = after(
    entries,
    `${from("Icon, Menu")}const row = document.querySelector('[data-livery="button.text"]');
const page = <Menu items={[{ id: "a", icon: "trash" }]} trigger={<Icon name="trash" />} label="trash" />;`,
  );
  expect(code.code).toContain(`'[data-livery="button.label"]'`);
  expect(code.code).toContain(`icon: "delete" }]} trigger={<Icon name="delete" />} label="trash"`);
  const tokens = after(
    entries,
    JSON.stringify({ color: { accent: { $value: "red" }, mark: { $value: "{color.accent}" } } }),
    "brand.tokens.json",
  );
  expect(tokens.code).toContain('"{color.accent.fill}"');
  expect(tokens.open).toHaveLength(1);
});

test("in one release everything happens at once, and one release comes after the other", () => {
  const root = join(folder, "steps");
  mkdirSync(root);
  writeFileSync(
    join(root, "page.tsx"),
    `${from("Button")}const page = <Button a="1" b="2">Go</Button>;`,
  );
  const { changes, applied } = apply(root, [
    {
      version: "0.2.0",
      entries: [
        { rename: "prop", in: "Button", from: "a", to: "b" },
        { rename: "prop", in: "Button", from: "b", to: "a" },
        // The component is still meant by the name that it had before this release.
        { rename: "component", from: "Button", to: "Press" },
      ],
    },
    { version: "0.3.0", entries: [{ rename: "prop", in: "Press", from: "a", to: "c" }] },
  ]);
  expect(changes[0]?.after).toBe(`${from("Press")}const page = <Press b="1" c="2">Go</Press>;`);
  expect(applied.map(({ version, places }) => [version, places])).toEqual([
    ["0.2.0", 1],
    ["0.2.0", 1],
    ["0.2.0", 3],
    ["0.3.0", 1],
  ]);
});

test("what has to be decided is shown where it is used, and not where it is not", () => {
  const entries: readonly Declared[] = [
    { decide: "prop", in: "Button", name: "size", what: "Take it away." },
    { decide: "component", name: "Wizard", what: "Write a page for each step." },
    { decide: "note", what: "Dates have the time zone of the reader." },
  ];
  const root = join(folder, "decide");
  mkdirSync(root);
  writeFileSync(
    join(root, "page.tsx"),
    `${from("Button")}const page = <Button size="small">Go</Button>;`,
  );
  const { changes, open } = apply(root, [{ version: "0.2.0", entries }]);
  expect(changes).toEqual([]);
  expect(open).toEqual([
    {
      version: "0.2.0",
      what: "prop size of Button",
      how: "Take it away.",
      places: [{ file: "page.tsx", line: 2 }],
    },
    { version: "0.2.0", what: "", how: "Dates have the time zone of the reader.", places: [] },
  ]);
});

describe("a changelog", () => {
  const log = `# @openlinkos/livery

## 0.3.0

### Minor Changes

- 1a2b3c4: \`Notice\` is called \`Callout\`.

  \`\`\`json livery
  [{ "rename": "component", "from": "Notice", "to": "Callout" }]
  \`\`\`

- 5d6e7f8: Something else.

  \`\`\`json
  { "not": "ours" }
  \`\`\`

## 0.2.0

- a1b2c3d: Nothing to do.

## 0.1.0
`;

  test("has what lies between two versions, the oldest first", () => {
    const versions = (from: string, to: string) =>
      releasesBetween(log, from, to).map(({ version }) => version);
    expect(versions("0.1.0", "0.3.0")).toEqual(["0.2.0", "0.3.0"]);
    expect(versions("0.2.0", "0.2.0")).toEqual([]);
    expect(versions("0.3.0-rc.1", "0.3.0")).toEqual(["0.3.0"]);
  });

  test("has the data in blocks that say that they are ours", () => {
    const [last] = releasesBetween(log, "0.2.0", "0.3.0");
    expect(declaredIn(last?.text ?? "", "log")).toEqual([
      { rename: "component", from: "Notice", to: "Callout" },
    ]);
  });

  test("with something that this version does not know still says it", () => {
    const text = '```json livery\n[{ "rename": "gesture", "from": "a", "to": "b" }]\n```\n';
    const [entry] = declaredIn(text, "log");
    expect(entry).toMatchObject({ decide: "note" });
    expect(JSON.stringify(entry)).toContain("gesture");
    expect(() => declaredIn("```json livery\n[{]\n```\n", "log")).toThrow("log: ");
  });
});

describe("what a release has taken away without a word", () => {
  type Names = Parameters<typeof undeclared>[0];
  const names = (components: object, more: Partial<Names> = {}): Names => ({
    components: Object.fromEntries(
      Object.entries(components).map(([name, props]) => [
        name,
        { name, props, parts: { root: {} }, states: {} },
      ]),
    ) as unknown as Names["components"],
    tokens: {},
    icons: {},
    ...more,
  });
  const words = (...values: string[]) => ({
    type: "enum",
    values: Object.fromEntries(values.map((value) => [value, ""])),
  });
  const said = (...given: Parameters<typeof undeclared>) =>
    undeclared(...given).map((entry) => `${entry.decide} ${entry.name} in ${entry.in}`);

  test("is found in every kind", () => {
    const old = names(
      {
        Button: { kind: words("a", "b"), size: {} },
        Gone: {},
        List: { items: { fields: { id: {}, old: {} } } },
      },
      { tokens: { "color.old": {} }, icons: { fax: {} } },
    );
    const now = names({ Button: { kind: words("a") }, List: { items: { fields: { id: {} } } } });
    expect(said(old, now, [])).toEqual([
      "value b in Button.kind",
      "prop size in Button",
      "component Gone in undefined",
      "prop old in List.items",
      "part gone in undefined",
      "token color.old in undefined",
      "icon fax in undefined",
    ]);
    expect(said(old, old, [])).toEqual([]);
  });

  test("is not what somebody has written down, over several releases", () => {
    const old = names({ Notice: { kind: words("bad") }, Card: { kind: words("bad") } });
    const now = names({ Callout: { tone: words("danger") }, Card: {} });
    const renames: readonly Declared[] = [
      { rename: "component", from: "Notice", to: "Banner" },
      { rename: "part", from: "notice", to: "callout" },
      { rename: "prop", in: "Notice", from: "kind", to: "intent" },
      { rename: "value", in: "Notice.kind", from: "bad", to: "danger" },
      { rename: "component", from: "Banner", to: "Callout" },
      { rename: "prop", in: "Banner", from: "intent", to: "tone" },
    ];
    // The same prop of another component is another thing.
    expect(said(old, now, renames)).toEqual(["prop kind in Card"]);
  });
});

test("versions are in order", () => {
  const sorted = ["0.9.0", "0.10.0-rc.2", "0.10.0-rc.10", "0.10.0", "1.0.0"];
  expect([...sorted].reverse().sort(compareVersions)).toEqual(sorted);
  expect(rangeWith("^0.1.0", "0.2.0")).toBe("^0.2.0");
  expect(rangeWith("0.1.0", "0.2.0")).toBe("0.2.0");
  expect(rangeWith("latest", "0.2.0")).toBe("latest");
  expect(rangeWith("workspace:*", "0.2.0")).toBeUndefined();
});

test("says what is wrong with an entry", () => {
  expect(mistakeIn({ rename: "prop", in: "Button", from: "a", to: "b" })).toBeUndefined();
  expect(mistakeIn({ rename: "prop", from: "a", to: "b" })).toBe('"prop" needs "in"');
  expect(mistakeIn({ rename: "colour", from: "a", to: "b" })).toContain("is none of component,");
  expect(mistakeIn({ rename: "icon", from: "a" })).toBe('"icon" needs "to"');
  expect(mistakeIn({ decide: "note", what: "Look.", why: "x" })).toBe('"why" is unknown in "note"');
  const twin = { rename: "icon", from: "a", to: "b" } as const;
  expect(withoutTwins([twin, { ...twin }])).toEqual([twin]);
});

/** Whether the specification has what an entry says. The new name has to be there, the old one gone. */
function isKnown(kind: string, within: string | undefined, name: string): boolean {
  const [component = "", ...way] = (within ?? "").split(".");
  const all = components as Readonly<Record<string, ComponentDefinition>>;
  const fieldsOf = (keys: readonly string[]) => {
    let fields = all[component]?.props;
    for (const key of keys) {
      const prop = fields?.[key];
      fields = prop && "fields" in prop ? prop.fields : undefined;
    }
    return fields;
  };
  switch (kind) {
    case "component":
      return name in all;
    case "function":
      return Object.values(all).some(({ functions = {} }) => name in functions);
    case "prop":
      return name in (fieldsOf(way) ?? {});
    case "value": {
      const prop = fieldsOf(way.slice(0, -1))?.[way.at(-1) ?? ""];
      return prop?.type === "enum" && name in prop.values;
    }
    case "part": {
      return Object.values(all).some(({ parts, name: owner }) => {
        const start = owner.replace(/(?!^)([A-Z])/g, "-$1").toLowerCase();
        return Object.keys(parts).some(
          (part) => name === (part === "root" ? start : `${start}.${part}`),
        );
      });
    }
    case "state":
      return Object.values(all).some((component) => name in statesOf(component));
    case "token":
      return (tokenRoleNames as readonly string[]).includes(name);
    default:
      return name in icons;
  }
}

test("what the changesets of this repository declare is so", () => {
  const root = join(import.meta.dirname, "../../..");
  const files = globSync(".changeset/*.md", { cwd: root }).filter((file) => !/README/.test(file));
  expect(files.length).toBeGreaterThan(0);
  const said = files.flatMap((file) =>
    declaredIn(readFileSync(join(root, file), "utf8"), file).map((entry) => ({ file, entry })),
  );
  // The old names are those of the last release, so a component that got another name is not found.
  const renamed = new Map(
    said.flatMap(({ entry }) =>
      "rename" in entry && entry.rename === "component" ? [[entry.from, entry.to] as const] : [],
    ),
  );
  const nowIn = (within: string | undefined) =>
    within?.replace(/^\w+/, (name) => renamed.get(name) ?? name);
  const wrong = said.flatMap(({ file, entry }) => {
    if ("decide" in entry) {
      return entry.what.startsWith("This command cannot read") ? [`${file}: ${entry.what}`] : [];
    }
    const { rename, from, to } = entry;
    const within = nowIn(entry.in);
    return [
      ...(isKnown(rename, within, to) ? [] : [`${file}: there is no ${rename} ${to}`]),
      ...(isKnown(rename, within, from) ? [`${file}: there still is a ${rename} ${from}`] : []),
    ];
  });
  expect(wrong).toEqual([]);
});
