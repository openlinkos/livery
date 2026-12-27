import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { checkProject } from "../cli/src/check-project.ts";
import type { Lock, ProjectFile } from "../cli/src/project.ts";
import { documentOf } from "./check/pages.ts";
import { served } from "./check/served.ts";

const lock: Lock = {
  livery: "",
  origin: "",
  style: "ledger",
  version: "",
  spec: 1,
  sha256: "",
  path: "styles/ledger",
  source: [],
  replaces: [],
  files: {},
};
let root = "";

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-samples-"));
  mkdirSync(join(root, ".livery"));
  for (const one of ["styles", "node_modules"])
    symlinkSync(join(process.cwd(), one), join(root, one));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

/** What is found on two pages with two main actions each, when the project says this about itself. */
const checked = (project: ProjectFile) => {
  writeFileSync(join(root, ".livery/project.json"), JSON.stringify(project));
  const css =
    ".ledger-button { background: light-dark(#111, #eee); color: light-dark(#fff, #111); } .cut { width: 60px; overflow: hidden; white-space: nowrap; }";
  const body =
    '<button class="ledger-button" data-kind="main">Add order</button> <button class="ledger-button" data-kind="main">Send all</button><p class="cut">Twelve metres of rope</p>';
  return served(
    (path) =>
      /^\/(parts|orders)$/.test(path) ? documentOf({ name: "yard", css, body }) : undefined,
    (url) => checkProject(root, lock, { url, only: ["/parts", "/orders"] }),
  );
};
const placesOf = (all: { rule: string; on?: string; also: string[]; excepted?: string }[]) =>
  all
    .map(({ rule, on, also, excepted }) =>
      [
        rule,
        [on, ...also].filter((one) => !one?.endsWith("phone")).join(" "),
        excepted ?? "open",
      ].join(": "),
    )
    .sort();

it("does not count the main actions of a page of samples, and holds it to every other rule", async () => {
  const reason = "It shows every component";
  const { entries, verdict, notLooked } = await checked({ samples: [{ at: "/parts", reason }] });
  expect(placesOf(entries)).toEqual([
    "main-action: /orders: open",
    `main-action: /parts: ${reason}`,
    "truncated: /parts /orders: open",
  ]);
  expect(verdict).toContain("1 excepted with a reason");
  expect(notLooked).toEqual([]);
}, 60_000);

it("excepts a cause at the places that the project names, and nowhere without a reason", async () => {
  const reason = "It is cut on purpose here";
  const { entries, notLooked } = await checked({
    samples: [{ at: "/parts", reason: "" }],
    exceptions: [{ rule: "truncated", where: "/orders", reason }],
  });
  expect(placesOf(entries)).toEqual([
    "main-action: /orders: open",
    "main-action: /parts: open",
    `truncated: /orders: ${reason}`,
    "truncated: /parts: open",
  ]);
  expect(notLooked).toEqual([
    {
      what: "the page of samples /parts",
      why: "it has no reason in .livery/project.json, so it does not count",
    },
  ]);
}, 60_000);
