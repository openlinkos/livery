import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Item } from "../cli/src/compare.ts";
import type { Recorded } from "../cli/src/summary.ts";
import { lendPlaywright } from "./record/app.ts";
import { most, otherCrates, type Serving, serveApp, writeApp } from "./traces/app.ts";

const minutes = 60_000;
let root: string;
let app: Serving;

/** The command as a project runs it. The application is served by this process, so nothing here may wait for it. */
const livery = (...words: string[]) =>
  new Promise<{ code: number; words: string; early: string }>((done) => {
    execFile(
      "node",
      [resolve("cli/bin/livery.js"), ...words, "--url", app.url],
      { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 },
      (error, stdout, stderr) =>
        done({ code: error ? Number(error.code) : 0, words: stdout, early: stderr }),
    );
  });
const compared = () =>
  JSON.parse(readFileSync(join(root, ".livery/out/compare.json"), "utf8")) as {
    items: Item[];
    behind: { isOther: boolean; moving?: { paths: string[]; isGiven: boolean } };
  };
const open = () =>
  compared()
    .items.filter((one) => one.state !== "moved")
    .map((one) => one.what)
    .sort();
/** Nothing that was in a list before the first run is on its first page any more. */
const comeAgain = () => {
  for (let runs = 0; runs < most.sessions; runs++) app.visit(most.visits / most.sessions);
};

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-traces-"));
  writeApp(root);
  lendPlaywright(root);
});
afterAll(() => {
  app?.close();
  rmSync(root, { recursive: true, force: true });
});

const firsts = () => join(root, ".livery/cache/lists.json");
const asThen =
  "2 addresses give other records whenever somebody opens the application, as these commands do: /api/sessions and /api/visits.";

describe("a comparison with an application that writes down who signs in and which pages they open", () => {
  it(
    "is prepared by the record, which keeps what these lists had at first",
    async () => {
      app = await serveApp(root);
      const before = app.data.visits.length;
      const { words } = await livery("record");
      expect(words).toContain("The record is made");
      // Everything that was there at first is still on its page when the record ends.
      expect(app.data.visits.length - before).toBeGreaterThan(20);
      expect(app.data.visits.length).toBeLessThan(most.visits);
      expect(words).toContain(asThen);
      const { record } = JSON.parse(
        readFileSync(join(root, ".livery/record/record.json"), "utf8"),
      ) as { record: Recorded };
      expect(record.data?.moving?.paths).toEqual(["api/sessions", "api/visits"]);
      // The answers themselves do not get into the file that goes into Git.
      expect(JSON.stringify(record.data)).not.toContain("Olaf");
      const kept = readFileSync(firsts(), "utf8");
      expect(kept).toContain("Olaf");
      expect(kept).not.toContain("South crate");
    },
    4 * minutes,
  );

  it(
    "takes a flow that begins at a record which has left its list since",
    async () => {
      comeAgain();
      const path = join(root, ".livery/record/flows.json");
      const file = JSON.parse(readFileSync(path, "utf8")) as { flows: unknown[] };
      file.flows.push({
        goal: "Read why a tablet was locked",
        start: "/sessions",
        steps: ["Note: Lost the phone"],
        end: { at: "/notes/:one", reads: ["Lost the phone"] },
      });
      writeFileSync(path, JSON.stringify(file));
      const { words, code } = await livery("record");
      expect(words).toContain('Added to it: "Read why a tablet was locked"');
      expect(code, words).toBe(0);
    },
    4 * minutes,
  );

  it(
    "asks about nothing when only its own visits have changed the lists",
    async () => {
      writeApp(root, { isNew: true });
      const { words, code } = await livery("compare");
      expect(open(), words).toEqual([]);
      expect(code, words).toBe(0);
      expect(words).toContain(
        `${asThen} The pages were given the records that were there when the record was made.`,
      );
      expect(words).not.toContain("not that of the record");
    },
    4 * minutes,
  );

  it(
    "still calls lost what the page of such a list shows no more",
    async () => {
      writeApp(root, { isNew: true, lost: ["reason", "filter", "file"] });
      const { words, code } = await livery("compare");
      expect(code).toBe(1);
      expect(open(), words).toEqual([
        '"Save remark" of "Visits" sends "POST /api/remarks with remark" and sent "POST /api/remarks with person, remark"',
        '"Visits" cannot be done at 1440: step 1: no field is named "Person"',
        '"Visits" cannot be done at 390: step 1: no field is named "Person"',
        'Nothing leads to /files/visits any more (it was "Download")',
        'The field "Person" is not in the form "Visits" any more',
        "visits: reason cannot be read there",
      ]);
    },
    4 * minutes,
  );

  it(
    "says what is missing when the first records are not there",
    async () => {
      writeApp(root, { isNew: true });
      const kept = readFileSync(firsts(), "utf8");
      // Not the records that the record was made with.
      writeFileSync(firsts(), kept.replaceAll("Olaf", "Paul"));
      const { words } = await livery("compare");
      writeFileSync(firsts(), kept);
      expect(compared().behind.moving?.isGiven).toBe(false);
      expect(words).toContain(
        `${asThen} The first records of these are in .livery/cache/lists.json`,
      );
      expect(words).not.toContain("not that of the record");
      expect(open(), words).toContain(
        'Nothing leads to /notes/:one any more (it was "Note: Left at noon")',
      );
    },
    4 * minutes,
  );

  it(
    "gives the pages what is there now when other data is behind the application",
    async () => {
      app.data.crates = otherCrates;
      const { words } = await livery("compare");
      expect(words).toContain("The data behind the application is not that of the record.");
      expect(words).not.toContain(asThen);
      expect(compared().behind).toMatchObject({ isOther: true, moving: { isGiven: false } });
    },
    4 * minutes,
  );
});
