import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { lineNow } from "../cli/src/kept.ts";
import type { Entry, Report } from "../cli/src/report.ts";
import { lendPlaywright, serveApp } from "./record/app.ts";
import { buildParts, parts, writeParts } from "./record/parts.ts";

const minutes = 60_000;
let root: string;
let app: Awaited<ReturnType<typeof serveApp>>;

const project = (value: unknown) =>
  writeFileSync(join(root, ".livery/project.json"), JSON.stringify(value));
interface Ended {
  code: number;
  words: string;
  first: string;
  last: string;
  /** The addresses that it has loaded, and how many times it has loaded one. */
  asked: string[];
  opened: number;
}
/** The command as a project runs it, with the pages that it has loaded. */
const check = (...words: string[]) => {
  app.asked.length = 0;
  return new Promise<Ended>((done) => {
    execFile(
      "node",
      [resolve("cli/bin/livery.js"), "check", ...words, "--url", app.url],
      {
        cwd: root,
        encoding: "utf8",
        maxBuffer: 2 ** 26,
        env: { ...process.env, LIVERY_NO_UPDATE_CHECK: "1" },
      },
      (error, stdout, stderr) => {
        const lines = stdout.trim().split("\n");
        done({
          code: error ? Number(error.code) : 0,
          words: stderr + stdout,
          first: lines[0] ?? "",
          last: lines.at(-1) ?? "",
          opened: app.asked.length,
          // The first one only asks whether somebody answers.
          asked: [...new Set(app.asked.slice(1))].filter((one) => !/such/.test(one)).sort(),
        });
      },
    );
  });
};
const report = () =>
  JSON.parse(readFileSync(join(root, ".livery/out/check/report.json"), "utf8")) as Report;
/** What was found, without the number of its picture. */
const found = () => report().entries.map(({ picture: _, ...one }: Entry) => one);
const opened = () => readFileSync(join(root, ".livery/out/check/opened.txt"), "utf8").trim();

const cut = (words: string) =>
  `<p style='width: 60px; overflow: hidden; white-space: nowrap'>${words}</p>`;
/** The part with something that is cut off on its page. */
const wrong = (path: string, heading: string, words = "Twelve metres of rope") => {
  const text = parts[path] ?? "";
  expect(text).toContain(heading);
  return { [path]: text.replace(heading, `${heading}${cut(words)}`) };
};
/** Nothing on it is too small for a finger. */
const quay = {
  "src/pages/crew.js":
    'export const crew = () => "<h1>Crew</h1><p>Eight people</p>";\nexport const sign = () => {};\n',
};
const put = (changes: Record<string, string> = {}) => writeParts(root, { ...quay, ...changes });
const tides = wrong("src/pages/tides.js", "<h1>Tides</h1>");
const boats = wrong("src/pages/boats.js", "<h1>Boats</h1>", "Three crates of nails");

const words = ["Rope", "Sail", "Mast", "Keel", "Buoy"];
/** Each of the five leads to one more, which nobody knows before it was pressed. */
const crew = `export function crew() {
  return "<h1>Crew</h1>${cut("Twelve metres of rope")}${words.map((one, at) => `<p><button class='b${at}' style='min-height: 40px'>${one}</button></p>`).join("")}<section></section>";
}
export function sign() {
  const place = document.querySelector("section");
  for (const one of document.querySelectorAll("main button"))
    one.onclick = () => {
      place.innerHTML = "<button style='min-height: 40px'>More of " + one.textContent + "</button><p></p>";
      place.firstChild.onclick = () => (place.lastChild.textContent = "All of " + one.textContent);
    };
}\n`;
const crewInOrder = crew.replace(cut("Twelve metres of rope"), "");

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "livery-check-again-"));
  lendPlaywright(root);
  mkdirSync(join(root, ".livery"));
  symlinkSync(resolve("styles"), join(root, "styles"));
  writeFileSync(
    join(root, ".livery/lock.json"),
    JSON.stringify({
      livery: "",
      origin: "",
      style: "ledger",
      version: "",
      spec: 1,
      sha256: "",
      path: "styles/ledger",
      source: ["src"],
      replaces: [],
      files: {},
    }),
  );
  app = await serveApp(root);
});
afterAll(() => {
  app.close();
  rmSync(root, { recursive: true, force: true });
});

describe("a check after a change of some files", () => {
  it(
    "opens everything the first time, and says how to go on",
    async () => {
      put({ ...tides, ...boats });
      const { code, words, first, last } = await check();
      expect(code, words).toBe(1);
      expect(first).toMatch(/^1 error\. Looked at the source, 6 pages and 0 states/);
      expect(words).not.toContain("Not opened now");
      expect(report().run).toMatchObject({ over: [], kinds: 5 });
      expect(found()).toMatchObject([{ rule: "truncated", pages: ["/boats", "/tides"] }]);
      expect(words).toContain("Not finished: 1 error is open. Correct it, build again");
      expect(last).toBe(`  \`node .livery/livery.mjs check --url ${app.url}\``);
    },
    2 * minutes,
  );

  it(
    "opens only the pages on which the changed file runs, and says so",
    async () => {
      put(boats);
      const { code, words, asked } = await check();
      expect(asked).toEqual(["/tides"]);
      expect(words).toContain("Opened now: 1 of 5 kinds of pages: /tides.");
      expect(words).toContain("  src/pages/tides.js: /tides");
      expect(words).toMatch(/Not opened now: 4 kinds of pages\. What is said of them was seen at /);
      expect(code).toBe(1);
      // What was found on the others is still there, and what was corrected is not.
      expect(found()).toMatchObject([{ on: "/boats", pages: ["/boats"] }]);
      const [some, pages] = [found(), opened()];
      expect((await check("--again")).words).not.toContain("Not opened now");
      expect(some).toEqual(found());
      expect(pages).toEqual(opened());
    },
    3 * minutes,
  );

  it(
    "lets the next page speak for a cause when the first one is in order",
    async () => {
      put({ ...tides, ...boats });
      await check();
      expect(found()).toMatchObject([{ on: "/boats", pages: ["/boats", "/tides"] }]);
      put(tides);
      expect((await check()).asked).toEqual(["/boats"]);
      const [entry] = report().entries;
      expect(entry).toMatchObject({ on: "/tides", pages: ["/tides"] });
      expect(entry?.element).toContain("Twelve metres");
      // The picture showed the other page.
      expect(entry).not.toHaveProperty("picture");
    },
    3 * minutes,
  );

  it(
    "never ends well while a page was not opened since the source has changed",
    async () => {
      put();
      const { code, words, first, last, asked } = await check();
      expect(asked).toEqual(["/tides"]);
      expect(report().entries).toEqual([]);
      expect(code).toBe(2);
      expect(first).toMatch(/^Nothing found where it was looked/);
      expect(words).toContain("4 kinds of pages were not opened since the source has changed");
      expect(last).toBe(`  \`node .livery/livery.mjs check --again --url ${app.url}\``);
      const same = await check();
      expect(same.words).toContain("No page was opened now. No file has changed since");
      expect(same.asked).toEqual([]);
      expect(same.code).toBe(2);
      const all = await check("--again");
      expect(all.asked).toEqual(
        expect.arrayContaining(["/", "/boats", "/boats/b-100", "/crew", "/tides"]),
      );
      expect(all.code, all.words).toBe(0);
      expect(all.first).toMatch(/^No errors\./);
      expect(await check()).toMatchObject({ code: 0, asked: [] });
    },
    4 * minutes,
  );

  it(
    "opens nothing for an exception, and everything for a page that is left out",
    async () => {
      put(tides);
      expect((await check()).code).toBe(1);
      const exceptions = [{ rule: "truncated", where: "/tides", reason: "It is cut on purpose." }];
      project({ exceptions });
      const { asked, first } = await check();
      expect(asked).toEqual([]);
      expect(first).toContain("1 excepted with a reason");
      project({ exceptions, skip: ["/crew"] });
      const less = await check();
      expect(less.asked).toEqual(expect.arrayContaining(["/", "/boats", "/tides"]));
      expect(less.asked).not.toContain("/crew");
      project({});
    },
    4 * minutes,
  );

  it(
    "opens a page once more on which something went wrong, although no file has changed",
    async () => {
      const path = "src/pages/start.js";
      put({ [path]: 'export function start() { throw new Error("Low water"); }\n' });
      expect((await check("--again")).words).toContain("Low water");
      expect(await check()).toMatchObject({ asked: ["/"], code: 1 });
      put();
      expect(await check()).toMatchObject({ asked: ["/"], code: 2 });
      expect(report().entries).toEqual([]);
    },
    3 * minutes,
  );
});

describe("a check that did not open every state", () => {
  const all = () => `\`node .livery/livery.mjs check --most all --url ${app.url}\``;

  it(
    "says so before it says how many errors there are, and names the command that opens all",
    async () => {
      put({ "src/pages/crew.js": crew });
      const { code, words, first, last } = await check("--again", "--most", "2");
      expect(first).toMatch(
        /^Not complete: \d states were opened, and \d more are known that were not\. The number of errors is that of the opened ones alone\. This opens all: /,
      );
      expect(first).toContain(all());
      expect(first.indexOf("Not complete")).toBeLessThan(first.indexOf("1 error."));
      expect(first).not.toContain("not looked at");
      expect(code).toBe(1);
      expect(words.trim().split("\n").at(-2)).toBe(`  ${all()}`);
      expect(last).toContain("in the background");
      // With each of the two states comes the view of a phone.
      const { opened: many = 0, left = 0 } = report().states ?? {};
      expect(many).toBeLessThanOrEqual(4);
      expect(left).toBeGreaterThan(0);
      const said = `${many} states were opened, and ${left} more are known that were not.`;
      expect(first).toContain(`Not complete: ${said}`);
      expect(words).toContain(`Not finished: ${said}`);
    },
    2 * minutes,
  );

  it(
    "does not end well without an error either",
    async () => {
      put({ "src/pages/crew.js": crewInOrder });
      const { code, words, first } = await check();
      // As many as the last time, and only on the page that has changed.
      expect(words).toContain("Opened now: 1 of 5 kinds of pages: /crew.");
      expect(first).toMatch(
        /^Not complete: \d states .* Whether the others have errors is not known\./,
      );
      expect(code).toBe(2);
      expect(words).not.toContain("No errors");
    },
    2 * minutes,
  );

  it(
    "opens all with that command, also what nobody knew of, and keeps to it",
    async () => {
      const whole = await check("--most", "all");
      expect(whole.words).toContain("because more states are opened than the last time");
      expect(whole.code, whole.words).toBe(0);
      expect(whole.first).toMatch(/^No errors\./);
      const { opened: many, left } = report().states ?? {};
      expect(left).toBe(0);
      expect(many).toBeGreaterThanOrEqual(10);
      put({ "src/pages/crew.js": crew });
      const { words, first, last } = await check();
      expect(words).toContain("Opened now: 1 of 5 kinds of pages: /crew.");
      expect(first).not.toContain("Not complete");
      expect(report().states).toEqual({ opened: many, left: 0 });
      expect(last).toBe(`  ${all()}`);
    },
    3 * minutes,
  );

  it("takes no word for a number that is none", async () => {
    const { code, words } = await check("--most", "many");
    expect(code).toBe(2);
    expect(words).toContain('--most takes a number or "all", and not "many"');
  });
});

describe("a check of an application that was built", () => {
  it(
    "does not take an old build for one of now",
    async () => {
      const before = app;
      put({ "src/pages/crew.js": crewInOrder });
      await buildParts(root);
      app = await serveApp(root, "/dist/app.js");
      try {
        const whole = await check();
        expect(whole.code).toBe(0);
        put({ ...tides, "src/pages/crew.js": crewInOrder });
        const old = await check();
        expect(old.code).toBe(2);
        expect(old.words).toContain(
          "The application was built from another state of the source: src/pages/tides.js",
        );
        expect(old.words).toContain("Build it again, then: node .livery/livery.mjs check");
        // It does not go through all pages to say that.
        const all = await check("--again");
        expect(all.words).toContain("The application was built from another state of the source");
        expect(all.opened).toBeLessThan(whole.opened / 2);
        await buildParts(root);
        const { words, code } = await check();
        expect(words).toContain("Opened now: 1 of 5 kinds of pages: /tides.");
        expect(code).toBe(1);
      } finally {
        app.close();
        app = before;
      }
    },
    3 * minutes,
  );
});

describe("the line at which something stands after a change", () => {
  const before = "a\nb\nc\nd\ne";

  it("moves with what was put before it", () => {
    expect(lineNow(before, "a\nnew\nnew\nb\nc\nd\ne", 1)).toBe(1);
    expect(lineNow(before, "a\nnew\nnew\nb\nc\nd\ne", 4)).toBe(6);
    expect(lineNow(before, "b\nc\nd\ne", 5)).toBe(4);
  });

  it("is that of the same words between two changes", () => {
    expect(lineNow(before, "x\ny\nb\nc\nd\nz", 3)).toBe(4);
    expect(lineNow(before, "x\nz", 3)).toBe(2);
  });
});
