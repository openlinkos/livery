import { spawnSync } from "node:child_process";
import {
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, test } from "vitest";

const bin = join(import.meta.dirname, "../bin/livery.js");
const folder = mkdtempSync(join(tmpdir(), "livery-init-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));
let made = 0;

const main = `import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
`;
const usual = {
  "package.json": JSON.stringify({
    dependencies: { react: "^19.0.0" },
    devDependencies: { vite: "^8.0.0" },
  }),
  "index.html": '<div id="root"></div><script type="module" src="/src/main.tsx"></script>',
  "src/main.tsx": main,
  "src/App.tsx": "export const App = () => <div>Hello</div>;\n",
  "src/index.css": "* { margin: 0; padding: 0; }\n",
};

/** A project with these files. Nothing is installed: `--no-install` leaves that away. */
function project(files: Readonly<Record<string, string | undefined>> = {}) {
  made += 1;
  const root = join(folder, `${made}`);
  for (const [name, text] of Object.entries({ ...usual, ...files })) {
    if (text === undefined) continue;
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const read = (name: string) => readFileSync(join(root, name), "utf8");
  const all = () =>
    Object.fromEntries(
      globSync("**/*.*", { cwd: root, exclude: ["node_modules"] })
        .sort()
        .map((name) => [name, read(name)]),
    );
  const init = (...args: string[]) => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [bin, "init", "--no-install", ...args],
      // Who calls the tests is not who calls the command in a project.
      { cwd: root, encoding: "utf8", env: { ...process.env, npm_config_user_agent: "" } },
    );
    return { status, said: stdout + stderr, json: () => JSON.parse(stdout) };
  };
  return { root, read, all, init };
}

test("writes the file that names the style, and puts it around the product", () => {
  const { read, init } = project();
  const { status, said } = init();
  expect(status, said).toBe(0);
  expect(read("src/Appearance.tsx")).toBe(`import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-folio/style.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-folio";
import type { ReactNode } from "react";

export function Appearance({ children }: { children: ReactNode }) {
  return (
    <LiveryProvider style={style} mode="system">
      {children}
    </LiveryProvider>
  );
}
`);
  expect(read("src/main.tsx")).toBe(
    main
      .replace(
        'import "./index.css";',
        'import "./index.css";\nimport { Appearance } from "./Appearance";',
      )
      .replace("<App />", "<Appearance><App /></Appearance>"),
  );
  expect(read("src/index.css")).toContain(
    "@layer livery.legacy {\n* { margin: 0; padding: 0; }\n}",
  );
  expect(JSON.parse(read("livery.json"))).toEqual({ pages: ["/"], check: ["src"] });
  expect(said).toContain("Add @openlinkos/livery@^");
  expect(said).toContain("livery check finds 2 problems in 2 files of 3 files");
});

test("changes nothing the second time, and nothing when it is only asked", () => {
  const { all, init } = project();
  const before = all();
  const { status, said, json } = init("--dry-run", "--json");
  expect(status, said).toBe(0);
  expect(all()).toEqual(before);
  expect(
    json()
      .files.map(({ file }: { file: string }) => file)
      .sort(),
  ).toEqual(["AGENTS.md", "livery.json", "src/Appearance.tsx", "src/index.css", "src/main.tsx"]);
  init();
  const after = all();
  expect(after).not.toEqual(before);
  init();
  expect(all()).toEqual(after);
});

test("--dry-run shows the lines", () => {
  const { said } = project().init("--dry-run");
  expect(said).toContain("src/main.tsx (-1 +2): renders the product in src/Appearance.tsx\n");
  expect(said).toContain(
    '\n  +createRoot(document.getElementById("root")!).render(<Appearance><App /></Appearance>);\n',
  );
  expect(said).toContain("It would add @openlinkos/livery@^");
});

describe("writes into the file that renders the product", () => {
  const rendered = (code: string, files = {}) => {
    const { read, init } = project({ "src/main.tsx": code, ...files });
    const { status, said } = init("--leave-css");
    expect(status, said).toBe(0);
    return { main: read("src/main.tsx"), appearance: read("src/Appearance.tsx") };
  };

  test("inside of StrictMode, in its handwriting", () => {
    const { main, appearance } = rendered(`import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

const root = createRoot(document.getElementById('root')!)
root.render(
  <StrictMode>
    <App
      name="Harbour"
    />
  </StrictMode>,
)
`);
    expect(main).toContain(`import App from './App.tsx'
import { Appearance } from './Appearance.tsx'
`);
    expect(main).toContain(`  <StrictMode>
    <Appearance>
      <App
        name="Harbour"
      />
    </Appearance>
  </StrictMode>,`);
    expect(appearance).toContain("import '@openlinkos/livery/base.css'\n");
    expect(appearance).toContain('mode="system"');
  });

  test("inside of the router, which it gives to the provider", () => {
    const { main, appearance } = rendered(`import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";

createRoot(document.body).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
`);
    expect(main).toContain(`  <BrowserRouter>
    <Appearance>
      <App />
    </Appearance>
  </BrowserRouter>,`);
    expect(appearance).toContain('import { useNavigate } from "react-router-dom";');
    expect(appearance).toContain(
      '<LiveryProvider style={style} mode="system" navigate={navigate}>',
    );
  });

  test("when a server has rendered it first", () => {
    const { main } = rendered(`import { hydrateRoot } from "react-dom/client";
import App from "./App";

hydrateRoot(document, <App />);
`);
    expect(main).toContain("hydrateRoot(document, <Appearance><App /></Appearance>);");
  });

  test("without types in a project that has none", () => {
    const { read, init } = project({
      "index.html": '<script type="module" src="./src/main.jsx"></script>',
      "src/main.tsx": undefined,
      "src/main.jsx": main.replace("!", ""),
    });
    expect(init().status).toBe(0);
    expect(read("src/Appearance.jsx")).toContain("export function Appearance({ children }) {");
    expect(read("src/Appearance.jsx")).not.toContain("ReactNode");
  });
});

describe("the CSS that was there", () => {
  test("of a component and of a package goes into the layer too", () => {
    const { read, init } = project({
      "src/App.tsx": `import "leaflet/dist/leaflet.css";
import "pkg/other.css";
import styles from "./App.module.css";
export const App = () => <div className={styles.app}>Hello</div>;
`,
      "src/App.module.css": ".app { color: red !important; }\n",
    });
    const { said } = init();
    expect(read("src/App.module.css")).toContain("@layer livery.legacy {\n.app {");
    expect(read("src/legacy.css")).toBe(`@import "@openlinkos/livery/layers.css";
@import "leaflet/dist/leaflet.css" layer(livery.legacy);
@import "pkg/other.css" layer(livery.legacy);
`);
    expect(read("src/App.tsx")).toMatch(
      /^import "\.\/legacy\.css";\nimport styles from "\.\/App\.module\.css";\n/,
    );
    expect(said).toContain("The old CSS has 1 !important.");
  });

  test("that it cannot change is named", () => {
    const { read, init } = project({
      "index.html": `<link rel="stylesheet" href="/reset.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">${usual["index.html"]}`,
      "src/App.tsx": 'import "./app.scss";\nexport const App = () => null;\n',
      "src/app.scss": "$ink: red;\n.a { color: $ink; }\n",
    });
    const { said } = init();
    expect(said).toContain("Put what src/app.scss writes into @layer livery.legacy");
    expect(said).toContain("index.html loads /reset.css. Nothing puts that into a layer");
    expect(read("src/app.scss")).not.toContain("livery");
  });

  test("stays where it is when somebody wants that", () => {
    const { read, init } = project();
    init("--leave-css");
    expect(read("src/index.css")).toBe(usual["src/index.css"]);
  });
});

describe("AGENTS.md", () => {
  test("keeps everything else that it says, and gets a new section in the place of the old", () => {
    const { read, init } = project({
      "AGENTS.md": "# Harbour\n\nBe brief.\n",
      "CLAUDE.md": "Hello\n",
    });
    const { said } = init();
    const first = read("AGENTS.md");
    expect(first).toMatch(/^# Harbour\n\nBe brief\.\n\n<!-- livery:begin -->\n## Pages\n/);
    expect(first).toContain("`npx livery find <what it is for>`");
    // A switch changes one file, so nothing else names the style.
    expect(first).not.toMatch(/folio/i);
    expect(said).toContain("CLAUDE.md does not mention AGENTS.md.");
    writeFileSync(
      join(dirname(join(folder, `${made}`, "AGENTS.md")), "AGENTS.md"),
      first.replace("## Pages", "## Old").concat("\nThe end.\n"),
    );
    init();
    expect(read("AGENTS.md")).toBe(`${first}\nThe end.\n`);
  });

  test("calls the command as the package manager of the project does", () => {
    for (const [lock, command] of [
      ["pnpm-lock.yaml", "pnpm exec livery"],
      ["yarn.lock", "yarn livery"],
      ["bun.lock", "bunx livery"],
    ]) {
      const { read, init } = project({ [lock ?? ""]: "" });
      init();
      expect(read("AGENTS.md")).toContain(`\`${command} find Table\``);
    }
  });
});

test("finds the pages of a router, and says which it cannot open", () => {
  const { read, init } = project({
    "src/App.tsx": `import { Route, Routes } from "react-router";
export const App = () => (
  <Routes>
    <Route path="/" element={null} />
    <Route path="/machines" element={null} />
    <Route path="/machines/:id" element={null} />
    <Route path="*" element={null} />
  </Routes>
);
`,
  });
  const { said } = init();
  expect(JSON.parse(read("livery.json")).pages).toEqual(["/", "/machines"]);
  expect(said).toContain("/machines/:id");
});

describe("says plainly what it does not know, and changes nothing", () => {
  const packages = (names: Readonly<Record<string, string>>) =>
    JSON.stringify({ dependencies: names });

  test.each<[string, Record<string, string | undefined>, string]>([
    ["no React", { "package.json": packages({ vue: "3.5.0" }) }, "does not have React"],
    [
      "an old React",
      { "package.json": packages({ react: "^18.3.0" }) },
      "this project has ^18.3.0",
    ],
    [
      "Next.js",
      { "package.json": packages({ react: "19.0.0", next: "16.0.0" }) },
      "a project with Next.js",
    ],
    ["no Vite", { "package.json": packages({ react: "19.0.0" }) }, "does not have Vite"],
    ["no entry", { "index.html": '<div id="root"></div>' }, "index.html has no <script"],
    [
      "elements that come from elsewhere",
      { "src/main.tsx": "createRoot(root).render(app);\n" },
      "src/main.tsx does not have one createRoot(…).render(<…>)",
    ],
  ])("%s", (_, files, why) => {
    const { all, init } = project(files);
    const before = all();
    const { status, said } = init();
    expect(status).toBe(3);
    expect(said).toMatch(/^livery init: /);
    expect(said).toContain(why);
    expect(all()).toEqual(before);
  });

  test("another entry can be named, also without Vite", () => {
    const { root, init } = project({
      "package.json": packages({ react: "19.0.0" }),
      "index.html": undefined,
    });
    expect(init("--entry", "src/main.tsx").status).toBe(0);
    expect(existsSync(join(root, "src/Appearance.tsx"))).toBe(true);
    expect(init("--entry", "src/nothing.tsx").status).toBe(2);
  });

  test("a colour that is none, and a style that is not the one it wears", () => {
    const { init } = project();
    expect(init("--accent", "purple")).toMatchObject({ status: 2 });
    init();
    const { status, said } = init("--style", "nacre");
    expect(status).toBe(2);
    expect(said).toContain("the project wears folio already. livery switch nacre changes it");
  });
});
