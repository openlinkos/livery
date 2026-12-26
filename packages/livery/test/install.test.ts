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
import { builtinModules } from "node:module";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { type Browser, chromium, type Page } from "playwright";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// What a product gets: every package is packed as it is published, and installed into an empty project.
// In this repository a package finds what it forgot to name, because all of it is here.
//
// With `LIVERY_PACKED=<folder>` it takes the packages that `scripts/pack.ts` has put there. The release
// does that, so that what was tried is what is published.

const root = fileURLToPath(new URL("../../../", import.meta.url));
const run = promisify(execFile);
const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const packages = globSync("{packages/*,styles/*,pages}/package.json", { cwd: root })
  .map((file) => json(join(root, file)) as { readonly name: string; readonly private?: boolean })
  .filter((manifest) => !manifest.private)
  .map(({ name }) => name)
  .sort();
/** `folio` for `@openlinkos/livery-style-folio`. */
const styles = packages.flatMap((name) => name.match(/(?<=\/livery-style-).+/)?.[0] ?? []);

let folder: string;
let packed: string;
let project: string;
const contents = (name: string) => join(packed, name.replace("@openlinkos/", ""), "package");

beforeAll(async () => {
  folder = realpathSync(mkdtempSync(join(tmpdir(), "livery-install-")));
  packed = join(folder, "packed");
  project = join(folder, "project");
  let from = process.env.LIVERY_PACKED && resolve(root, process.env.LIVERY_PACKED);
  if (!from) {
    from = join(folder, "tarballs");
    await run(process.execPath, [join(root, "scripts/pack.ts"), "--out", from]);
  }
  const tarballs = new Map<string, string>();
  for (const file of readdirSync(from).filter((file) => file.endsWith(".tgz"))) {
    const tarball = join(from, file);
    const { stdout } = await run("tar", ["-xOzf", tarball, "package/package.json"]);
    const { name } = JSON.parse(stdout) as { readonly name: string };
    const target = join(contents(name), "..");
    mkdirSync(target, { recursive: true });
    await run("tar", ["-xzf", tarball, "-C", target]);
    tarballs.set(name, `file:${tarball}`);
  }
  expect([...tarballs.keys()].sort()).toEqual(packages);
  cpSync(new URL("install", import.meta.url), project, { recursive: true });
  const { catalog } = readCatalog();
  const ours = ["@openlinkos/livery", ...styles.map((name) => `@openlinkos/livery-style-${name}`)];
  writeFileSync(
    join(project, "package.json"),
    JSON.stringify({
      type: "module",
      dependencies: {
        ...Object.fromEntries(ours.map((name) => [name, tarballs.get(name)])),
        react: catalog.get("react"),
        "react-dom": catalog.get("react-dom"),
      },
    }),
  );
  // One entry for each look: the base alone, and with a style. The server knows them all.
  const looks = styles.map(
    (name) =>
      [
        name,
        `import { style as ${name} } from "@openlinkos/livery-style-${name}";\n`,
        `import "@openlinkos/livery-style-${name}/style.css";\n`,
      ] as const,
  );
  writeFileSync(join(project, "base.tsx"), 'import { start } from "./client.tsx";\n\nstart();\n');
  for (const [name, imported, sheet] of looks) {
    writeFileSync(
      join(project, `${name}.tsx`),
      `${sheet}${imported}import { start } from "./client.tsx";\n\nstart(${name});\n`,
    );
  }
  writeFileSync(
    join(project, "looks.ts"),
    `import type { LiveryStyle } from "@openlinkos/livery";\n${looks.map(([, line]) => line).join("")}
export const looks: Readonly<Record<string, LiveryStyle>> = { ${styles.join(", ")} };\n`,
  );
  // There is nothing at the registry yet, so what the packages need from each other is here.
  const overrides = [...tarballs].map(([name, file]) => `  "${name}": "${file}"`);
  writeFileSync(join(project, "pnpm-workspace.yaml"), `overrides:\n${overrides.join("\n")}\n`);
  await run("pnpm", ["install", "--prefer-offline"], { cwd: project });
}, 180_000);

/**
 * What was installed has 39,000 files. How long a busy disk takes to delete them says nothing about
 * the packages, so nobody waits for the process that does it.
 */
afterAll(() => {
  const remove = 'require("node:fs").rmSync(process.argv[1], { recursive: true, force: true })';
  const given = { detached: true, stdio: "ignore" } as const;
  spawn(process.execPath, ["-e", remove, folder], given).unref();
});

/** The versions that this repository is tested with, and the oldest that a product may have. */
function readCatalog(): Readonly<Record<"catalog" | "oldest", ReadonlyMap<string, string>>> {
  const text = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");
  const read = (indent: number) =>
    new Map(
      [...text.matchAll(new RegExp(`^ {${indent}}"?([^\\s":]+)"?: (\\d\\S*)$`, "gm"))].map(
        ([, name = "", version = ""]) => [name, version],
      ),
    );
  return { catalog: read(2), oldest: read(4) };
}

/** Every file that a bundler, Node or TypeScript reads, with what it imports. */
function importsOf(name: string): readonly (readonly [file: string, imported: string])[] {
  const base = contents(name);
  const files = globSync("{bin,dist,src,css}/**/*.{js,ts,tsx,css}", { cwd: base });
  return files.flatMap((file) => {
    const text = readFileSync(join(base, file), "utf8").replaceAll(
      /\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm,
      "",
    );
    const found = file.endsWith(".css")
      ? text.matchAll(/@import (?:url\()?"([^"]+)"/g)
      : text.matchAll(/(?:^|[\s;}])(?:from|import)\s*\(?\s*"([\w@.][^"\n]*)"/g);
    return [...found].map(([, imported = ""]) => [file, imported] as const);
  });
}

describe.each(packages)("%s", (name) => {
  test("contains every file that it names", () => {
    const base = contents(name);
    const { exports: entries, bin } = json(join(base, "package.json"));
    const named = JSON.stringify([entries ?? {}, bin ?? {}]).matchAll(/"(\.\/[^"*]+\.\w+)"/g);
    const files = [...named].map(([, file = ""]) => file);
    expect(files.length).toBeGreaterThan(0);
    // A key of `exports` may look like a file, and need not be one.
    const values = new Set(JSON.stringify([entries, bin]).match(/(?<=:)"\.\/[^"*]+"/g));
    const missing = files.filter(
      (file) => values.has(`"${file}"`) && !existsSync(join(base, file)),
    );
    expect(missing).toEqual([]);
    const relative = importsOf(name).filter(([, imported]) => imported.startsWith("."));
    const lost = relative.filter(([file, imported]) => {
      const path = join(base, file, "..", imported);
      // In a declaration, TypeScript reads `./page.ts` as the declaration beside it.
      return !existsSync(path) && !existsSync(path.replace(/\.(js|tsx?)$/, ".d.ts"));
    });
    expect(lost).toEqual([]);
    const drawn = globSync("css/**/*.css", { cwd: base }).flatMap((file) =>
      [...readFileSync(join(base, file), "utf8").matchAll(/url\("(\.[^"]+)"\)/g)]
        .filter(([, path = ""]) => !existsSync(join(base, file, "..", path)))
        .map(([, path]) => `${file}: ${path}`),
    );
    expect(drawn).toEqual([]);
    // A bundler complains about every map that it does not find.
    const scripts = globSync("dist/**/*.js", { cwd: base });
    const mapless = scripts.filter(
      (file) =>
        readFileSync(join(base, file), "utf8").includes("sourceMappingURL=") &&
        !existsSync(join(base, `${file}.map`)),
    );
    expect(mapless).toEqual([]);
  });

  test("names every package that it imports", () => {
    const manifest = json(join(contents(name), "package.json"));
    const allowed = new Set([
      name,
      ...builtinModules,
      ...Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies }),
    ]);
    const missing = importsOf(name).flatMap(([file, imported]) => {
      if (/^(\.|node:)/.test(imported)) return [];
      const [scope = "", rest] = imported.split("/");
      const from = scope.startsWith("@") ? `${scope}/${rest}` : scope;
      const known = allowed.has(from) || (file.endsWith(".d.ts") && allowed.has(`@types/${from}`));
      return known ? [] : [`${file}: ${imported}`];
    });
    expect(missing).toEqual([]);
  });

  test("asks for versions that a registry knows", () => {
    const { dependencies, peerDependencies } = json(join(contents(name), "package.json"));
    const versions = Object.entries<string>({ ...dependencies, ...peerDependencies });
    expect(
      versions.filter(([, version]) => !/^\^?\d+\.\d+\.\d+(-rc\.\d+)?$/.test(version)),
    ).toEqual([]);
  });
});

test("the licence of every library is named", () => {
  const { dependencies } = json(join(root, "packages/livery/package.json"));
  const libraries = Object.keys(dependencies).filter((name) => !packages.includes(name));
  const rows = libraries.map((name) => {
    const { license } = json(join(root, "packages/livery/node_modules", name, "package.json"));
    return `| [${name}](https://www.npmjs.com/package/${name}) | ${license} |`;
  });
  const text = readFileSync(join(contents("@openlinkos/livery"), "THIRD-PARTY.md"), "utf8");
  expect(
    text
      .split("\n")
      .filter((line) => line.startsWith("| ["))
      .sort(),
  ).toEqual(rows.sort());
});

test("a product does not get what only tests need", () => {
  const installed = readdirSync(join(project, "node_modules/.pnpm")).map((entry) =>
    entry.replace(/(?<=.)@.*/, "").replace("+", "/"),
  );
  expect(installed).toContain("@base-ui/react");
  const ours = packages.filter((name) => !/livery(-spec|-style-[^/]+)?$/.test(name));
  const others = /^(vite|vitest|@vitest\/.*|playwright.*|rolldown|axe-core|ajv|jsqr|typescript)$/;
  expect(installed.filter((name) => others.test(name) || ours.includes(name))).toEqual([]);
});

/** The examples in the readmes, which people copy first. */
function readmeExamples(): readonly string[] {
  return packages.flatMap((name) => {
    const text = readFileSync(join(contents(name), "README.md"), "utf8");
    return [...text.matchAll(/^```tsx\n(.*?)^```$/gms)].map(([, code = ""], index) => {
      const file = `${name.replace("@openlinkos/", "")}-${index}.tsx`;
      writeFileSync(join(project, file), code);
      return file;
    });
  });
}

test("TypeScript finds everything, also in our own declarations", { timeout: 60_000 }, async () => {
  const { catalog, oldest } = readCatalog();
  const wanted = ["@types/react-dom", "@types/react"].map((name) => `${name}@${catalog.get(name)}`);
  await run(
    "pnpm",
    [
      "add",
      "--prefer-offline",
      "--save-dev",
      ...wanted,
      // Its command is called like that of the newest one, which the repository has.
      `typescript@${oldest.get("typescript")}`,
    ],
    { cwd: project },
  );
  const examples = readmeExamples();
  expect(examples.length).toBeGreaterThan(styles.length);
  const compilers = {
    newest: join(root, "node_modules/.bin/tsc"),
    oldest: "node_modules/.bin/tsc",
  };
  for (const [age, compiler] of Object.entries(compilers)) {
    for (const module of ["NodeNext", "Preserve"]) {
      writeFileSync(
        join(project, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            strict: true,
            noEmit: true,
            jsx: "react-jsx",
            target: "ES2023",
            lib: ["ES2023", "DOM", "DOM.Iterable"],
            types: [],
            module,
            allowImportingTsExtensions: true,
            noUncheckedSideEffectImports: true,
            skipLibCheck: false,
          },
          files: ["base.tsx", ...styles.map((name) => `${name}.tsx`), "live.tsx", ...examples],
        }),
      );
      const { stdout } = await run(compiler, ["-p", "."], { cwd: project }).catch(
        (error: { stdout: string }) => error,
      );
      // What others declare is their own business.
      const others = /^node_modules\/(?!(\.pnpm\/)?@openlinkos)/;
      const wrong = stdout.split("\n").filter((line) => /^\S/.test(line) && !others.test(line));
      expect(wrong, `${age}, ${module}`).toEqual([]);
    }
  }
});

test("a server component can import it", async () => {
  const { stdout } = await run(process.execPath, ["--conditions=react-server", "components.mjs"], {
    cwd: project,
  });
  const { inBrowser, button, range } = JSON.parse(stdout);
  const folders = readdirSync(join(root, "packages/livery/src/components"));
  // The components, and the provider.
  expect(inBrowser).toBe(folders.length + 1);
  expect(button).toBe("Symbol(client Button)");
  expect(range).toEqual({ start: "2026-03-01T07:00:00.000Z", end: "2026-03-01T08:00:00.000Z" });
});

// Each step in the browser has a limit of its own, so this one only leaves them their time.
describe("a page that comes from a server", { timeout: 120_000 }, () => {
  const types = {
    ".js": "text/javascript",
    ".css": "text/css",
    ".woff2": "font/woff2",
  } as Readonly<Record<string, string>>;
  const html = new Map<string, string>();
  /** What the bundler has made of each entry. */
  let files: Readonly<Record<string, { readonly css?: readonly string[]; imports?: string[] }>>;
  const sheetsOf = (entry: string): readonly string[] => [
    ...(files[entry]?.imports ?? []).flatMap(sheetsOf),
    ...(files[entry]?.css ?? []),
  ];
  let server: Server;
  let browser: Browser;
  let address: string;

  beforeAll(async () => {
    const shared = {
      configFile: false,
      logLevel: "error",
      root: project,
      mode: "development",
      define: { "process.env.NODE_ENV": '"development"' },
    } as const;
    await build({
      ...shared,
      build: {
        outDir: "client",
        target: "esnext",
        rolldownOptions: {
          input: Object.fromEntries(
            ["base", ...styles].map((name) => [name, join(project, `${name}.tsx`)]),
          ),
          output: { entryFileNames: "[name].js" },
        },
        // A small font would become a `data:` address, which the policy refuses.
        assetsInlineLimit: 0,
        cssCodeSplit: true,
        manifest: "files.json",
      },
    });
    files = json(join(project, "client/files.json"));
    await build({ ...shared, build: { outDir: "server", target: "esnext", ssr: "server.tsx" } });
    for (const look of ["base", ...styles]) {
      const { stdout } = await run(process.execPath, ["server/server.js", look], { cwd: project });
      html.set(look, stdout);
    }
    server = createServer(({ url = "/" }, response) => {
      const { pathname, searchParams } = new URL(url, "http://localhost");
      const file = join(project, "client", pathname);
      const look = searchParams.get("look") ?? "base";
      if (extname(pathname) && !existsSync(file)) {
        response.writeHead(204).end();
        return;
      }
      if (extname(pathname)) {
        response.writeHead(200, { "content-type": types[extname(file)] ?? "text/plain" });
        response.end(readFileSync(file));
        return;
      }
      response.writeHead(200, {
        "content-type": "text/html",
        "content-security-policy": "default-src 'self'",
      });
      response.end(
        `<!doctype html><html lang="en"><meta charset="utf-8"><title>Machines</title>` +
          sheetsOf(`${look}.tsx`)
            .map((sheet) => `<link rel="stylesheet" href="/${sheet}">`)
            .join("") +
          `<body><div id="root">${searchParams.has("empty") ? "" : html.get(look)}</div>` +
          `${searchParams.has("still") ? "" : `<script type="module" src="/${look}.js"></script>`}`,
      );
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    browser = await chromium.launch();
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    server?.close();
  });

  const open = async (path: string) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const said: string[] = [];
    page.on("console", (message) => {
      // The browser says of each `style` attribute that it was refused. What follows is checked.
      if (message.type() === "error" && !/inline style/.test(message.text()))
        said.push(message.text());
    });
    page.on("pageerror", (error) => said.push(String(error)));
    await page.goto(address + path);
    if (!path.includes("still")) await page.waitForSelector("html[data-ready]");
    await page.waitForTimeout(300);
    return { page, said };
  };

  /** Where everything is, and what it looks like. */
  const drawn = async (page: Page) => {
    // What a browser makes alone comes with a movement. What a server has sent is there already.
    await page.waitForFunction(() => !document.querySelector("[data-entering]"));
    return page.evaluate(() =>
      // React puts what belongs into the head there, unless a server has written it elsewhere.
      [...document.querySelectorAll<HTMLElement>("#root :not(meta)")].map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const name = element.dataset.livery ?? element.tagName;
        return `${name} ${[x, y, width, height].map(Math.round).join(" ")} ${element.style.cssText}`;
      }),
    );
  };

  test("nobody sees the inputs behind the controls before the script is there", async () => {
    const { page } = await open("/?still");
    const seen = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('#root input[aria-hidden="true"]')]
        .filter((input) => {
          const { width, height } = input.getBoundingClientRect();
          const { opacity, clipPath } = getComputedStyle(input);
          return width * height > 1 && opacity !== "0" && clipPath === "none";
        })
        .map((input) => input.outerHTML),
    );
    expect(await page.locator('#root input[aria-hidden="true"]').count()).toBeGreaterThan(5);
    expect(seen).toEqual([]);
  });

  test.each(["base", ...styles])(
    "is afterwards the page that a browser would have made alone: %s",
    async (look) => {
      const [served, alone] = [await open(`/?look=${look}`), await open(`/?look=${look}&empty`)];
      expect(served.said).toEqual([]);
      expect(alone.said).toEqual([]);
      expect(await drawn(served.page)).toEqual(await drawn(alone.page));
    },
  );

  test.each(styles)("wears %s, with its fonts and its icons", async (look) => {
    const { page } = await open(`/?look=${look}`);
    const worn = await page.evaluate(async () => {
      await document.fonts.ready;
      const paths = [...document.querySelectorAll('[data-livery="icon"] path')];
      return {
        fonts: [...document.fonts].filter(({ status }) => status === "loaded").length,
        failed: [...document.fonts].filter(({ status }) => status === "error").length,
        icons: paths.map((path) => path.getAttribute("d") ?? ""),
      };
    });
    expect(worn.fonts).toBeGreaterThan(0);
    expect(worn.failed).toBe(0);
    const { icons } = json(join(contents(`@openlinkos/livery-style-${look}`), "manifest.json"));
    const glyphs = JSON.stringify(icons.glyphs);
    expect(worn.icons.length).toBeGreaterThan(5);
    expect(worn.icons.filter((path) => !glyphs.includes(path))).toEqual([]);
  });
});
