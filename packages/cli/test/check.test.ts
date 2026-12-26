import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { components } from "@openlinkos/livery-spec";
import { afterAll, describe, expect, test } from "vitest";
import { checkCode, fixCode } from "../dist/check.js";
import { componentsFor, controls } from "../dist/elements.js";

const found = (code: string) => checkCode(code, "page.tsx").map(({ rule }) => rule);

test.each([
  ["no-class-name", `<Button submit className="wide">Save</Button>`],
  ["no-style", `<Card style={{ width: 300 }}>1,284 machines</Card>`],
  ["no-raw-html", `<Section dangerouslySetInnerHTML={{ __html: answer }} />`],
  ["use-component", `<Section>{machines.map((name) => <div key={name}>{name}</div>)}</Section>`],
  ["use-component", `createElement("button", { onClick: save }, "Save")`],
  ["use-component", `React.createElement("table")`],
  ["no-css", `null; import "./page.css"`],
  [
    "no-dead-control",
    `<Section actions={<Button icon="add">Add a machine</Button>}>None</Section>`,
  ],
  [
    "no-dead-control",
    `<Menu trigger={<Button>More</Button>} items={[{ id: "a", label: "Pause" }]} />`,
  ],
  ["no-lost-answer", `<Switch label="At night" defaultValue />`],
  ["syntax", `<Button>Save</Card>`],
])("%s: %s", (rule, code) => {
  expect(found(`const page = ${code};`)).toEqual([rule]);
});

test("says which icon is meant", () => {
  const page = (code: string) =>
    `import { Icon, Menu } from "@openlinkos/livery"; const page = ${code};`;
  const messages = (code: string) =>
    checkCode(page(code), "page.tsx").map(({ message }) => message);
  expect(messages(`<Icon name="trash" />`)[0]).toContain("Write “delete”");
  expect(messages(`<Button submit icon="plus">Add</Button>`)[0]).toContain("Write “add”");
  expect(messages(`[{ id: "a", icon: "server" }]`)[0]).toContain("Write “machine”");
  expect(messages(`[<Icon name="delete" />, <Input name="trash" />, { icon: "machine" }]`)).toEqual(
    [],
  );
  // In a file that has nothing from here, an icon is something else.
  expect(checkCode(`const page = { icon: "trash" };`, "page.ts")).toEqual([]);
});

test("knows a style sheet that is named", () => {
  expect(checkCode(".row { color: red }", "page.css").map(({ rule }) => rule)).toEqual(["no-css"]);
});

test("has nothing to say about components, words and generic types", () => {
  const page = `
    import "@openlinkos/livery/base.css";
    import { Button, Stack } from "@openlinkos/livery";
    const className = "a word like any other";
    const [open, setOpen] = useState<string>();
    export const Page = () => (
      <Stack gap="wide">
        <p>The machine answers again. <strong>Nothing is lost.</strong></p>
        <Row.Name label={className} />
        <Button onPress={() => setOpen("a")}>{\`<div style="x">\`}</Button>
      </Stack>
    );`;
  expect(found(page)).toEqual([]);
});

test("lets the one file that names the style do so", () => {
  const page = `
    import { LiveryProvider } from "@openlinkos/livery";
    import { style } from "@openlinkos/livery-style-one";
    export const Appearance = ({ children }) => (
      <LiveryProvider style={style} mode="system">{children}</LiveryProvider>
    );`;
  expect(found(page)).toEqual([]);
  expect(
    found(`<LiveryProvider><Card style={{ width: 300 }}>None</Card></LiveryProvider>`),
  ).toEqual(["no-style"]);
});

test("knows what gives a control something to do", () => {
  const page = `
    const page = (
      <>
        <Button href="/machines">All machines</Button>
        <Button submit>Save</Button>
        <Button {...rest}>Save</Button>
        <Dialog trigger={small ? <IconButton icon="add" /> : <Button>Add</Button>}>None</Dialog>
        <Menu
          trigger={<IconButton icon="more" label="More" />}
          items={[{ id: "a", label: "Pause", onPress: pause }, { id: "b", ...rest }, last]}
        />
      </>
    );`;
  expect(found(page)).toEqual([]);
  expect(
    found(`import { Button } from "../button.tsx"; const page = <Button>Save</Button>;`),
  ).toEqual([]);
});

test("knows what makes something of an answer", () => {
  for (const control of [
    `<TextInput name="email" />`,
    `<Select items={zones} value={zone} onValueChange={setZone} />`,
    `<SearchInput label="Find" onValueCommit={find} />`,
    `<SecretInput type="token" readOnly value={token} />`,
    `<NumberInput {...field} />`,
  ]) {
    expect(found(`const page = ${control};`), control).toEqual([]);
  }
});

test("says where, and what to use instead", () => {
  const [one] = checkCode(`const a = 1;\nconst page = (\n  <h1>机器</h1>\n);`, "page.tsx");
  expect(one).toMatchObject({ file: "page.tsx", line: 3, column: 4 });
  expect(one?.message).toContain("<h1>: use PageHeader.");
});

test("names components that exist", () => {
  for (const names of Object.values(componentsFor)) {
    expect(Object.keys(components)).toEqual(expect.arrayContaining([...names]));
  }
});

test("knows every control", () => {
  const known = Object.entries(components)
    .filter(([, { props }]) => "name" in props && "onValueChange" in props)
    .map(([name]) => name);
  expect([...controls].sort()).toEqual(known.sort());
});

const folder = mkdtempSync(join(tmpdir(), "livery-check-"));
afterAll(() => rmSync(folder, { recursive: true }));
const check = (...paths: string[]) =>
  spawnSync(process.execPath, [join(import.meta.dirname, "../bin/livery.js"), "check", ...paths], {
    cwd: folder,
    encoding: "utf8",
  });

test("the command checks files and folders", () => {
  writeFileSync(join(folder, "good.tsx"), "export const Good = () => <Stack>1</Stack>;");
  expect(check(".")).toMatchObject({ status: 0, stdout: "1 file, nothing found\n" });
  writeFileSync(join(folder, "bad.tsx"), "export const Bad = () => <div>1</div>;");
  const { status, stderr } = check(".");
  expect(status).toBe(1);
  expect(stderr).toMatch(/^bad\.tsx:1:27 use-component\n.*\n\n1 problem in 2 files\n$/);
  expect(check("good.tsx").status).toBe(0);
  expect(check("nowhere")).toMatchObject({
    status: 2,
    stderr: 'livery check: there is no "nowhere"\n',
  });
  expect(check().status).toBe(2);
});

test("names the component that an element is by its attributes", () => {
  const first = (code: string) =>
    checkCode(`const page = ${code};`, "page.tsx").find(({ rule }) => rule === "use-component")
      ?.use;
  expect(first('<input type="checkbox" />')).toEqual(["Checkbox", "Switch"]);
  expect(first('<input type="password" />')).toEqual(["SecretInput"]);
  expect(first('<div role="dialog">Really?</div>')).toEqual(["Dialog", "ConfirmDialog", "Drawer"]);
  expect(first("<div>Really?</div>")).toEqual(["Stack", "Inline", "Grid", "Split"]);
});

test("knows the links of a router", () => {
  const code = `import { Link, NavLink, useParams } from "react-router";`;
  expect(checkCode(code, "page.tsx").map(({ what, rule }) => [what, rule])).toEqual([
    ["Link", "use-component"],
    ["NavLink", "use-component"],
  ]);
  expect(found(`import { Link } from "../ui/link.tsx";`)).toEqual([]);
});

test("lets the file that names the style load what the project puts in its place", () => {
  const brand = `import "./brand.css";`;
  expect(found(`import "@openlinkos/livery/base.css"; ${brand}`)).toEqual([]);
  expect(found(brand)).toEqual(["no-css"]);
  expect(found(`import "@openlinkos/livery/base.css"; import "./page.css";`)).toEqual(["no-css"]);
});

test("lets a component of the project's own have elements and classes, and nothing worse", () => {
  const code = `import "./gauge.css"; const gauge = <svg className="gauge" style={{ width: 4 }}><Button>Go</Button></svg>;`;
  expect(checkCode(code, "gauge.tsx", { own: true }).map(({ rule }) => rule)).toEqual([
    "no-dead-control",
  ]);
});

describe("--fix", () => {
  const fixed = (code: string) => fixCode(code, "page.tsx");

  test.each([
    [
      "a link",
      `const page = <a href="/machines">{name}</a>;`,
      `import { Link } from "@openlinkos/livery";\nconst page = <Link href="/machines">{name}</Link>;`,
    ],
    [
      "a link to somewhere else",
      `import { Card } from "@openlinkos/livery";\nconst page = <a href={url} target="_blank" rel="noreferrer">Docs</a>;`,
      `import { Card, Link } from "@openlinkos/livery";\nconst page = <Link href={url} external>Docs</Link>;`,
    ],
    [
      "a button",
      `import x from 'x'\nconst page = <button type="button" disabled={busy} onClick={() => save()}>Save</button>`,
      `import x from 'x'\nimport { Button } from '@openlinkos/livery'\nconst page = <Button disabled={busy} onPress={() => save()}>Save</Button>`,
    ],
    [
      "a button that sends",
      `const page = <button type="submit">Save</button>;`,
      `import { Button } from "@openlinkos/livery";\nconst page = <Button submit>Save</Button>;`,
    ],
    [
      "code",
      `"use client";\nconst page = <code>pnpm build</code>;`,
      `"use client";\nimport { Code } from "@openlinkos/livery";\nconst page = <Code>pnpm build</Code>;`,
    ],
    [
      "an icon with one meaning",
      `import { IconButton } from "@openlinkos/livery";\nconst page = <IconButton icon="trash" label="Delete" onPress={go} />;`,
      `import { IconButton } from "@openlinkos/livery";\nconst page = <IconButton icon="delete" label="Delete" onPress={go} />;`,
    ],
    [
      "a look that a component does not take",
      `import { Card } from "@openlinkos/livery";\nconst page = <Card className="wide" title="Load" style={{ top: 0 }}>None</Card>;`,
      `import { Card } from "@openlinkos/livery";\nconst page = <Card title="Load">None</Card>;`,
    ],
  ])("replaces %s", (_, before, after) => {
    expect(fixed(before)).toBe(after);
    // What it has written is right, and nothing is left for a second time.
    expect(checkCode(after, "page.tsx")).toEqual([]);
    expect(fixed(after)).toBe(after);
  });

  test.each([
    [
      "a class can say what it means",
      `<button type="button" className="danger" onClick={() => go()}>Delete</button>`,
    ],
    ["it may send a form", `<button onClick={() => go()}>Go</button>`],
    ["the handler may want the event", `<button type="button" onClick={go}>Go</button>`],
    [
      "something else is in it",
      `<button type="button" onClick={() => go()}><Icon name="add" /> Add</button>`,
    ],
    ["anything may come", `<a href="/" {...rest}>Home</a>`],
    ["it leads nowhere", `<a id="top">Top</a>`],
    ["there is no text for it", `<code>{id}</code>`],
    ["no element is one component", `<div>Text</div>`],
  ])("leaves what is not certain: %s", (_, code) => {
    const page = `const page = ${code};`;
    expect(fixed(page)).toBe(page);
  });

  test("does not take a name that means something else", () => {
    for (const other of [
      `import { Link } from "react-router";`,
      "function Link() { return null; }",
    ]) {
      const page = `${other}\nconst page = <a href="/">Home</a>;`;
      expect(fixed(page)).toBe(page);
    }
  });

  test("leaves an icon that can mean two things, and one that nobody knows", () => {
    for (const name of ["file-text", "nothing-like-it"]) {
      const page = `import { Icon } from "@openlinkos/livery"; const page = <Icon name="${name}" />;`;
      expect(checkCode(page, "page.tsx")).toHaveLength(1);
      expect(fixed(page)).toBe(page);
    }
  });
});

describe("in a project", () => {
  const bin = join(import.meta.dirname, "../bin/livery.js");
  const project = mkdtempSync(join(tmpdir(), "livery-check-"));
  afterAll(() => rmSync(project, { recursive: true, force: true }));
  mkdirSync(join(project, "src/ui"), { recursive: true });
  mkdirSync(join(project, "src/own"));
  const put = (name: string, text: string) => writeFileSync(join(project, name), text);
  const run = (...args: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [bin, "check", ...args], {
      encoding: "utf8",
      cwd: join(project, "src"),
    });
    return { status, said: stdout + stderr, json: () => JSON.parse(stdout) };
  };
  put("package.json", "{}");
  put("livery.json", '{ "check": ["src"], "own": ["src/own"] }');
  put("tsconfig.json", '{ "compilerOptions": { /* ours */ "paths": { "@/*": ["./src/*"] } } }');
  put("src/own/gauge.tsx", 'export const Gauge = () => <svg className="gauge" />;\n');
  put("src/ui/pill.tsx", 'export const Pill = () => <span className="pill">Up</span>;\n');
  const page = (name: string, from: string) =>
    put(name, `import { Pill } from "${from}";\nexport const page = <div><Pill /></div>;\n`);
  page("src/one.tsx", "./ui/pill");
  page("src/two.tsx", "@/ui/pill.tsx");

  test("takes the folders of livery.json, from wherever it is called", () => {
    const { status, json } = run("--json");
    expect(status).toBe(1);
    expect(json()).toMatchObject({ files: 4, problems: 4 });
  });

  test("says what is where, with what others use first", () => {
    const { summary } = run("--summary", "--json").json();
    expect(summary.rules).toEqual({ "use-component": 3, "no-class-name": 1 });
    expect(summary.elements[0]).toMatchObject({ what: "<div>", count: 2 });
    expect(summary.files[0]).toMatchObject({ file: "ui/pill.tsx", count: 2, usedBy: 2 });
    const { said } = run("--summary");
    expect(said).toMatch(/^ {2}2 {2}ui\/pill\.tsx {2}used by 2 files$/m);
    expect(said).toMatch(/\n4 problems in 4 files\n$/);
  });

  test("says once what to do about the same thing", () => {
    const { said } = run("one.tsx", "two.tsx");
    expect(said).toBe(`one.tsx:2:22 use-component
  <div>: use Stack, Inline, Grid, Split. There is a component for this element, which every style knows.
two.tsx:2:22 use-component <div>

2 problems in 2 files
`);
  });

  test("fails only on what is new, once there is a baseline", () => {
    expect(run("--baseline")).toMatchObject({ status: 2 });
    expect(run("--write-baseline")).toMatchObject({
      status: 0,
      said: "4 problems in 4 files, kept in livery-baseline.json\n",
    });
    expect(run("--baseline")).toMatchObject({
      status: 0,
      said: "4 files, nothing new found\n4 known problems\n",
    });
    // A line that moves and a line that is edited are not new.
    put(
      "src/one.tsx",
      '// Moved.\nimport { Pill } from "./ui/pill";\nexport const page = <div id="a"><Pill /></div>;\n',
    );
    expect(run("--baseline").status).toBe(0);
    // One more is, and it is the one that is named.
    put(
      "src/two.tsx",
      'export const first = <div>New</div>;\nimport { Pill } from "@/ui/pill.tsx";\nexport const page = <div><Pill /></div>;\n',
    );
    const more = run("--baseline");
    expect(more.status).toBe(1);
    expect(more.said).toMatch(/^two\.tsx:1:23 use-component/);
    expect(more.said).toContain("1 new problem in 4 files\n4 known problems\n");
    // Fewer are worth keeping.
    put("src/two.tsx", "export const page = null;\n");
    const fewer = run("--baseline");
    expect(fewer.status).toBe(0);
    expect(fewer.said).toContain("3 known problems, 1 fewer than in livery-baseline.json");
    expect(run("--baseline", "--json").json()).toMatchObject({ problems: 0, known: 3, gone: 1 });
  });

  test("writes what is certain", () => {
    put("src/three.tsx", 'export const page = <div><a href="/">Home</a></div>;\n');
    const { status, said } = run("three.tsx", "--fix");
    expect(status).toBe(1);
    expect(said).toContain("1 problem replaced\n1 problem in 1 file\n");
    expect(readFileSync(join(project, "src/three.tsx"), "utf8")).toBe(
      'import { Link } from "@openlinkos/livery";\nexport const page = <div><Link href="/">Home</Link></div>;\n',
    );
    expect(run("three.tsx", "--fix").said).toContain("Nothing can be replaced without a doubt.\n");
  });

  test("does not list hundreds of findings unless it is asked to", () => {
    put("src/four.tsx", `export const page = [\n${"  <div>x</div>,\n".repeat(120)}];\n`);
    expect(run("four.tsx").said).toMatch(/^By rule\n {2}120 {2}use-component\n/);
    expect(run("four.tsx", "--all").said.split("\n").length).toBeGreaterThan(120);
    expect(run("four.tsx", "--json").json().findings).toHaveLength(120);
  });
});
