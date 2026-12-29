import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkProject } from "../cli/src/check-project.ts";
import type { Lock, ProjectFile } from "../cli/src/project.ts";
import { textOf } from "../cli/src/report.ts";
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

it("opens only the pages again on which something was found, until nothing is", async () => {
  writeFileSync(join(root, ".livery/project.json"), "{}");
  const cut = "p { width: 60px; overflow: hidden; white-space: nowrap; } .right p { width: auto; }";
  const mended = new Set(["/yard"]);
  const checkedAgain = (again: boolean, only?: string[]) =>
    served(
      (path) =>
        ["/", "/yard", "/orders", "/boats"].includes(path)
          ? documentOf({
              name: mended.has(path) ? "right" : "wrong",
              css: cut,
              body: `<a href="/yard">Yard</a> <a href="/orders">Orders</a> <a href="/boats">Boats</a><p class="${path.slice(1)}">Twelve metres of rope</p>`,
            })
          : undefined,
      (url) => checkProject(root, lock, { url, again, only }),
    );
  const foundOn = ({ entries }: { entries: { pages?: string[] }[] }) =>
    [...new Set(entries.flatMap((one) => one.pages ?? []))].sort();
  mended.add("/");
  const all = await checkedAgain(false);
  expect(all.verdict).toContain("Looked at the source, 4 pages");
  expect(foundOn(all)).toEqual(["/boats", "/orders"]);
  mended.add("/orders");
  // A check of one page says nothing about the others.
  expect((await checkedAgain(false, ["/orders"])).code).toBe(0);
  const again = await checkedAgain(true);
  expect(again.verdict).toContain("Looked at the source, 1 page");
  expect(foundOn(again)).toEqual(["/boats"]);
  mended.add("/boats");
  expect((await checkedAgain(true)).verdict).toContain("No errors. Looked at the source, 1 page");
  // Nothing is left, so it looks at everything.
  expect((await checkedAgain(true)).verdict).toContain("Looked at the source, 4 pages");
}, 90_000);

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

describe("an application with one page", () => {
  const cut = "p { width: 60px; overflow: hidden; white-space: nowrap; }";
  const yard = (script = "", css = "") =>
    documentOf({ name: "yard", css, body: `<p>Twelve metres of rope</p>${script}` });
  const checkAll = (answer: () => string, project: ProjectFile = {}) => {
    writeFileSync(join(root, ".livery/project.json"), JSON.stringify(project));
    return served(answer, (url) => checkProject(root, lock, { url }));
  };

  it("is looked at when every address shows it", async () => {
    const { code, verdict, entries } = await checkAll(() => yard("", cut));
    expect(verdict).toContain("Looked at the source, 1 page");
    expect(entries.map((one) => [one.rule, ...(one.pages ?? [])])).toEqual([
      ["truncated", expect.any(String), "/"],
    ]);
    expect(code).toBe(1);
  }, 60_000);

  it("is looked at when every address leads to it", async () => {
    const lead = `<script>if (location.pathname !== "/yard") location.replace("/yard")</script>`;
    const { verdict } = await checkAll(() => yard(lead));
    expect(verdict).toContain("Looked at the source, 1 page");
  }, 60_000);

  it("is not passed when no page was seen", async () => {
    const report = await checkAll(() => yard(), { skip: ["/"] });
    expect(report.code).toBe(2);
    expect(report.verdict).toMatch(/^No page of the application was seen/);
    expect(textOf(report)).not.toContain("No errors");
    expect(textOf(report)).toContain("`skip` in .livery/project.json");
  }, 60_000);
});
