import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Item } from "../cli/src/compare.ts";
import { lendPlaywright } from "./record/app.ts";
import { most, type Serving, serveApp, writeApp } from "./traces/app.ts";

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
const open = () =>
  (
    JSON.parse(readFileSync(join(root, ".livery/out/compare.json"), "utf8")) as { items: Item[] }
  ).items
    .filter((one) => one.state !== "moved")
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

describe("a comparison with an application that writes down who signs in and which pages they open", () => {
  it(
    "asks about nothing when only its own visits have changed the lists",
    async () => {
      app = await serveApp(root);
      const before = app.data.visits.length;
      const { words } = await livery("record");
      expect(words).toContain("The record is made");
      // Everything that was there at first is still on its page when the record ends.
      expect(app.data.visits.length - before).toBeGreaterThan(20);
      expect(app.data.visits.length).toBeLessThan(most.visits);
      comeAgain();
      writeApp(root, { isNew: true });
      const compared = await livery("compare");
      expect(open(), compared.words).toEqual([]);
      expect(compared.code, compared.words).toBe(0);
    },
    8 * minutes,
  );
});
