import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Bundle, bundleAt } from "../cli/src/bundle.ts";
import { writeParts } from "./record/parts.ts";

let root: string;
let bundle: Bundle;
let text: string;
const fileOf = (one: string) => /src\/.*$/.exec(one)?.[0];

const built = async (name: string, minify: boolean) => {
  await build({
    root,
    configFile: false,
    logLevel: "silent",
    resolve: { alias: { "/src": join(root, "src") } },
    build: {
      sourcemap: true,
      minify,
      emptyOutDir: false,
      rollupOptions: {
        input: join(root, "src/app.js"),
        output: { entryFileNames: name },
      },
    },
  });
  return readFileSync(join(root, "dist", name), "utf8");
};

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "livery-bundle-"));
  writeParts(root);
  text = await built("app.js", false);
  const map = JSON.parse(readFileSync(join(root, "dist/app.js.map"), "utf8"));
  bundle = new Bundle(text, map, fileOf);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

/** The function that holds these words, from the "function" before them to where its brackets close. */
const around = (words: string, count = 1) => {
  const at = text.indexOf(words);
  expect(at).toBeGreaterThan(0);
  const startOffset = text.lastIndexOf("function", at);
  let depth = 0;
  let endOffset = text.indexOf("{", startOffset);
  do {
    if (text[endOffset] === "{") depth++;
    if (text[endOffset] === "}") depth--;
    endOffset++;
  } while (depth > 0);
  return { ranges: [{ startOffset, endOffset, count }] };
};
const whole = () => ({ ranges: [{ startOffset: 0, endOffset: text.length, count: 1 }] });

it("knows from which files a script was built", () => {
  expect(bundle.files).toEqual(
    expect.arrayContaining(["src/app.js", "src/table.js", "src/pages/tides.js"]),
  );
  expect(bundle.texts.get("src/table.js")).toContain("export function table");
});

it("says of which files a function ran", () => {
  // What is done once when the script is loaded says nothing of a page.
  expect([...bundle.ranIn([whole()])]).toEqual([]);
  expect([...bundle.ranIn([whole(), around("Tides</h1>")])]).toEqual(["src/pages/tides.js"]);
  expect([...bundle.ranIn([whole(), around("Tides</h1>", 0), around("Boats</h1>")])]).toEqual([
    "src/pages/boats.js",
  ]);
});

it("takes no script that was made smaller, because its functions stand where they are called", async () => {
  await built("small.js", true);
  const server = createServer((request, response) =>
    response.end(readFileSync(join(root, "dist", request.url ?? ""))),
  );
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    expect((await bundleAt(`${at}/app.js`, fileOf))?.files).toEqual(bundle.files);
    expect(await bundleAt(`${at}/small.js`, fileOf)).toBeUndefined();
  } finally {
    server.close();
  }
});
