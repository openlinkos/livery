// Reads the package as React's server components do: with the React of the server, and with nothing
// but names where a file says that it is for the browser.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

let inBrowser = 0;
registerHooks({
  load(url, context, next) {
    if (!url.startsWith("file:")) return next(url, context);
    const source = readFileSync(fileURLToPath(url), "utf8");
    if (!source.startsWith('"use client"')) return next(url, context);
    if (/^export \*/m.test(source)) throw new Error(`${url} exports what it does not name`);
    inBrowser++;
    const names = [...source.matchAll(/^export (?:function|const) (\w+)/gm)].map(
      ([, name]) => name,
    );
    const stubs = names.map((name) => `export const ${name} = Symbol.for("client ${name}");`);
    return { format: "module", shortCircuit: true, source: stubs.join("\n") };
  },
});
const livery = await import("@openlinkos/livery");
const range = livery.resolveTimeRange("PT1H", { now: "2026-03-01T08:00:00Z", timeZone: "UTC" });
console.log(JSON.stringify({ inBrowser, button: String(livery.Button), range }));
