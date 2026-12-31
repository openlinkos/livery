import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Compared } from "../cli/src/compare.ts";
import type { Gathered } from "../cli/src/gather.ts";
import type { Run } from "../cli/src/kept.ts";
import { progressText } from "../cli/src/progress.ts";
import { lendPlaywright, serveApp } from "./record/app.ts";
import { buildParts, parts, writeParts } from "./record/parts.ts";

const minutes = 60_000;
let root: string;
let app: Awaited<ReturnType<typeof serveApp>>;

/** The command as a project runs it, with the pages that it has loaded. */
const livery = (...words: string[]) => {
  app.asked.length = 0;
  return new Promise<{ code: number; words: string; asked: string[] }>((done) => {
    execFile(
      "node",
      [resolve("cli/bin/livery.js"), ...words, "--url", app.url],
      { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 },
      (error, stdout, stderr) =>
        done({
          code: error ? Number(error.code) : 0,
          words: stderr + stdout,
          asked: [...new Set(app.asked)].filter((one) => !/such|api/.test(one)).sort(),
        }),
    );
  });
};
const result = () =>
  JSON.parse(readFileSync(join(root, ".livery/out/compare.json"), "utf8")) as Compared & {
    run: Run;
  };
/** Every page that was opened, as often as it was. */
const pages = () => {
  const { gathered } = JSON.parse(readFileSync(join(root, ".livery/cache/after.json"), "utf8")) as {
    gathered: Gathered;
  };
  return gathered.places
    .filter((one) => one.kind === "page")
    .map((one) => `${one.address} ${one.width}`);
};
/** What was found, without who found it when. */
const found = () => {
  const { items, there, differences } = result();
  return { items, there, differences };
};

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "livery-again-"));
  writeParts(root);
  lendPlaywright(root);
  app = await serveApp(root);
  const made = await livery("record");
  expect(made.words).toContain("The record is made");
}, 8 * minutes);
afterAll(() => {
  app?.close();
  rmSync(root, { recursive: true, force: true });
});

const change = (path: string, from: string, to: string) => {
  const text = parts[path] ?? "";
  expect(text).toContain(from);
  return { [path]: text.replace(from, to) };
};
/** The page of the tides without the height. */
const without = change("src/pages/tides.js", 'one.height + " cm"', '""');

describe("a comparison after a change of some files", () => {
  it(
    "opens everything the first time",
    async () => {
      const { code, words } = await livery("compare");
      expect(words).toContain("The last complete one took");
      expect(code, words).toBe(0);
      expect(result().run).toMatchObject({ over: [], waiting: [] });
      expect(result().run.opened).toEqual(["/", "/boats", "/boats/:one", "/crew", "/tides"]);
      expect(pages()).toEqual([...new Set(pages())]);
    },
    4 * minutes,
  );

  it(
    "opens only the pages on which the changed file runs, and says so",
    async () => {
      writeParts(root, without);
      const { code, words } = await livery("compare");
      expect(code, words).toBe(1);
      expect(words).toContain("Opened now: 1 of 5 kinds of pages: /tides.");
      // Nothing is there twice, the earlier state beside the one of now.
      expect(pages()).toEqual([...new Set(pages())]);
      expect(words).toContain("  src/pages/tides.js: /tides");
      expect(words).toMatch(
        /Not opened now: 4 kinds of pages\. What is said of them was seen at .* or later, and the source has changed since for all of them\./,
      );
      expect(words).toMatch(/height.* It was on \/tides/);
      const some = found();
      const all = await livery("compare", "--again");
      expect(all.words).not.toContain("Not opened now");
      expect(all.code).toBe(1);
      expect(some).toEqual(found());
    },
    4 * minutes,
  );

  it(
    "never ends well while a page was not opened since the source has changed",
    async () => {
      writeParts(root);
      const { code, words, asked } = await livery("compare");
      expect(words).toContain("Opened now: 1 of 5 kinds of pages: /tides.");
      // The flows are gone through each time, and none of them comes to the second boat.
      expect(asked).toContain("/tides");
      expect(asked).not.toContain("/boats/b-101");
      expect(result().items).toEqual([]);
      expect(code).toBe(2);
      expect(words).toContain("4 kinds of pages were not opened since the source has changed");
      expect(words.trim().split("\n").at(-1)).toContain("compare --again");
      // The same again opens nothing, and does not say that it did.
      const same = await livery("compare");
      expect(same.words).toContain("No page was opened now. No file has changed since");
      expect(same.asked).not.toContain("/tides");
      expect(same.code).toBe(2);
      const all = await livery("compare", "--again");
      expect(all.code, all.words).toBe(0);
      const kept = await livery("compare");
      expect(kept.words).toContain("No page was opened now. No file has changed since");
      expect(kept.code).toBe(0);
    },
    6 * minutes,
  );

  it(
    "says nothing of the product when somebody stops it, and keeps what was known",
    async () => {
      const kept = () => readFileSync(join(root, ".livery/cache/after.json"), "utf8");
      const [known, report] = [kept(), JSON.stringify(result())];
      app.asked.length = 0;
      const stopped = await new Promise<{ code: number | null; words: string }>((done) => {
        const child = execFile(
          "node",
          [resolve("cli/bin/livery.js"), "compare", "--again", "--url", app.url],
          { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 },
          (_, stdout, stderr) => done({ code: child.exitCode, words: stderr + stdout }),
        );
        const timer = setInterval(() => {
          if (app.asked.length < 6) return;
          clearInterval(timer);
          child.kill("SIGTERM");
        }, 20);
      });
      expect(stopped.words).toContain("The browser was closed before every page was looked at.");
      expect(stopped.words).not.toContain("Wiring:");
      expect(stopped.code).toBe(2);
      expect(kept()).toBe(known);
      expect(JSON.stringify(result())).toBe(report);
    },
    4 * minutes,
  );

  it(
    "looks on every page for what a changed one has lost",
    async () => {
      // The remark moves from the page of a boat to the list, which had not shown it.
      writeParts(root, {
        ...change("src/pages/boat.js", '<dt>Remark</dt><dd>" + one.remark + "</dd>', ""),
      });
      const gone = await livery("compare");
      expect(gone.words).toContain("Opened now: 1 of 5 kinds of pages: /boats/:one.");
      const [lost] = result().items.filter((one) => /remark/.test(one.what));
      expect(lost).toMatchObject({ state: "gone" });
      writeParts(root, {
        ...change("src/pages/boat.js", '<dt>Remark</dt><dd>" + one.remark + "</dd>', ""),
        ...change("src/pages/boats.js", "one.port]", "one.port + one.remark]"),
      });
      const moved = await livery("compare");
      expect(moved.words).toContain("Opened now: 1 of 5 kinds of pages: /boats.");
      const [now] = result().items.filter((one) => /remark/.test(one.what));
      expect(now).toMatchObject({ state: "moved", now: ["/boats"] });
    },
    4 * minutes,
  );

  it(
    "opens the pages that somebody names, and says of which others a changed file is a part",
    async () => {
      writeParts(root, change("src/table.js", "class='table'", "class='table wide'"));
      const { words, code } = await livery("compare", "/tides");
      expect(words).toContain("Opened now: 1 of 5 kinds of pages: /tides.");
      expect(words).toContain("Of these a changed file has an effect on /boats and /boats/:one.");
      expect(code).toBe(2);
      // They stay to be opened, although no file has changed since.
      const rest = await livery("compare");
      expect(rest.words).toContain("Opened now: 2 of 5 kinds of pages: /boats and /boats/:one.");
      const unknown = await livery("compare", "/ropes");
      expect(unknown.words).toContain("/ropes is none of the pages that were compared");
    },
    4 * minutes,
  );

  it(
    "opens every page after a change of which nobody can tell where it is seen",
    async () => {
      writeParts(root, change("src/app.js", "\napp();", '\ndocument.title = "Harbour";\napp();'));
      const { words } = await livery("compare");
      expect(words).toContain(
        "Every page was opened again, because nobody can tell where src/app.js",
      );
      expect(result().run.over).toEqual([]);
      writeParts(root, { "package.json": JSON.stringify({ dependencies: { react: "19.2.1" } }) });
      const built = await livery("compare");
      expect(built.words).toContain("because package.json has changed");
    },
    4 * minutes,
  );
});

describe("something that the command cannot press", () => {
  it(
    "keeps the comparison open until somebody has opened it by hand and says so",
    async () => {
      // Something lies over the button, so no pointer gets to it.
      const covered =
        "<div style='position: relative'><button>Chart</button><i style='position: absolute; inset: 0'></i></div>";
      writeParts(root, change("src/pages/tides.js", "<h1>Tides</h1>", `<h1>Tides</h1>${covered}`));
      const first = await livery("compare", "--again");
      expect(first.code, first.words).toBe(2);
      expect(first.words).toContain('/tides, after "Chart" (');
      const last = first.words.trim().split("\n").at(-1) ?? "";
      expect(last).toMatch(
        /^ {2}node \.livery\/livery\.mjs compare --found o\w+ --why "\/tides: .+"$/,
      );
      const id = last.split(" ").find((one) => /^o\w+$/.test(one)) ?? "";

      const answered = await livery(
        "compare",
        "--found",
        id,
        "--why",
        "/tides: it opens the same chart",
      );
      expect(answered.code, answered.words).toBe(0);
      expect(answered.words).toContain("because this command could not open it: 1.");
      expect(answered.words).toContain("Everything has an answer.");
      expect(answered.words).not.toContain('after "Chart"');

      // It is not asked again, also when every page is opened once more.
      const again = await livery("compare", "--again");
      expect(again.code, again.words).toBe(0);
      expect(again.words).toContain("Everything has an answer.");

      const dropped = await livery("compare", "--drop", id, "--why", "Nobody has used the chart");
      expect(dropped.code, dropped.words).toBe(0);
      expect(readFileSync(join(root, ".livery/dropped.json"), "utf8")).toContain(
        'What is there after \\"Chart\\"',
      );
    },
    6 * minutes,
  );
});

describe("a comparison of an application that was built", () => {
  it(
    "knows by the source map which file runs where, and does not take an old build for one of now",
    async () => {
      const before = app;
      writeParts(root);
      await buildParts(root);
      app = await serveApp(root, "/dist/app.js");
      try {
        const all = await livery("compare");
        expect(result().run.opened, all.words).toHaveLength(5);
        writeParts(root, change("src/pages/tides.js", "<h1>Tides", "<h1>High water"));
        const old = await livery("compare");
        expect(old.code).toBe(2);
        expect(old.words).toContain(
          "The application was built from another state of the source: src/pages/tides.js",
        );
        await buildParts(root);
        const { words } = await livery("compare");
        expect(words).toContain("Opened now: 1 of 5 kinds of pages: /tides.");
      } finally {
        app.close();
        app = before;
      }
    },
    4 * minutes,
  );
});

describe("how far the work is", () => {
  const state = { what: "Pages", done: 40, waiting: 80, ms: 4 * minutes };

  it("says how long it takes from here", () => {
    expect(progressText(state)).toBe(
      "  Pages: 40 done, 80 more are known, after 4 min 0 s. At this pace about 8 min more for these.",
    );
    expect(progressText({ ...state, after: 12 * minutes })).toMatch(
      /these, and about 12 min for the parts after it, by the last time\.$/,
    );
  });

  it("promises nothing while too little is done", () => {
    expect(progressText({ ...state, done: 0 })).toBe(
      "  Pages: 0 done, 80 more are known, after 4 min 0 s.",
    );
  });
});
