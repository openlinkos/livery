import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openBrowser } from "../cli/src/browser.ts";
import { checkProject } from "../cli/src/check-project.ts";
import { look, lookText, picturedOf } from "../cli/src/look.ts";
import type { Lock } from "../cli/src/project.ts";
import { type Entry, type Report, textOf } from "../cli/src/report.ts";
import { rules } from "../cli/src/rules.ts";
import { bad, documentOf, fileOf, good } from "./check/pages.ts";

/** This repository as a project with the style Ledger and without source, so that only the pages are looked at. */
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
const pages = [...bad, ...good];
let report: Report;

/** Answers with these pages as long as the work goes on. */
async function served<Result>(
  answer: (path: string) => string | Buffer | undefined,
  work: (url: string) => Promise<Result>,
): Promise<Result> {
  const server = createServer((request, response) => {
    const page = answer(request.url ?? "/");
    response
      .writeHead(page ? 200 : 404, {
        "Content-Type": typeof page === "string" ? "text/html; charset=utf-8" : "font/woff2",
      })
      .end(page ?? "");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  try {
    return await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

beforeAll(async () => {
  report = await served(
    (path) => {
      const page = pages.find((one) => `/${one.name}` === path);
      return page ? documentOf(page) : fileOf(path);
    },
    (url) => checkProject(process.cwd(), lock, { url, only: pages.map((one) => `/${one.name}`) }),
  );
  // A runner with two cores needs several times as long as a desk.
}, 900_000);

/** The findings of one page, in any of its states. */
const on = (name: string) =>
  report.entries.filter((one) =>
    [one.on ?? "", ...one.also].some((at) => new RegExp(`^/${name}(?=$|,| on a phone)`).test(at)),
  );
const said = (entries: Entry[]) => textOf({ ...report, entries, notLooked: [] }, 99);

describe("a page with a planted mistake", () => {
  it("is there for every rule that is measured on a page", () => {
    const inFiles = ["raw-value", "unknown-class", "undeclared-value", "old-style"];
    expect([...new Set(bad.map((one) => one.finds))].sort()).toEqual(
      Object.keys(rules)
        .filter((one) => !inFiles.includes(one))
        .sort(),
    );
  });

  it.each(bad)("$name: $finds and nothing else", ({ name, finds, says }) => {
    const found = on(name);
    expect([...new Set(found.map((one) => one.rule))], said(found)).toEqual([finds]);
    if (says) expect(said(found)).toMatch(says);
    for (const one of found) {
      expect(one.measured).not.toBe("");
      expect(one.required).not.toBe("");
      expect(one.fix).not.toBe("");
      if (one.rule !== "page-error") expect(one.picture).toMatch(/\.png$/);
    }
  });
});

describe("a page that is as it should be", () => {
  it.each(good)("$name", ({ name }) => {
    expect(said(on(name)).split("\n\n").slice(1)).toEqual([]);
  });
});

it("looks at every page", () => {
  expect(report.verdict).toContain(`Looked at ${pages.length} pages`);
  expect(report.notLooked).toEqual([]);
});

it("measures the same length of a text on every system", async () => {
  const font = readFileSync("styles/docket/fonts/archivo-latin.woff2").toString("base64");
  const browser = await openBrowser(process.cwd());
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<style>@font-face { font-family: Own; src: url(data:font/woff2;base64,${font}); } span { font: 13px Own; white-space: nowrap; }</style>
      <span>per second, Seismometer array</span><br><span style="font-size: 16px">Three crates of rope and a box of tape for the boat</span>`,
    );
    const lengths = await page.evaluate(async () => {
      await document.fonts.load("13px Own");
      return [...document.querySelectorAll("span")].map((one) => one.getBoundingClientRect().width);
    });
    expect(lengths[0]).toBeCloseTo(179.4, 0);
    expect(lengths[1]).toBeCloseTo(346.8, 0);
  } finally {
    await browser.close();
  }
});

describe("livery look", () => {
  const list = `<table><tbody>${["Rope", "Tape", "Nails", "Paint"].map((one) => `<tr><td><a href="/${one}">${one}</a></td></tr>`).join("")}</tbody></table>`;
  const pageAt = (path: string) =>
    documentOf({
      name: "orders",
      body: path === "/orders" ? list : path === "/today" ? "<p>Twelve metres of rope</p>" : "",
    });

  it("puts a list and an object beside those of the style, and asks about each picture", async () => {
    const looked = await served(pageAt, (url) =>
      look(process.cwd(), lock, {
        which: ["/orders", "/today"],
        url,
        reference: "styles/ledger",
      }),
    );
    expect(looked.notLooked).toEqual([]);
    const { list, object } = Object.fromEntries(looked.pages.map((one) => [one.kind, one]));
    expect(list).toMatchObject({ name: "/orders", beside: "Experiments" });
    expect(object).toMatchObject({ name: "/today", beside: "One experiment" });
    for (const { pictures } of looked.pages) {
      expect(pictures.map((one) => one.at)).toEqual(["page", "head", "body", "phone"]);
      for (const one of pictures) {
        expect(existsSync(one.file)).toBe(true);
        expect(one.questions.length).toBeGreaterThan(0);
      }
    }
    const said = lookText(looked, "Ledger");
    for (const { file } of looked.pages.flatMap((one) => one.pictures))
      expect(said).toContain(file);
  }, 60_000);

  it("takes one page of every kind when nothing is named, and all of them in the dark", async () => {
    const links = ["/places", "/orders", "/today"].map((one) => `<a href="${one}">${one}</a>`);
    const all = (path: string) =>
      documentOf({
        name: "orders",
        body: `<nav>${links.join(" ")}</nav>${/^\/(orders|places)$/.test(path) ? list : ""}`,
      });
    const looked = await served(all, (url) =>
      look(process.cwd(), lock, { which: [], url, reference: "styles/ledger" }),
    );
    const kinds = looked.pages.map((one) => one.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    // Two lists are alike, and the first one that the application leads to is taken.
    expect(looked.pages.find((one) => one.kind === "list")?.name).toBe("/places");
    expect(looked.dark.flatMap((one) => one.pages)).toEqual(looked.pages.map((one) => one.name));
    for (const { file } of looked.dark) expect(existsSync(file)).toBe(true);
    expect(lookText(looked, "Ledger")).toContain("In the dark");
    expect(picturedOf(process.cwd(), lock.source)?.kinds).toEqual(kinds);
    expect(picturedOf(process.cwd(), ["cli/bin"])).toBeUndefined();
  }, 60_000);

  it("says when a name is neither an address nor a state", async () => {
    await expect(
      look(process.cwd(), lock, { which: ["orders"], reference: "styles/ledger" }),
    ).rejects.toThrow("neither an address");
  });
});

afterAll(() => {
  const right = bad.filter(({ name, finds }) => on(name).some((one) => one.rule === finds)).length;
  const wrong = good.filter(({ name }) => on(name).length > 0).length;
  console.log(
    `${right} of ${bad.length} planted mistakes found, and something on ${wrong} of ${good.length} good pages.`,
  );
});
