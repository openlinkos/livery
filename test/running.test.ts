import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { served } from "./check/served.ts";
import { lendPlaywright } from "./record/app.ts";

const minutes = 60_000;
let root: string;
const write = (path: string, value: unknown) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof value === "string" ? value : JSON.stringify(value));
};
const livery = (...words: string[]) =>
  new Promise<{ code: number; words: string }>((done) => {
    execFile(
      "node",
      [resolve("cli/bin/livery.js"), ...words],
      { cwd: root, encoding: "utf8" },
      (error, stdout, stderr) =>
        done({ code: error ? Number(error.code) : 0, words: stdout + stderr }),
    );
  });
/** What a project has, with these scripts and without anything that says where the application runs. */
const writePackage = (scripts: Record<string, string>) =>
  write("package.json", { scripts, dependencies: { react: "19.2.0", "react-dom": "19.2.0" } });

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "livery-running-"));
  writePackage({});
  lendPlaywright(root);
  const page = `import { ListPage } from "./ledger/recipes/list-page";
export const Orders = () => <ListPage title="Orders"><p>A</p><p>B</p><p>C</p></ListPage>;\n`;
  write("src/orders.tsx", page);
  expect((await livery("use", "ledger", "--existing")).words).toContain("src/ledger");
}, minutes);
afterAll(() => rmSync(root, { recursive: true, force: true }));

/** A comparison reads the record before it opens a page, so there has to be one. */
function lockRecord() {
  const none = { submits: [], forms: [], flows: [], facts: { facts: [] } };
  const record = { pages: ["/"], shapes: { "/": "/" }, ...none };
  const sum = createHash("sha256").update(JSON.stringify(record)).digest("hex");
  write(".livery/record/record.json", { sum, record });
  write(".livery/record/flows.json", { flows: [] });
}

describe("an application that does not run", () => {
  for (const command of [
    ["record"],
    ["compare"],
    ["switch", "docket", "--plan"],
    ["check"],
    ["look"],
  ]) {
    /** What the command says, without the lines of a program that broke off, and with the end of a command. */
    const said = async (...more: string[]) => {
      rmSync(join(root, ".livery/record"), { recursive: true, force: true });
      if (command[0] === "compare") lockRecord();
      const { code, words } = await livery(...command, ...more);
      expect(words).not.toMatch(/\n\s+at |was closed/);
      expect(code, words).toBe(2);
      return words;
    };

    it(
      `is named by livery ${command[0]}, with what to do next`,
      async () => {
        // The address of a server that has just ended.
        const url = await served(
          () => undefined,
          async (url) => url,
        );
        expect(await said("--url", url)).toContain(
          `Nothing answers at ${url}. Start the application, then run this command again with --url <address>.`,
        );

        expect(await said()).toContain(
          "package.json has no script that starts the application. Start it yourself, then run this command again with --url <address>.",
        );

        writePackage({ dev: "node -e 0" });
        const words = await said();
        writePackage({});
        expect(words).toContain('"npm run dev" named no address at which the application runs.');
        expect(words).toContain(
          "Start it yourself, then run this command again with --url <address>.",
        );
      },
      minutes,
    );
  }
});
