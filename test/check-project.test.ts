import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkProject } from "../cli/src/check-project.ts";
import { look, lookText } from "../cli/src/look.ts";
import type { Exception, Lock, ProjectFile } from "../cli/src/project.ts";
import { openedByHand, textOf } from "../cli/src/report.ts";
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

it("opens every page each time in a project without a source, because nobody sees a change there", async () => {
  writeFileSync(join(root, ".livery/project.json"), "{}");
  const cut = "p { width: 60px; overflow: hidden; white-space: nowrap; } .right p { width: auto; }";
  const mended = new Set(["/", "/yard"]);
  const checkedNow = (only?: string[]) =>
    served(
      (path) =>
        ["/", "/yard", "/orders", "/boats"].includes(path)
          ? documentOf({
              name: mended.has(path) ? "right" : "wrong",
              css: cut,
              body: `<a href="/yard">Yard</a> <a href="/orders">Orders</a> <a href="/boats">Boats</a><p class="${path.slice(1)}">Twelve metres of rope</p>`,
            })
          : undefined,
      (url) => checkProject(root, lock, { url, only }),
    );
  const foundOn = ({ entries }: { entries: { pages?: string[] }[] }) =>
    [...new Set(entries.flatMap((one) => one.pages ?? []))].sort();
  const all = await checkedNow();
  expect(all.verdict).toContain("Looked at the source, 4 pages");
  expect(foundOn(all)).toEqual(["/boats", "/orders"]);
  mended.add("/orders");
  // A check of one page says nothing about the others.
  const one = await checkedNow(["/orders"]);
  expect([one.code, one.run]).toEqual([0, undefined]);
  expect(one.verdict).toContain("Looked at 1 page");
  const after = await checkedNow();
  expect(after.run?.opened).toHaveLength(4);
  expect(foundOn(after)).toEqual(["/boats"]);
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

it("takes what somebody has opened by hand, as the line that it prints says it, and nothing without a reason", async () => {
  /** A page that has a button the first time only, so that nobody can press it here. */
  const checkedWith = (project: ProjectFile) => {
    writeFileSync(join(root, ".livery/project.json"), JSON.stringify(project));
    let asked = 0;
    return served(
      (path) =>
        path === "/sessions"
          ? documentOf({
              name: "sessions",
              body: asked++ === 0 ? "<button>Time range</button>" : "<p>Nothing is open</p>",
            })
          : undefined,
      (url) => checkProject(root, lock, { url, only: ["/sessions"] }),
    );
  };
  const first = await checkedWith({});
  expect(first.code).toBe(2);
  const text = textOf(first);
  expect(text).toContain('- /sessions, after "Time range": "Time range" was not there any more');
  const line = text.split("\n").find((one) => one.startsWith("  {")) ?? "";
  const exception = JSON.parse(line) as Exception;
  expect(exception).toMatchObject({
    rule: "not-opened",
    where: '/sessions, after "Time range"',
  });

  const unsaid = await checkedWith({ exceptions: [{ ...exception, reason: "" }] });
  expect(unsaid.code).toBe(2);
  expect(textOf(unsaid)).toContain("the exception for not-opened: it has no reason");
  const elsewhere = { ...exception, where: '/orders, after "Time range"' };
  expect((await checkedWith({ exceptions: [elsewhere] })).code).toBe(2);

  const reason = "Opened by hand under History: two fields and a button, in order at 1440 and 390";
  const settled = await checkedWith({ exceptions: [{ ...exception, reason }] });
  expect([settled.code, settled.notLooked]).toEqual([0, []]);
  expect(settled.verdict).toContain("No errors, 1 excepted with a reason.");
  expect(settled.byHand).toMatchObject([{ what: '/sessions, after "Time range"', reason }]);
}, 90_000);

it("says in its last lines that a control is to be opened by hand, and ends with 0 after the answer", async () => {
  // Something lies over the button, so no pointer gets to it, in this run and in the next.
  const covered =
    "<div style='position: relative'><button>Chart</button><i style='position: absolute; inset: 0'></i></div>";
  const checkedWith = (project: ProjectFile) => {
    writeFileSync(join(root, ".livery/project.json"), JSON.stringify(project));
    return served(
      (path) =>
        path === "/"
          ? documentOf({ name: "start", body: '<a href="/tides">Tides</a>' })
          : path === "/tides"
            ? documentOf({ name: "tides", body: covered })
            : undefined,
      (url) => checkProject(root, lock, { url }),
    );
  };
  const first = await checkedWith({});
  expect(first.code, textOf(first)).toBe(2);
  expect(first.next?.join("\n")).toMatch(
    /^Not finished: no error is open, and 1 control could not be opened\. .+, and it ends with 0:\n {2}`livery check --url /,
  );
  const line =
    textOf(first)
      .split("\n")
      .find((one) => one.startsWith("  {")) ?? "";
  const exception = { ...(JSON.parse(line) as Exception), reason: "Opened by hand: a chart" };
  const settled = await checkedWith({ exceptions: [exception] });
  expect(settled.code, textOf(settled)).toBe(0);
  expect(settled.next).toBeUndefined();
}, 120_000);

it("takes the answer for one control on every address of its page, and not for what comes after it", () => {
  const why = '"Time range" was not there any more';
  const oneOf = (address: string, part: string) => ({
    what: `${address}, ${part}`,
    why,
    on: address,
    shape: "/sessions",
    part,
  });
  const time = 'after "Time range"';
  const page = { what: "/sessions", why: "It did not open" };
  const all = [
    oneOf("/sessions?range=24h", time),
    oneOf("/sessions?range=7d", time),
    oneOf("/sessions", `${time}, "Custom"`),
    page,
  ];
  const where = `/sessions, ${time}`;
  const { rest, byHand } = openedByHand(all, {
    exceptions: [
      { rule: "not-opened", where, reason: "Two fields and a button" },
      { rule: "not-opened", where: "/sessions", reason: "A page is not answered for" },
    ],
  });
  expect(byHand.map((one) => one.on)).toEqual(["/sessions?range=24h", "/sessions?range=7d"]);
  expect(rest).toEqual([all[2], page]);
});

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

describe("an application in Docket", () => {
  const docket: Lock = { ...lock, style: "docket", path: "styles/docket" };
  /** The style sheets are those of the style, and its fonts are sent or not. */
  const answer = (sends: RegExp) => (path: string) => {
    if (path.startsWith("/styles/"))
      return sends.test(path) && existsSync(path.slice(1))
        ? /\.css$/.test(path)
          ? readFileSync(path.slice(1), "utf8")
          : readFileSync(path.slice(1))
        : undefined;
    if (!["/", "/orders", "/boats"].includes(path)) return undefined;
    const nav = '<nav><a href="/orders">Orders</a> <a href="/boats">Boats</a></nav>';
    // Signs such as ≥ stand in a file of their own, and only one page has them.
    const body = `${nav}<p>${path === "/boats" ? "≥ 12" : "12"} metres of rope</p>`;
    return `<!doctype html><html lang="en"><title>Yard</title><link rel="stylesheet" href="/styles/docket/style.css"><main><h1>Yard ${path}</h1>${body}</main></html>`;
  };
  const all = /./;
  const noFonts = /\.(js|css)$/;
  const checkWith = (sends: RegExp) => {
    writeFileSync(join(root, ".livery/project.json"), "{}");
    return served(answer(sends), (url) => checkProject(root, docket, { url }));
  };
  const lookWith = async (sends: RegExp) => {
    writeFileSync(join(root, ".livery/project.json"), "{}");
    const looked = await served(answer(sends), (url) =>
      look(root, docket, { which: ["/orders", "/boats"], url, reference: "styles/docket" }),
    );
    expect(looked.pages).toHaveLength(2);
    return lookText(looked, "Docket");
  };
  const ofFiles = ({ rule }: { rule: string }) => /-missing$/.test(rule);

  it("is told once, and first, that the server sends no fonts", async () => {
    const report = await checkWith(noFonts);
    expect(report.code).toBe(1);
    expect(report.entries.filter(ofFiles)).toHaveLength(1);
    const [first] = report.entries;
    expect(first).toMatchObject({
      rule: "font-missing",
      level: "error",
      element: "Archivo, a font of Docket",
      measured:
        "/styles/docket/fonts/archivo-latin.woff2 and /styles/docket/fonts/archivo-signs.woff2 got 404",
    });
    expect(first?.pages?.sort()).toEqual(["/", "/boats", "/orders"]);
    expect(first?.fix).toMatch(/hands out `\.js` and `\.css` only/);
    // No element of the page is at fault, so none is named and pictured.
    expect(first).not.toHaveProperty("file");
    expect(first).not.toHaveProperty("picture");
    expect(textOf(report)).toContain("1. font-missing  /");
  }, 90_000);

  it("is told nothing when they come", async () => {
    const report = await checkWith(all);
    expect(report.entries.filter(ofFiles)).toEqual([]);
  }, 90_000);

  it("is told before the questions that its pictures show another font", async () => {
    const without = await lookWith(noFonts);
    expect(without).toMatch(
      /^These pictures are taken in a substitute font\. Archivo, a font of Docket, did not load: .*archivo-latin\.woff2 and .*archivo-signs\.woff2 got 404\./,
    );
    expect(await lookWith(all)).toMatch(/^2 pages to compare/);
  }, 90_000);
});

it("says of a page with nothing on it which script did not come", async () => {
  writeFileSync(join(root, ".livery/project.json"), "{}");
  const { code, notLooked } = await served(
    (path) =>
      path === "/orders"
        ? '<!doctype html><title>Yard</title><div id="root"></div><script type="module" src="/assets/index.js"></script>'
        : undefined,
    (url) => checkProject(root, lock, { url, only: ["/orders"] }),
  );
  expect(code).toBe(2);
  expect(notLooked).toEqual([
    expect.objectContaining({
      what: "/orders",
      why: "the page is empty. /assets/index.js got 404",
    }),
  ]);
}, 60_000);

it("does not call a request missing that it has kept from the server itself", async () => {
  writeFileSync(join(root, ".livery/project.json"), JSON.stringify({ writes: ["GET /count.js"] }));
  const body = '<p>Twelve metres of rope</p><script src="/count.js"></script>';
  const report = await served(
    (path) => (path === "/orders" ? documentOf({ name: "yard", body }) : undefined),
    (url) => checkProject(root, lock, { url, only: ["/orders"] }),
  );
  expect(report.held?.opening).toEqual(["GET /count.js"]);
  expect(report.entries).toEqual([]);
}, 60_000);
