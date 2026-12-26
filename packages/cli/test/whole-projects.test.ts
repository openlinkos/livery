import { execFile, spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { serveRegistry } from "../../../scripts/registry.ts";
import { packReleases } from "./releases.ts";

// The commands in real projects: packages come from a registry on this machine, Vite builds, and a
// browser draws the pages.

const repository = fileURLToPath(new URL("../../../", import.meta.url));
const bin = join(repository, "packages/cli/bin/livery.js");
const folder = realpathSync(mkdtempSync(join(tmpdir(), "livery-projects-")));

interface Said {
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
}
const run = (command: string, args: readonly string[], cwd: string) =>
  new Promise<Said>((done) => {
    // Colours, and who has called the tests, are not what a project has.
    const env = {
      ...process.env,
      npm_config_user_agent: "",
      NO_COLOR: "1",
      npm_config_fetch_retries: "0",
    };
    execFile(command, args, { cwd, env, maxBuffer: 2 ** 26 }, (error, stdout, stderr) => {
      const status = typeof error?.code === "number" ? error.code : error ? -1 : 0;
      done({ status, stdout, stderr });
    });
  });

/** The versions that this repository is tested with. */
const catalog = new Map(
  [
    ...readFileSync(join(repository, "pnpm-workspace.yaml"), "utf8").matchAll(
      /^ {2}"?([^\s":]+)"?: (\d\S*)$/gm,
    ),
  ].map(([, name = "", version = ""]) => [name, version]),
);
const pick = (...names: string[]) =>
  Object.fromEntries(names.map((name) => [name, catalog.get(name)]));

function project(name: string, registry: string, files: Readonly<Record<string, string>>) {
  const root = join(folder, name);
  const put = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  put(".npmrc", `@openlinkos:registry=${registry}/\n`);
  put(".gitignore", "node_modules\ndist\n");
  put(
    "index.html",
    '<!doctype html><html lang="en"><title>Shop</title><div id="root"></div><script type="module" src="/src/main.tsx"></script></html>',
  );
  for (const [file, text] of Object.entries(files)) put(file, text);
  const read = (file: string) => readFileSync(join(root, file), "utf8");
  /** Every file but those that are installed or made. */
  const all = () =>
    Object.fromEntries(
      globSync("**/*", {
        cwd: root,
        exclude: ["node_modules", "dist", ".livery"],
        withFileTypes: true,
      })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
        .sort()
        .map((file) => [file.slice(root.length + 1), readFileSync(file, "utf8")]),
    );
  const livery = async (...args: string[]) => {
    const { status, stdout, stderr } = await run(process.execPath, [bin, ...args], root);
    return { status, said: stdout + stderr, json: () => JSON.parse(stdout) };
  };
  const build = async () => {
    const vite = join(root, "node_modules/vite/bin/vite.js");
    const { status, stdout, stderr } = await run(process.execPath, [vite, "build"], root);
    expect(status, stdout + stderr).toBe(0);
  };
  return { root, put, read, all, livery, build };
}

let packed: string;
let registry: Awaited<ReturnType<typeof serveRegistry>>;
let releases: Awaited<ReturnType<typeof serveRegistry>>;

beforeAll(async () => {
  packed = process.env.LIVERY_PACKED
    ? resolve(repository, process.env.LIVERY_PACKED)
    : join(folder, "tarballs");
  if (!process.env.LIVERY_PACKED) {
    const { status, stderr } = await run(
      process.execPath,
      [join(repository, "scripts/pack.ts"), "--out", packed],
      repository,
    );
    expect(status, stderr).toBe(0);
  }
  packReleases(join(folder, "releases"));
  registry = await serveRegistry([packed]);
  releases = await serveRegistry([join(folder, "releases")]);
}, 180_000);

afterAll(() => {
  registry?.close();
  releases?.close();
  // Nobody waits until thousands of files are deleted.
  const remove = 'require("node:fs").rmSync(process.argv[1], { recursive: true, force: true })';
  spawn(process.execPath, ["-e", remove, folder], { detached: true, stdio: "ignore" }).unref();
});

const main = `import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
`;

/** Opens what was built, and says what the page has and what the browser complains about. */
async function open<Answer>(root: string, ask: () => Answer) {
  const types: Readonly<Record<string, string>> = {
    ".js": "text/javascript",
    ".css": "text/css",
    ".html": "text/html",
    ".woff2": "font/woff2",
  };
  const server: Server = createServer(({ url = "/" }, response) => {
    const file = join(root, "dist", url === "/" ? "index.html" : url);
    if (!existsSync(file)) return response.writeHead(204).end();
    response.writeHead(200, { "content-type": types[extname(file)] ?? "text/plain" });
    return response.end(readFileSync(file));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ colorScheme: "light", reducedMotion: "reduce" });
    const complaints: string[] = [];
    page.on("console", (message) => message.type() === "error" && complaints.push(message.text()));
    page.on("pageerror", (error) => complaints.push(String(error)));
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
    await page.waitForSelector("#root *");
    return { answer: await page.evaluate(ask), complaints };
  } finally {
    await browser.close();
    server.close();
  }
}

describe("init", { timeout: 180_000 }, () => {
  const files = {
    "package.json": JSON.stringify(
      {
        name: "shop",
        private: true,
        type: "module",
        dependencies: pick("react", "react-dom"),
        devDependencies: pick("vite"),
      },
      null,
      2,
    ),
    "src/main.tsx": main,
    "src/index.css": "* { margin: 0; padding: 0; }\n.old { padding: 7px; color: rgb(1, 2, 3); }\n",
    "src/App.tsx": `import { Button } from "@openlinkos/livery";
export const App = () => (
  <>
    <Button onPress={() => {}}>New order</Button>
    <p className="old">Orders</p>
  </>
);
`,
  };

  test.each(["npm", "pnpm"])(
    "puts Livery into a project of %s, which then builds",
    async (manager) => {
      const { root, all, read, livery, build } = project(
        `init-${manager}`,
        registry.address,
        files,
      );
      if (manager === "pnpm") {
        writeFileSync(join(root, "pnpm-lock.yaml"), "");
        await run("pnpm", ["install", "--prefer-offline", "--no-frozen-lockfile"], root);
      }
      const { status, said } = await livery("init", "--style", "nacre", "--accent", "#b4236b");
      expect(status, said).toBe(0);
      const { dependencies, devDependencies } = JSON.parse(read("package.json"));
      expect(Object.keys(dependencies)).toContain("@openlinkos/livery-style-nacre");
      expect(Object.keys(devDependencies)).toContain("@openlinkos/livery-cli");
      expect(
        existsSync(join(root, manager === "npm" ? "package-lock.json" : "pnpm-lock.yaml")),
      ).toBe(true);
      expect(read("src/brand.css")).toMatch(/--lv-color-accent-fill: oklch\(\S+ \S+ 3\d\d/);
      // Its own command is there now.
      const own = await run(
        process.execPath,
        ["node_modules/@openlinkos/livery-cli/bin/livery.js", "find", "Button"],
        root,
      );
      expect(own.stdout).toMatch(/^Button: /);

      await build();
      const { answer, complaints } = await open(root, () => {
        const look = (selector: string) => {
          const element = document.querySelector(selector);
          return element ? getComputedStyle(element) : undefined;
        };
        return {
          accent: getComputedStyle(document.documentElement).getPropertyValue(
            "--lv-color-accent-fill",
          ),
          button: look('[data-livery="button"]')?.paddingInlineStart,
          old: [look(".old")?.paddingInlineStart, look(".old")?.color],
        };
      });
      expect(complaints).toEqual([]);
      // The reset that the project had takes no room out of a component, and its own rules still hold.
      expect(Number.parseFloat(answer.button ?? "")).toBeGreaterThan(4);
      expect(answer.old).toEqual(["7px", "rgb(1, 2, 3)"]);
      expect(answer.accent).toMatch(/3\d\d(\.\d+)?\)$/);

      const before = all();
      const again = await livery("init");
      expect(again.said).toMatch(/^Everything is there already\.\n/);
      expect(all()).toEqual(before);
    },
  );

  test("changes nothing when the registry does not have the packages, and says so", async () => {
    const { all, livery } = project("init-none", releases.address, files);
    const before = all();
    const { status, said } = await livery("init");
    expect(status).toBe(3);
    expect(said).toContain(`livery init: the registry has no such version of @openlinkos/livery`);
    expect(all()).toEqual(before);
    const other = project("init-empty", `${releases.address}/none`, files);
    const { said: missing } = await other.livery("init");
    expect(missing).toContain("the registry has no @openlinkos/livery");
    expect(missing).toContain("The packages of Livery are not on npm before the first release.");
  });
});

describe("a whole product", { timeout: 300_000 }, () => {
  const screens = ["overview", "machines", "machines.removing", "monitor", "settings"];
  let product: ReturnType<typeof project>;
  let start: Readonly<Record<string, string>>;

  beforeAll(async () => {
    product = project("product", registry.address, {
      "package.json": `${JSON.stringify(
        {
          name: "product",
          private: true,
          type: "module",
          dependencies: pick("react", "react-dom"),
          devDependencies: pick("playwright", "vite"),
        },
        null,
        2,
      )}\n`,
      "pnpm-lock.yaml": "",
      "src/main.tsx": main.replace('import "./index.css";\n', ""),
      "src/App.tsx": `import { ConsoleScreen } from "./console/screen.tsx";
export const App = () => <ConsoleScreen screen={location.pathname.slice(1)} locale="en" />;
`,
      "livery.json": `${JSON.stringify({ pages: screens.map((name) => `/${name}`), check: ["src"], widths: [1280, 390] })}\n`,
    });
    const { root, livery } = product;
    cpSync(join(repository, "pages/src/console"), join(root, "src/console"), { recursive: true });
    cpSync(join(repository, "pages/src/page-set.ts"), join(root, "src/page-set.ts"));
    const { status, said } = await livery("init");
    expect(status, said).toBe(0);
    start = product.all();
  }, 180_000);

  test("nothing is found in it, in code or in pictures", async () => {
    const { livery, root } = product;
    expect(await livery("check")).toMatchObject({ status: 0 });
    const { status, json, said } = await livery("shot", "--json");
    expect(status, said).toBe(0);
    const { shots } = json();
    expect(shots).toHaveLength(screens.length * 4);
    const files = readdirSync(join(root, ".livery/shots"));
    expect(files).toContain("machines-removing.dark.390.png".replace("-", "."));
    // The same page at the same moment is the same picture.
    const again = await livery(
      "shot",
      "/machines",
      "--out",
      ".livery/again",
      "--against",
      ".livery/shots",
    );
    expect(again.status, again.said).toBe(0);
    expect(again.said).toContain("Different: 0 of 4 pictures");
  });

  test("a switch changes one file, and a switch back leaves no trace", async () => {
    const { root, all, livery } = product;
    const there = await livery("switch", "nacre", "--json");
    expect(there.status, there.said).toBe(0);
    const { files, check, report, pictures } = there.json();
    expect(files).toEqual([
      { file: "src/Appearance.tsx", gone: 2, come: 2 },
      { file: "package.json", gone: 1, come: 1 },
    ]);
    expect(check).toMatchObject({ before: 0, after: 0 });
    expect(pictures.problems).toEqual([]);
    const after = all();
    const changed = Object.keys(after).filter((file) => after[file] !== start[file]);
    expect(changed.sort()).toEqual(["package.json", "pnpm-lock.yaml", "src/Appearance.tsx"]);
    expect(Object.keys(after)).toEqual(Object.keys(start));
    const html = readFileSync(report, "utf8");
    expect(html).toContain("<title>Folio to Nacre</title>");
    const pictured = [...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map(([, src = ""]) => src);
    expect(pictured).toHaveLength(screens.length * 4 * 2);
    expect(pictured.filter((src) => !existsSync(join(dirname(report), src)))).toEqual([]);

    const back = await livery("switch", "folio", "--no-shot");
    expect(back.status, back.said).toBe(0);
    expect(back.said).toContain("Folio asks of a project what Nacre did not\n");
    expect(all()).toEqual(start);
    expect(existsSync(join(root, "node_modules/@openlinkos/livery-style-nacre"))).toBe(false);
  });

  test("a style that is not there changes nothing", async () => {
    const { all, livery } = product;
    const { status, said } = await livery("switch", "nowhere");
    expect(status).toBe(3);
    expect(said).toContain("the registry has no @openlinkos/livery-style-nowhere");
    expect(said).toContain("Nothing was changed.");
    expect(said).not.toContain("Taking");
    expect(all()).toEqual(start);
  });

  test("shot says what is wrong with a page", async () => {
    const { put, livery } = product;
    put(
      "src/App.tsx",
      'console.error("The data is old."); export const App = () => <p style={{ width: 3000 }}>Hello</p>;\n',
    );
    const { status, said } = await livery(
      "shot",
      "/overview",
      "--modes",
      "light",
      "--widths",
      "800",
      "--out",
      ".livery/wrong",
    );
    expect(status).toBe(1);
    expect(said).toContain("overview at 800: error\n  The data is old.\n");
    expect(said).toContain("overview at 800: sideways\n");
    expect(said).toMatch(/1 picture of 1 page in \.livery\/wrong, 2 problems\n$/);
    put("src/App.tsx", start["src/App.tsx"] ?? "");
  });
});

describe("upgrade", { timeout: 180_000 }, () => {
  const code = `import { Button, Notice, Table } from "@openlinkos/livery";
import { more } from "./more";

export const App = () => (
  <main>
    <Notice title="Two orders are late" />
    <Button kind="delete" onPress={() => {}}>Delete</Button>
    <Button size="small" {...more}>More</Button>
    <Table label="Orders" columns={[{ id: "name", type: "text" }]} rows={[{ id: "1", name: "First" }]} />
    <Table label="Old" columns={[]} rows={[]} dense />
  </main>
);
`;
  const files = {
    "package.json": `${JSON.stringify(
      {
        name: "shop",
        private: true,
        type: "module",
        dependencies: {
          "@openlinkos/livery": "^0.1.0",
          "@openlinkos/livery-style-paper": "^0.1.0",
          ...pick("react", "react-dom"),
        },
        devDependencies: pick("playwright", "vite"),
      },
      null,
      2,
    )}\n`,
    "src/main.tsx": `import { createRoot } from "react-dom/client";
import { App } from "./App";
import { Appearance } from "./Appearance";

createRoot(document.getElementById("root") as HTMLElement).render(<Appearance><App /></Appearance>);
`,
    "src/Appearance.tsx": `import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-paper/style.css";
import "./brand.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-paper";

export const Appearance = ({ children }) => <LiveryProvider style={style}>{children}</LiveryProvider>;
`,
    "src/brand.css": "@layer livery.brand { :root { --lv-color-accent: green; } }\n",
    "src/more.ts": 'export const more = { kind: "plain" };\n',
    "src/App.tsx": code,
    "livery.json": '{ "pages": ["/"], "check": ["src"], "widths": [800] }\n',
  };
  const started = async (name: string) => {
    const shop = project(name, releases.address, files);
    // What a project had yesterday: the older release, though a newer one is there.
    await run("npm", ["install", "--prefer-offline", "--no-audit", "--no-fund"], shop.root);
    const lock = JSON.parse(shop.read("package-lock.json"));
    expect(lock.packages["node_modules/@openlinkos/livery"].version).toBe("0.1.0");
    return shop;
  };

  test("moves the packages and the code, and lists what is left", async () => {
    const { root, all, read, livery, build } = await started("upgrade");
    const before = all();
    const asked = await livery("upgrade", "--dry-run");
    expect(asked.status, asked.said).toBe(1);
    expect(asked.said).toContain('-    <Button kind="delete"');
    expect(asked.said).toContain('+    <Button intent="danger"');
    expect(asked.said).toContain("prop dense of Table: It is gone, and the changelog does not say");
    expect(asked.said).toMatch(/Nothing was changed\.\n$/);
    expect(all()).toEqual(before);

    const { status, json, said } = await livery("upgrade", "--json");
    expect(status, said).toBe(1);
    const result = json();
    expect(result.packages).toEqual([
      { name: "@openlinkos/livery", from: "0.1.0", to: "0.2.0" },
      { name: "@openlinkos/livery-style-paper", from: "0.1.0", to: "0.2.0" },
    ]);
    expect(read("src/App.tsx")).toBe(
      code
        .replace("Button, Notice, Table", "Button, Callout, Table")
        .replace("<Notice", "<Callout")
        .replace('kind="delete"', 'intent="danger"')
        .replace('type: "text"', 'kind: "text"'),
    );
    expect(read("src/brand.css")).toContain("--lv-color-accent-fill: green;");
    expect(JSON.parse(read("package.json")).dependencies["@openlinkos/livery"]).toBe("^0.2.0");
    // What comes from another file, and what is gone, is for somebody to decide.
    expect(result.open).toEqual([
      {
        version: "0.2.0",
        what: "prop kind of Button",
        how: "It is called intent now.",
        places: [
          { file: "src/App.tsx", line: 8, why: 'what comes from elsewhere here may have "kind"' },
        ],
      },
      {
        version: "0.2.0",
        what: "value delete of Button.kind",
        how: "It is called danger now.",
        places: [
          { file: "src/App.tsx", line: 8, why: 'what comes from elsewhere here may say "delete"' },
        ],
      },
      {
        version: "0.2.0",
        what: "prop size of Button",
        how: "It is gone. Take it away, or put the button into a `Toolbar`.",
        places: [{ file: "src/App.tsx", line: 8 }],
      },
      // The changelog has forgotten this one. The specification has not.
      {
        version: "0.2.0",
        what: "prop dense of Table",
        how: "It is gone, and the changelog does not say what to write instead.",
        places: [{ file: "src/App.tsx", line: 10 }],
      },
    ]);
    expect(result.asks).toMatchObject([{ id: "frame", style: "@openlinkos/livery-style-paper" }]);
    expect(readFileSync(result.changes, "utf8")).toContain("- Buttons are yellow.");
    expect(readFileSync(result.report, "utf8")).toContain("<title>0.1.0 to 0.2.0</title>");
    const pictures = readdirSync(join(root, ".livery/upgrade-0.1.0-0.2.0/after"));
    expect(pictures).toContain("home.light.800.png");

    await build();
    const { answer, complaints } = await open(root, () => ({
      callout: document.querySelector('[data-livery="callout"]')?.textContent,
      button: document.querySelector('[data-livery="button"]')?.getAttribute("data-intent"),
      ground: getComputedStyle(document.querySelector('[data-livery="button"]') as Element)
        .backgroundColor,
    }));
    expect(complaints).toEqual([]);
    expect(answer).toEqual({
      callout: "Two orders are late",
      button: "danger",
      ground: "rgb(255, 255, 0)",
    });

    const again = await livery("upgrade");
    expect(again.status).toBe(0);
    expect(again.said).toMatch(/^Everything has the newest version already\.\n/);
    // For a project whose packages came some other way: only the code is moved.
    writeFileSync(join(root, "src/App.tsx"), code);
    const { said: only } = await livery("upgrade", "--from", "0.1.0");
    expect(only).toContain("component Notice");
    expect(read("src/App.tsx")).toContain("<Callout");
  });

  test("changes nothing when the version is not there", async () => {
    const { all, livery } = await started("upgrade-none");
    const before = all();
    const { status, said } = await livery("upgrade", "--to", "0.9.0", "--no-shot");
    expect(status).toBe(3);
    expect(said).toContain("the registry has no such version of @openlinkos/livery");
    expect(said).toMatch(/Nothing was changed\.\n$/);
    expect(all()).toEqual(before);
  });
});
