import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import { build, createServer, type Manifest } from "vite";
import { handOut } from "./handout.ts";
import { serveSite } from "./serve.ts";

// React reads this when it is loaded, and the example application loads it.
process.env.NODE_ENV = "production";
const { picturesOf, takePictures } = await import("./pictures.ts");

/** Builds the site into dist: scripts and styles, the pictures, every page as HTML and as Markdown. */
const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
const write = (path: string, text: string) => {
  const file = join(dist, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  texts.push(file);
};
const texts: string[] = [];

await build({ root, logLevel: "warn" });
const manifest = JSON.parse(readFileSync(join(dist, ".vite/manifest.json"), "utf8")) as Manifest;
rmSync(join(dist, ".vite"), { recursive: true });

const client = manifest["src/client.tsx"];
if (!client) throw new Error("The build has no client.");
/** A chunk and all that it imports, in the order in which their styles apply. */
const chunksOf = (key: string, seen = new Set<string>()): Manifest[string][] => {
  const chunk = manifest[key];
  if (!chunk || seen.has(key)) return [];
  seen.add(key);
  return [...(chunk.imports ?? []).flatMap((one) => chunksOf(one, seen)), chunk];
};
/** The letters of most languages of Europe. A browser asks for the others when it meets one. */
const isFirstFont = (file: string) => /-latin-(?!ext)[^.]+\.woff2$/.test(file);
const addressesOf = (files: string[]) => [...new Set(files)].map((one) => `/${one}`);
const clients = chunksOf("src/client.tsx");
/**
 * The style sheet of the pages holds the first font. A page is drawn when its style sheet has come, so its first picture
 * has the real letters and nothing moves afterwards. As a file of its own the font also took the one connection that is
 * open, and the style sheet had to wait for another: three journeys to the server.
 */
const sheet = client.css?.[0];
const letters = client.assets?.find(isFirstFont);
if (!sheet || !letters) throw new Error("The build has no style sheet with a font.");
const packed = readFileSync(join(dist, letters)).toString("base64");
const styled = readFileSync(join(dist, sheet), "utf8").replace(
  `url(/${letters})`,
  `url(data:font/woff2;base64,${packed})`,
);
if (!styled.includes(packed)) throw new Error(`${sheet} does not load ${letters}.`);
rmSync(join(dist, sheet));
client.css = [`assets/client-${createHash("sha256").update(styled).digest("hex").slice(0, 8)}.css`];
writeFileSync(join(dist, client.css[0] ?? ""), styled);

const vite = await createServer({
  root,
  mode: "production",
  logLevel: "warn",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const { ids, manifestOf } = (await vite.ssrLoadModule(
  "/src/sources/styles.ts",
)) as typeof import("../src/sources/styles.ts");

const { wrongChanges } = (await vite.ssrLoadModule(
  "/src/sources/documents.ts",
)) as typeof import("../src/sources/documents.ts");
const wrong = wrongChanges(ids);
if (wrong.length > 0) {
  console.error(`The site was not built.\n${wrong.join("\n")}`);
  process.exit(1);
}

/** What the example application loads in a style, one file after the other. A page that runs it names all of them. */
const runs = Object.fromEntries(
  ids.map((id) => {
    const chunks = [
      ...chunksOf("view.html"),
      ...Object.keys(manifest)
        .filter((key) => key.includes(`styles/${id}/`) && manifest[key]?.isDynamicEntry)
        .flatMap((key) => chunksOf(key)),
    ];
    if (chunks.length < 2) throw new Error(`The build has no application in the style ${id}.`);
    const fonts = chunks.flatMap((one) => one.assets ?? []).filter(isFirstFont);
    return [id, addressesOf(chunks.flatMap((one) => [one.file, ...(one.css ?? [])]).concat(fonts))];
  }),
);
/** The page of the application names the files of its style as well, so that it asks for all of them at once. */
for (const [id, files] of Object.entries(runs)) {
  const page = readFileSync(join(dist, "view.html"), "utf8");
  const links = files.map((one) =>
    one.endsWith(".css")
      ? `<link rel="stylesheet" href="${one}">`
      : one.endsWith(".js")
        ? `<link rel="modulepreload" href="${one}">`
        : `<link rel="preload" href="${one}" as="font" type="font/woff2" crossorigin>`,
  );
  const has = (link: string) => page.includes(/"\/assets[^"]+"/.exec(link)?.[0] ?? link);
  write(
    `view/${id}.html`,
    page.replace("</head>", `${links.filter((one) => !has(one)).join("\n")}\n</head>`),
  );
}

const server = await serveSite();
try {
  await takePictures(server.origin, ids);
} catch (error) {
  // Whoever has no browser installed can still build the site and read it.
  if (process.env.CI || !String(error).includes("playwright install")) throw error;
  console.warn("No pictures: pnpm exec playwright install chromium");
} finally {
  await server.close();
}
const pictures = picturesOf();
for (const [address, file] of pictures.files) cpSync(file, join(dist, address));

const { render, fileOf, markdownOf, llmsOf, siteOf } = (await vite.ssrLoadModule(
  "/src/render.tsx",
)) as typeof import("../src/render.tsx");
const { images } = (await vite.ssrLoadModule(
  "/src/sources/images.ts",
)) as typeof import("../src/sources/images.ts");
for (const { to, file } of images.values()) cpSync(file, join(dist, to));
const own = addressesOf(clients.flatMap((one) => [one.file, ...(one.css ?? [])]));
const site = siteOf();
for (const [address, page] of site.pages) {
  const file = fileOf(address);
  const html = render(page, site, {
    script: `/${client.file}`,
    imports: addressesOf(clients.map((one) => one.file).filter((one) => one !== client.file)),
    styles: addressesOf(clients.flatMap((one) => one.css ?? [])),
    // What the page has loaded by itself is not brought ahead.
    runs: Object.fromEntries(
      Object.entries(runs).map(([id, files]) => [id, files.filter((one) => !own.includes(one))]),
    ),
    pictures: pictures.addresses,
  });
  write(`${file}.html`, html);
  if (page.type !== "lost") write(`${file}.md`, markdownOf(page, site));
}
for (const id of ids)
  if (site.pages.has(`/${id}`)) throw new Error(`/${id} is a page and the short page of a style.`);
write("llms.txt", handOut(dist, ids.map(manifestOf), llmsOf(site), write));
await vite.close();

const git = (...words: string[]) => execFileSync("git", words, { cwd: root, encoding: "utf8" });
write(
  "build.json",
  `${JSON.stringify({ sha: git("rev-parse", "HEAD").trim(), at: new Date().toISOString() })}\n`,
);

for (const { file, css = [] } of Object.values(manifest))
  for (const one of [file, ...css]) if (/\.(js|css)$/.test(one)) texts.push(join(dist, one));
texts.push(join(dist, "view.html"));
/** Packs each text as small as it gets, so that the server only has to send it. */
await Promise.all(
  [...new Set(texts)].map(async (file) => {
    const text = readFileSync(file);
    const params = {
      [constants.BROTLI_PARAM_SIZE_HINT]: text.length,
      [constants.BROTLI_PARAM_QUALITY]: /\.(html|md)$/.test(file) ? 9 : 11,
    };
    writeFileSync(`${file}.br`, await promisify(brotliCompress)(text, { params }));
    writeFileSync(`${file}.gz`, await promisify(gzip)(text, { level: 9 }));
  }),
);
console.log(`${site.pages.size} pages, ${pictures.files.size} pictures`);
