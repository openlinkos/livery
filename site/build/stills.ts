import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { minifySync, type Plugin, type Rolldown } from "vite";
import { origin } from "../plugins/documents.ts";
import type * as Server from "../src/delivery/server.tsx";
import { codeOf } from "./code.ts";
import { listOf } from "./llms.ts";
import { markdownOf } from "./markdown.ts";
import { pack } from "./pack.ts";
import { addressOf, onlyFor, writtenIn } from "./sheets.ts";

/** The languages of the site. The server chooses between them, see `server/nginx.conf`. */
const languages = ["en", "zh-CN"] as const;

const site = fileURLToPath(new URL("..", import.meta.url));

declare global {
  /** The page that is being rendered, for its own modules. */
  var liveryStill: { readonly modules: Set<string>; readonly isEmbedded: boolean } | undefined;
}

/** Where the build notes the modules that are fetched when somebody needs them. */
const fetchedFile = "fetched.json";

/** Lets each module say that a page needs it, so that the page can name the files it is made of. */
export function used(): Plugin {
  return {
    name: "used",
    applyToEnvironment: ({ name }) => name === "ssr",
    transform: {
      order: "post",
      filter: { id: { exclude: /^\0|node_modules/ } },
      handler: (code, id) => ({
        code: `${code}\n;globalThis.liveryStill?.modules.add(${JSON.stringify(id)});`,
        map: null,
      }),
    },
    // What is imported in the usual way comes with the file that imports it. And of a module that only
    // hands others on, the server reads all of them, while the bundler leaves out what nobody asks for.
    generateBundle() {
      const fetched = [...this.getModuleIds()].filter(
        (id) => (this.getModuleInfo(id)?.dynamicImporters.length ?? 0) > 0,
      );
      this.emitFile({ type: "asset", fileName: fetchedFile, source: JSON.stringify(fetched) });
    },
  };
}

type Output = Rolldown.RolldownOutput["output"];

const sourceOf = (output: Output, is: (file: Rolldown.OutputAsset) => boolean, what: string) => {
  const [found, ...more] = output.filter((file) => file.type === "asset").filter(is);
  if (!found || more.length > 0) throw new Error(`the build has to have one ${what}`);
  return String(found.source);
};

/** The files of the application, and which of them a page needs. */
function scriptsOf(client: Output) {
  const chunks = client.filter((file) => file.type === "chunk");
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const byModule = new Map(
    chunks.flatMap((chunk) =>
      Object.keys(chunk.modules).map((id) => [id, chunk.fileName] as const),
    ),
  );
  /** The file that a module of the site is in. */
  const entry = (module: string) => {
    const name = byModule.get(join(site, module));
    if (!name) throw new Error(`the build has no script for ${module}`);
    return name;
  };
  /** The files that have these modules, and what those need, the lowest first. */
  const needed = (first: string, modules: Iterable<string>) => {
    const found = new Set<string>();
    const add = (name: string) => {
      const chunk = byName.get(name);
      if (!chunk || found.has(name)) return;
      for (const next of chunk.imports) add(next);
      found.add(name);
    };
    add(first);
    for (const module of modules) {
      const name = byModule.get(module);
      if (name) add(name);
    }
    return [...found];
  };
  return { entry, needed };
}

interface Page extends Server.Still {
  readonly path: string;
  /** It stands in another page, and is there a second time for that. */
  readonly isEmbedded: boolean;
  readonly language: (typeof languages)[number];
  readonly modules: readonly string[];
}

/** Renders every page that the site has, and every one that these have a link to. */
async function render(server: Output) {
  const [program] = server;
  const script = new vm.Script(`(function (require, module, exports) {${program.code}\n})`, {
    filename: join(site, program.fileName),
  });
  const require = createRequire(join(site, "package.json"));
  /** The site as somebody finds it who opens it anew, so that no page leaves anything to the next. */
  const open = (): typeof Server => {
    const module = { exports: {} as typeof Server };
    script.runInThisContext()(require, module, module.exports);
    return module.exports;
  };
  const { seeds, isPage, ...about } = open();
  const fetched = new Set<string>(
    JSON.parse(sourceOf(server, ({ fileName }) => fileName === fetchedFile, "list of modules")),
  );
  const pages: Page[] = [];
  const addresses = new Set(seeds);
  // The set grows while it is walked through.
  for (const address of addresses) {
    const isEmbedded = address.startsWith("/still/");
    const path = isEmbedded ? address.slice("/still".length) : address;
    for (const language of languages) {
      const modules = new Set<string>();
      globalThis.liveryStill = { modules, isEmbedded };
      const made = await open()
        .still(path, language)
        .catch((error) => {
          throw new Error(`${path} cannot be rendered in ${language}`, { cause: error });
        });
      pages.push({
        ...made,
        path,
        isEmbedded,
        language,
        modules: [...modules].filter((id) => fetched.has(id)),
      });
      for (const [, tag, to = ""] of made.html.matchAll(
        /<(a|iframe) [^>]*?(?:href|src)="(\/[^"#?]*)/g,
      )) {
        if (tag === "iframe" || isPage(to)) addresses.add(to);
      }
    }
  }
  globalThis.liveryStill = undefined;
  return { ...about, pages, isPage, reading: await open().reading() };
}

/** The script that runs before the first picture. Every page has it, so it is as short as it can be. */
const script = minifySync(
  "first.js",
  readFileSync(join(site, "src/delivery/first.js"), "utf8"),
).code.trim();

/** The policy of the server allows the one script that stands in the HTML, by what is in it. */
function checkPolicy(): void {
  const hash = `'sha256-${createHash("sha256").update(script).digest("base64")}'`;
  if (readFileSync(join(site, "server/nginx.conf"), "utf8").includes(hash)) return;
  throw new Error(`src/delivery/first.js has changed: server/nginx.conf has to allow ${hash}`);
}

const attribute = (words: string) =>
  words.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const data = (value: unknown) => JSON.stringify(value).replaceAll("<", "\\u003c");

/** A page as Markdown. That of a screen is its code. */
function textOf({ kind, html, path, title, shows, language }: Page, isPage: Server.IsPage): string {
  if (kind !== "screen") return markdownOf(html, isPage);
  const [, , set = "", screen = ""] = path.split("/");
  const [see, about] =
    language === "en"
      ? ["See it", "What the page is made of, and last what this screen gives it."]
      : ["打开看看", "这个页面的代码，最后一个文件是这一屏交给它的数据和状态。"];
  return [
    `# ${title.replace(/ · Livery$/, "")}`,
    shows,
    `${see}: ${origin}${path}`,
    about,
    ...codeOf(set, screen).map(({ file, code }) => `## ${file}\n\n\`\`\`tsx\n${code}\n\`\`\``),
  ]
    .join("\n\n")
    .concat("\n");
}

export interface Made {
  readonly client: Output;
  readonly server: Output;
  readonly dist: string;
}

/**
 * Writes every page of the site as HTML, in both languages, and the sheets that it wears. A page is
 * there before any script is, and the application takes it over when it has loaded.
 */
export async function writeStills({ client, server, dist }: Made): Promise<void> {
  checkPolicy();
  const { pages, build, styles, fonts, neutral, isPage, reading } = await render(server);
  const { entry, needed } = scriptsOf(client);

  const isOwn = ({ originalFileNames }: Rolldown.OutputAsset) =>
    originalFileNames.includes("style.css");
  const own = sourceOf(client, isOwn, "sheet");
  const sheet = (address: string) =>
    sourceOf(server, ({ fileName }) => `/${fileName}` === address, `sheet at ${address}`);

  const files = new Map<string, string>();
  const write = (name: string, source: string) => {
    const address = addressOf(name, source);
    files.set(address, source);
    return address;
  };
  const bodies = pages.map(({ html }) => html.replace(/ style="([^"]*)"/g, ' data-style="$1"'));
  const styleOf = (name: string) => (name in styles ? sheet(styles[name] ?? "") : "");
  const looks = Object.fromEntries(
    [neutral, ...Object.keys(styles).filter((name) => name !== neutral)].map((name) => [
      name,
      write(name, own + styleOf(name) + writtenIn(bodies)),
    ]),
  ) as Readonly<Record<string, string>>;

  // A page needs little of its sheet for its HTML, and gets that first. A screen is the product and
  // needs most of it, so it waits for all, once. Pages of one kind share theirs, except where each of
  // them shows something else: the page of a button does not wait for the rules of a table.
  const kindOf = ({ kind, look, path }: Page) => {
    if (kind === "screen") return undefined;
    const isApart = kind === "component" || kind === "foundation";
    return [kind, ...(isApart ? [path.split("/").at(-1)] : []), look].join("-");
  };
  const firsts = new Map(
    [...new Set(pages.map(kindOf))].flatMap((kind) => {
      const those = pages.flatMap((page, index) => (kindOf(page) === kind ? [index] : []));
      const [first = 0] = those;
      if (kind === undefined) return [];
      const written = those.map((index) => bodies[index] ?? "");
      const whole = own + styleOf(pages[first]?.look ?? "");
      return [[kind, write(`first-${kind}`, onlyFor(written, whole))]];
    }),
  );

  const template = sourceOf(client, ({ fileName }) => fileName === "index.html", "index.html")
    .replace(/ *<script type="module".*<\/script>\n/g, "")
    .replace(/ *<link rel="(modulepreload|stylesheet)".*>\n/g, "");
  const main = entry("src/main.ts");
  const asleep = entry("src/delivery/asleep.ts");

  /** The whole document of a page. One that stands in another page sleeps, see delivery/asleep.ts. */
  function documentOf(page: Page, index: number) {
    const { path, isEmbedded, language, title, modules, look, isOwn } = page;
    const body = bodies[index] ?? "";
    const first = firsts.get(kindOf(page) ?? "");
    const about = [
      'name="looks"',
      `data-usual="${look}"`,
      ...(isOwn ? ["data-own"] : []),
      `data-fonts="${attribute(JSON.stringify(fonts))}"`,
      `content="${attribute(JSON.stringify(looks))}"`,
    ];
    const head = [
      `<meta ${about.join(" ")}>`,
      `<script>${script}</script>`,
      `<link rel="stylesheet" href="${first ?? looks[look]}" data-look="${first ? "first" : look}">`,
      ...(isEmbedded
        ? [`<script type="module" src="/${asleep}" data-wakes="/${main}"></script>`]
        : [
            // Not before the sheet and the fonts, which the first picture needs.
            ...needed(main, modules)
              .filter((name) => name !== main)
              .map((name) => `<link rel="modulepreload" fetchpriority="low" href="/${name}">`),
            `<script type="module" fetchpriority="low" src="/${main}"></script>`,
          ]),
    ].join("\n    ");
    return template
      .replace(/<html[^>]*>/, `<html lang="${language}" data-look="${look}">`)
      .replace(/<title>.*<\/title>/, () => `<title>${attribute(title)}</title>\n    ${head}`)
      .replace('<div id="root"></div>', () =>
        [
          `<div id="root" data-still="${path}">${body}</div>`,
          `<script type="application/json" id="build">${data(build)}</script>`,
        ].join("\n    "),
      );
  }

  for (const [index, page] of pages.entries()) {
    const folder = `/${page.language}${page.isEmbedded ? "/still" : ""}`;
    const file = `${folder}${page.path === "/" ? "/index" : page.path}.html`;
    files.set(file, documentOf(page, index));
    // The same as text, unless it is a document that is there as it was written.
    if (page.isEmbedded || /^(lost|component|spec|agents)$/.test(page.kind)) continue;
    files.set(file.replace(/\.html$/, ".md"), textOf(page, isPage));
  }
  files.set("/llms.txt", listOf(fileURLToPath(new URL("../..", import.meta.url)), reading));
  // The styles bring fonts of which only the server knows.
  for (const file of server) {
    if (file.type !== "asset" || !/\.woff2$/.test(file.fileName)) continue;
    await writeFile(join(dist, file.fileName), file.source);
  }
  await Promise.all(
    [...files].map(async ([name, text]) => {
      await mkdir(dirname(join(dist, name)), { recursive: true });
      await writeFile(join(dist, name), text);
    }),
  );
  // What the pages were made of.
  await rm(join(dist, "index.html"));
  await rm(join(dist, client.find((file) => file.type === "asset" && isOwn(file))?.fileName ?? ""));
  const texts = globSync("**/*.{css,html,js,json,md,svg}", { cwd: dist });
  await Promise.all(texts.map((name) => pack(join(dist, name))));
}
