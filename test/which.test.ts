import { execFile, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { begunText, mustBeOld, unrecorded, whichOf, whichText } from "../cli/src/which.ts";
import { served } from "./check/served.ts";
import { lendPlaywright } from "./record/app.ts";

const minutes = 60_000;
let root: string;
const write = (path: string, text: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const git = (...words: string[]) =>
  spawnSync("git", ["-c", "user.name=T", "-c", "user.email=t@example.com", ...words], {
    cwd: root,
    encoding: "utf8",
  }).stdout.trim();
const commit = () => {
  git("add", "-A");
  git("commit", "-qm", "a step");
  return git("rev-parse", "--short", "HEAD");
};
const livery = (...words: string[]) =>
  new Promise<{ code: number; words: string }>((done) => {
    execFile(
      "node",
      [resolve("cli/bin/livery.js"), ...words],
      { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 },
      (error, stdout, stderr) =>
        done({ code: error ? Number(error.code) : 0, words: stdout + stderr }),
    );
  });
const page = (address: string, drawn: string[] = []) => ({ address, drawn });
const changed = `import { Table } from "../ledger/components/table";\nexport const Pumps = () => <Table label="Pumps" rows={[]} columns={[]} />;\n`;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "livery-which-"));
  write("package.json", JSON.stringify({ dependencies: { react: "19.2.0" } }));
  write("src/pages/pumps.tsx", "export const Pumps = () => <table />;\n");
  git("init", "-q");
  commit();
  await livery("use", "ledger", "--existing");
}, minutes);
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("which interface is recorded", () => {
  it("is the one that the project had, with the commit and the style that was copied in", () => {
    const at = commit();
    const which = whichOf(root, [page("/"), page("/fleet")]);
    expect(which).toMatchObject({
      name: "the interface that the project had",
      beside: { pages: 0, of: 2 },
      commit: at,
    });
    expect(whichText(which)).toMatch(
      new RegExp(
        `^the interface that the project had \\(commit ${at}; Ledger [\\d.]+ was copied in and drew none of the 2 pages\\)$`,
      ),
    );
    write("src/pages/pumps.tsx", changed);
    expect(whichText(whichOf(root, [page("/")]))).toContain(`commit ${at} and 1 changed file`);
  });

  it("is the style when it draws every page", () => {
    commit();
    expect(whichOf(root, [page("/", ["ledger-"])]).name).toMatch(/^Ledger [\d.]+$/);
  });

  it("is refused when some pages are the new ones already, with the way back to the old", () => {
    const at = commit();
    write("src/pages/pumps.tsx", changed);
    commit();
    const all = [page("/", ["ledger-"]), page("/fleet")];
    expect(() => mustBeOld(root, all, false)).toThrow(
      /1 of 2 pages is drawn with Ledger [\d.]+ already \(\/\)/,
    );
    expect(() => mustBeOld(root, all, false)).toThrow(`git worktree add ../before ${at}`);
    expect(() => mustBeOld(root, [page("/"), page("/fleet")], false)).not.toThrow();
    // A record that is there is not replaced by one of the new pages.
    expect(() => mustBeOld(root, [page("/", ["ledger-"])], true)).toThrow("was not touched");
  });

  it("is said when the source is changing and the application can still be the old one", () => {
    commit();
    expect(begunText(root)).toBeUndefined();
    write("src/pages/pumps.tsx", changed);
    expect(begunText(root)).toMatch(
      /^1 file of the source takes parts from Ledger [\d.]+ already \(src\/pages\/pumps\.tsx\)/,
    );
  });
});

it("reminds whoever asks for a recipe, until there is a record", async () => {
  expect(unrecorded(root)).toContain("there is no record of what it does");
  const asked = await livery("guide", "list");
  expect(asked.words.split("\n")[0]).toContain("Make it before you change a page");
  write(".livery/record/record.json", "{}");
  expect(unrecorded(root)).toBeUndefined();
  expect((await livery("guide", "list")).words).not.toContain("Make it before you change");
});

it("reminds nobody in a project that had no interface when the style came", async () => {
  rmSync(join(root, "src"), { recursive: true });
  rmSync(join(root, ".livery"), { recursive: true });
  write("src/main.tsx", "export const App = () => null;\n");
  const { words } = await livery("use", "ledger");
  expect(words).toContain("This project has no interface yet.");
  expect(unrecorded(root)).toBeUndefined();
  expect((await livery("guide", "list")).words).not.toContain("This project has an interface");
  write("src/pages/pumps.tsx", changed);
  expect(begunText(root)).toBeUndefined();
});

it(
  "makes no record of an interface that is half the new one",
  async () => {
    lendPlaywright(root);
    const html = (path: string) =>
      `<title>Station</title><main><h1>Pumps</h1><a href="/">Pumps</a> <a href="/fleet">Fleet</a>${path === "/" ? '<table class="ledger-table"></table>' : ""}</main>`;
    const { words, code } = await served(html, (url) => livery("record", "--url", url));
    expect(words).toContain("No record was made, because the change of style has begun");
    expect(words).toContain("1 of 2 pages");
    expect(code).toBe(2);
  },
  2 * minutes,
);
