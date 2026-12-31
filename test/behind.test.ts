import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Item } from "../cli/src/compare.ts";
import type { Recorded } from "../cli/src/summary.ts";
import { first, type Serving, second, serveApp, writeApp } from "./behind/app.ts";
import { lendPlaywright } from "./record/app.ts";

const minutes = 60_000;
let root: string;
let app: Serving;

/** The command as a project runs it. The application is served by this process, so nothing here may wait for it. */
const livery = (...words: string[]) =>
  new Promise<{ code: number; words: string; early: string }>((done) => {
    execFile(
      "node",
      [resolve("cli/bin/livery.js"), ...words],
      { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 },
      (error, stdout, stderr) =>
        done({ code: error ? Number(error.code) : 0, words: stdout, early: stderr }),
    );
  });
const compare = (...words: string[]) => livery("compare", ...words, "--url", app.url);
const items = () =>
  (JSON.parse(readFileSync(join(root, ".livery/out/compare.json"), "utf8")) as { items: Item[] })
    .items;
const said = (state: (one: Item) => boolean) =>
  items()
    .filter(state)
    .map((one) => one.what)
    .sort();
const lost = () => said((one) => one.state !== "unseen");
const aside = () => said((one) => one.state === "unseen");

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-behind-"));
  writeApp(root);
  lendPlaywright(root);
});
afterAll(() => {
  app?.close();
  rmSync(root, { recursive: true, force: true });
});

describe("a comparison with other data behind the application than the record had", () => {
  it(
    "is prepared by the record, which says which data it saw and asks for the same",
    async () => {
      app = await serveApp(root);
      const { words } = await livery("record", "--url", app.url);
      expect(words).toContain("The record is made");
      expect(words).toContain(
        `Keep the data behind the application: livery compare needs the same as this record. It came from ${app.url}: 3 lists, such as /api/pumps with 4 records`,
      );
      const { record } = JSON.parse(
        readFileSync(join(root, ".livery/record/record.json"), "utf8"),
      ) as { record: Recorded };
      expect(record.data?.lists).toMatchObject([
        { ask: "api/crews", at: "data.items", many: 2, names: ["East crew", "east"] },
        { ask: "api/pumps", at: "pumps", many: 4 },
        { ask: "api/reports?of=rounds", at: "", many: 1, names: ["autumn"] },
      ]);
      expect(record.data?.lists[1]?.labels).toContain("North pump p-101");
      // What no interface shows does not get into the record.
      expect(JSON.stringify(record.data)).not.toContain("West crew");
    },
    4 * minutes,
  );

  it(
    "is not spoken of when the data is the same",
    async () => {
      writeApp(root, { isNew: true });
      const { words, early, code } = await compare();
      expect(code, words).toBe(0);
      expect(words + early).not.toContain("not that of the record");
    },
    4 * minutes,
  );

  it(
    "says so first, and calls nothing lost that only has the name of a record",
    async () => {
      app.data = second;
      const { words, early, code } = await compare("--again");
      expect(lost(), words).toEqual([]);
      expect(aside()).toEqual([
        'The field "North pump p-101" of the form "Add round"',
        'The field "Quay pump p-103" of the form "Add round"',
        'The field "South pump p-102" of the form "Add round"',
        'What "Save" of "Edit East crew" does',
        'Whether "Edit East crew" can be done at 1440',
        'Whether "Edit East crew" can be done at 390',
        'Whether "Open "North pump" from the list" can be done at 1440',
        'Whether "Open "North pump" from the list" can be done at 390',
        'Whether something leads to /files/autumn/print (it was "File")',
        'Whether something leads to https://manuals.example/north (it was "Manual")',
        'Whether something leads to https://manuals.example/south (it was "Manual")',
      ]);
      // It is not finished as long as nobody has answered for these.
      expect(code).toBe(2);
      const [head, , ...lines] = words.split("\n");
      expect(head).toContain("beside the record");
      const start = lines.join("\n").split("\n\n")[0] ?? "";
      expect(start).toMatch(
        /^The data behind the application is not that of the record\. 3 of 3 lists that were asked for again lack records that they had:\n/,
      );
      expect(start).toContain(
        '  /api/pumps had 4 records and has 3 now. 1 of them is the same. Not there now: "North pump", "South pump", "Quay pump".',
      );
      expect(start).toContain(
        "11 things have the names of such records. They were not compared, because the data differs, and do not count as lost.",
      );
      expect(start).toContain(
        `Start the application with the data of the record, which came from ${app.url}. Then: node .livery/livery.mjs compare --url ${app.url} --again`,
      );
      expect(start).toContain("compare --found <id> --why");
      expect(start).toContain(
        "Flows that begin or end at such a record need the data of the record",
      );
      expect(words).toMatch(/^Wiring: \d+ still there, 0 lost, 7 not compared\.$/m);
      expect(words).toMatch(/^Flows: \d+ done, 0 not possible as written, 4 not compared\.$/m);
      // Somebody who waits for ten minutes hears of it before the first page is opened.
      expect(early.indexOf("not that of the record")).toBeLessThan(early.indexOf("1 of 4"));
      expect(early).toContain("not that of the record");
    },
    4 * minutes,
  );

  it(
    "takes one answer for the records of one list",
    async () => {
      const { groups } = JSON.parse((await compareAsJson()).words) as {
        groups: { id: string; what: string }[];
      };
      const pumps = groups.find((one) => one.what.includes("/api/pumps"));
      expect(pumps?.what).toBe(
        "5 things have the names of records of /api/pumps that the data does not have now",
      );
      const { words } = await livery(
        "compare",
        "--found",
        pumps?.id ?? "",
        "--why",
        "/rounds: the pumps are Harbour, Lock and Mole now, and the form offers all of them",
      );
      expect(words).toContain("5 found by hand");
      expect(words).toContain("6 things have the names of such records");
      rmSync(join(root, ".livery/record/answers.json"));
    },
    minutes,
  );

  it(
    "still calls lost what is not there for the records of now either",
    async () => {
      writeApp(root, { isNew: true, lost: ["picker", "file", "field", "help"] });
      const { words, code } = await compare();
      expect(code).toBe(1);
      expect(lost(), words).toEqual([
        '"Edit East crew" cannot be done at 1440: step 2: no field is named "Channel"',
        '"Edit East crew" cannot be done at 390: step 2: no field is named "Channel"',
        '"Save" of "Edit East crew" does not send PUT /api/crews/east with channel, lead any more',
        'Nothing leads to /files/autumn/print any more (it was "File")',
        'Nothing leads to /help any more (it was "Help")',
        'The field "Channel" is not in the form "Edit East crew" any more',
        'The field "Mole pump p-104" is not in the form "Add round" any more',
        'The field "North pump p-101" is not in the form "Add round" any more',
        'The field "Quay pump p-103" is not in the form "Add round" any more',
        'The field "South pump p-102" is not in the form "Add round" any more',
        "pumps: name cannot be read there",
      ]);
    },
    4 * minutes,
  );

  it(
    "opens every page again when the data of the record is back",
    async () => {
      writeApp(root, { isNew: true });
      app.data = first;
      const { words, code } = await compare();
      expect(words).toContain(
        "Every page was opened again, because other data is behind the application than the last time.",
      );
      expect(words).not.toContain("not that of the record");
      expect(code, words).toBe(0);
    },
    4 * minutes,
  );
});

const compareAsJson = () => compare("--json");
