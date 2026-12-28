import { expect, it } from "vitest";
import { openBrowser } from "../cli/src/browser.ts";
import { explore } from "../cli/src/explore.ts";
import { documentOf } from "./check/pages.ts";
import { served } from "./check/served.ts";

it("opens the same states in the same order, whichever page answers first", async () => {
  const addresses = ["/", "/boats", "/crates/1", "/crates/2", "/crates/3", "/yard"];
  const show = (words: string) =>
    `const it = document.querySelector("dialog"); it.textContent = "${words}"; it.showModal()`;
  const pageAt = (path: string) =>
    documentOf({
      name: path,
      body: `<p>This is ${path}</p>
        <button onclick='${show("What it weighs")}'>Weight</button>
        <button onclick='${show(`Who moved ${path}`)}'>Who</button>
        <dialog aria-label="More"></dialog>`,
    }).replace(
      "<main",
      `<nav>${addresses.map((one) => `<a href="${one}">${one}</a>`).join(" ")}
        <button onclick='${show("Everything there is")}'>All</button></nav><main`,
    );
  const browser = await openBrowser(process.cwd());
  /** The names of what is looked at when the pages answer after these times. */
  const stopsOf = (waits: number[]) =>
    served(
      (path) =>
        new Promise<string>((done) =>
          setTimeout(() => done(pageAt(path)), waits[addresses.indexOf(path)] ?? 0),
        ),
      async (url) => {
        const stops: { name: string; order: number }[] = [];
        const { notLooked, opened } = await explore({
          browser,
          url,
          routes: [],
          look: async ({ name, order }) => void stops.push({ name, order }),
        });
        expect(notLooked).toEqual([]);
        const names = stops.sort((one, other) => one.order - other.order).map((one) => one.name);
        expect(opened).toEqual(names);
        return names;
      },
    );
  try {
    const first = await stopsOf([0, 0, 300, 600, 900, 1200]);
    expect(first).toContain('/, after "All"');
    expect(first.filter((one) => one.endsWith('"All"'))).toHaveLength(1);
    expect(await stopsOf([0, 1200, 900, 600, 300, 0])).toEqual(first);
    expect(await stopsOf([900, 0, 0, 0, 0, 0])).toEqual(first);
  } finally {
    await browser.close();
  }
}, 90_000);
