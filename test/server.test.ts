import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { afterEach, beforeEach, expect, it } from "vitest";
import type { Item } from "../cli/src/compare.ts";
import type { Flow, FlowsFile } from "../cli/src/flows.ts";
import type { GuardWishes } from "../cli/src/held.ts";
import type { ProjectFile } from "../cli/src/project.ts";
import type { Recorded } from "../cli/src/summary.ts";
import { open } from "../cli/src/visit.ts";
import { served } from "./check/served.ts";
import { type Serving, servePumps, writeProject, writes } from "./server/app.ts";

const minutes = 60_000;
let root: string;
let app: Serving;

/** The command as a project runs it. The application is served by this process, so nothing here may wait for it. */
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
const read = <Kind>(path: string) =>
  JSON.parse(readFileSync(join(root, ".livery", path), "utf8")) as Kind;
const write = (path: string, value: unknown) => {
  mkdirSync(join(root, ".livery/record"), { recursive: true });
  writeFileSync(join(root, ".livery", path), JSON.stringify(value));
};
/** Nothing came to the server that could change it, and everything there is as it was. */
const isUntouched = (words: string) => {
  expect(app.came, words).toEqual([]);
  expect(app.data()).toBe(first);
};
let first: string;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "livery-server-"));
  writeProject(root);
  app = await servePumps();
  first = app.data();
  const { words } = await livery("use", "ledger", "--existing");
  expect(words).toContain("src/ledger");
}, minutes);
afterEach(() => {
  app.close();
  rmSync(root, { recursive: true, force: true });
});

for (const [command, looked] of [
  [["check"], "10 pages and 11 states"],
  [["switch", "docket", "--plan"], "10 pages were opened"],
] as const)
  it(
    `presses everything with livery ${command[0]}, and the server keeps its data`,
    async () => {
      const { words } = await livery(...command, "--url", app.url);
      expect(words).toContain(looked);
      isUntouched(words);
      // It says what it kept from the server, whatever in the page has sent it.
      expect(words).toContain("Kept from the server");
      for (const one of [
        "POST /api/pumps/:one/pause",
        "POST /api/pumps/:one/copy",
        "DELETE /api/pumps/:one",
        "POST /api/ring",
        "PUT /api/lamp",
        "POST /api/stop",
        "SharedWorker /shared.js",
      ])
        expect(words.split("After a press:")[1]?.split("\n")[0]).toContain(one);
      expect(words).toContain(
        "While pages opened: GET /api/pumps/:one/users, POST /api/find, POST /api/seen, WebSocket /from-service in a worker and WebSocket /socket",
      );
    },
    5 * minutes,
  );

it(
  "takes pictures with livery look, and the server keeps its data",
  async () => {
    const { words } = await livery("look", "--url", app.url);
    expect(words).toContain("pages to compare");
    isUntouched(words);
    expect(words).toContain("Kept from the server");
  },
  5 * minutes,
);

it(
  "says why livery look has nothing to show, and ends as a command does",
  async () => {
    // An application that shows nothing, as one whose data cannot be reached.
    const broken = "<main></main><script>throw new Error('There is no pump')</script>";
    const empty = (path: string) =>
      path === "/order" ? '<a href="/">Pumps</a>' : path === "/fleet" ? broken : "<main></main>";
    const all = await served(empty, (url) => livery("look", "/", "/fleet", "--url", url));
    expect(all.words).toMatch(/^No page of the application at \S+ could be shown/);
    expect(all.words).toContain("- /: the page is empty");
    expect(all.words).toContain("- /fleet: the page is empty, and reports: There is no pump");
    expect(all.words).not.toMatch(/\n\s+at |closed/);
    expect(all.code).toBe(2);
    // One of them is enough to go on.
    const one = await served(empty, (url) => livery("look", "/", "/order", "--url", url));
    expect(one.words).toContain("1 page to compare");
    expect(one.words).toContain("- /: the page is empty");
    expect(one.code).toBe(2);
  },
  minutes,
);

it(
  "sends every form with livery record and livery compare, and the server keeps its data",
  async () => {
    const url = ["--url", app.url];
    const drafted = await livery("record", ...url);
    isUntouched(drafted.words);
    const { flows } = read<FlowsFile>("record/flows.json");
    expect(flows).toMatchObject([
      // Its dialog takes no press that comes sooner than a person can press, and one field has a largest number.
      {
        goal: "Add a pump",
        steps: ["Add pump", { fill: "Name" }, { fill: "Litres", with: "20" }, "Add"],
        end: { sends: ["POST /api/pumps"] },
      },
      { goal: "Import pumps", end: { sends: ["POST /api/import"] } },
      { goal: "Order a pump", end: { sends: ["POST /orders"] } },
      { goal: "North pump", end: { sends: ["PATCH /api/pumps/:one"] } },
      { goal: "South pump", end: { sends: ["PATCH /api/pumps/:one"] } },
      { goal: 'Open "North pump" from the list' },
    ]);
    // The page says that the server cannot be reached, and that is no way to know that the work is done.
    expect(JSON.stringify(flows)).not.toContain("cannot be reached");

    const { words } = await livery("record", ...url);
    isUntouched(words);
    expect(words).toContain("The record is made, and locked");
    // The server looks at a file as soon as it is chosen. The button sends the same again, and a dead one does not.
    expect(words).toContain('"Check file" of "Import pumps" did nothing');
    expect(words).toContain('"Add" of "Add a pump" did nothing');
    expect(words).toContain('"Show" of "Find" did nothing');
    expect(words).not.toContain("Not in the record");
    expect(words).toContain("Kept from the server");
    const { record } = read<{ record: Recorded }>("record/record.json");
    expect(record.submits.find((one) => one.title === "Import pumps")?.effect).toMatchObject({
      sends: ["POST /api/import with lines"],
      typing: { sends: ["POST /api/import with lines"] },
    });
    // What a page sends while it is left goes past everybody who only watches the network.
    expect(record.held.after).toEqual(
      expect.arrayContaining(["POST /api/import", "POST /api/left"]),
    );

    const same = await livery("compare", ...url);
    isUntouched(same.words);
    expect(same.words).toContain("0 lost");

    app.lost = ["check", "order"];
    const less = await livery("compare", "--again", ...url);
    isUntouched(less.words);
    const items = read<{ items: Item[] }>("out/compare.json").items.map((one) => one.what);
    expect(items).toContain(
      '"Check file" of "Import pumps" does not send POST /api/import with lines any more, which goes out only while the form is filled in',
    );
    expect(items).toContain(
      '"Order" of "Order a pump" does not send POST /orders with name any more',
    );
  },
  8 * minutes,
);

it(
  "goes on without a button whose work it cannot see, and says so",
  async () => {
    const url = ["--url", app.url];
    app.lost = ["button"];
    await livery("record", ...url);
    const { words, code } = await livery("record", ...url);
    isUntouched(words);
    expect(code).toBe(2);
    expect(words).toContain("The record is made, and locked");
    expect(words).toContain(
      'what "Save" of "Shift" on /shift does: this was tried when the record was made, and nothing that the command can see was different: "Save" of "Shift" did nothing',
    );
    expect(words).toContain('"Order" of "Order a pump" did nothing');
    const same = await livery("compare", ...url);
    expect(same.words).toContain("0 lost, 1 not compared");
    expect(same.words).toContain('Not compared: What "Save" of "Shift" does.');
  },
  8 * minutes,
);

it(
  "lets through what the project allows, and nothing else",
  async () => {
    write("project.json", {
      reads: ["POST /api/find", "WebSocket /socket"],
      writes,
      signIn: { at: "/sign-in", steps: [{ fill: "Name", with: "Trial" }, "Sign in"] },
    } satisfies ProjectFile);
    const { words } = await livery("check", "--url", app.url);
    expect([...new Set(app.came)].sort(), words).toEqual([
      "POST /api/find",
      "POST /api/sign-in",
      "WebSocket /socket",
    ]);
    expect(words).toContain(
      "While pages opened: GET /api/pumps/:one/users, POST /api/seen and WebSocket /from-service in a worker\n",
    );

    // A flow is let through when the person says that the data is only for trying.
    app.came.length = 0;
    const flow = {
      goal: "Pause a pump",
      start: "/",
      steps: ["Pause"],
      end: { reads: ["Done"] },
      only: "desktop",
    } satisfies Flow;
    write("record/flows.json", { flows: [flow] } satisfies FlowsFile);
    const held = await livery("record", "--url", app.url);
    expect(held.words).toContain("Kept from the server on the way: ");
    expect(held.words).toContain('"send": true');
    expect(app.came).not.toContain("POST /api/pumps/p-100/pause");
    write("record/flows.json", { send: true, flows: [flow] } satisfies FlowsFile);
    const sent = await livery("record", "--url", app.url);
    expect(sent.words).toContain("The record is made, and locked");
    expect(app.came.filter((one) => /pumps/.test(one))).toEqual(["POST /api/pumps/p-100/pause"]);
  },
  8 * minutes,
);

it(
  "holds what a worker and another window send, however long they take to come",
  async () => {
    const browser = await chromium.launch();
    try {
      const { page, held, close } = await open(browser, `${app.url}/more`);
      // The commands close a page as soon as it stands still, so what they see of these depends on the machine.
      for (const name of ["Count", "Watch", "Share", "Look outside"])
        await page.getByRole("button", { name }).click();
      await expect
        .poll(held, { timeout: 10_000 })
        .toEqual(
          expect.arrayContaining([
            "POST /api/count",
            "POST /api/window",
            "SharedWorker /shared.js",
            "WebSocket /from-address in a worker",
            "WebSocket /from-text in a worker",
            "Worker /inner.js in a worker",
          ]),
        );
      await close();
      expect(app.came).toEqual([]);
    } finally {
      await browser.close();
    }
  },
  minutes,
);

it(
  "hears every window that a page opens",
  async () => {
    const browser = await chromium.launch();
    try {
      const { page, listen, close } = await open(browser, `${app.url}/more`);
      const heard: string[] = [];
      listen((said) => heard.push(said));
      // A new window is empty at first. The address that it was opened with comes into the same window, sooner or later.
      await page.evaluate(() => {
        for (let at = 0; at < 16; at++) window.open("/window", `outside-${at}`);
      });
      await expect
        .poll(() => heard.filter((one) => one.startsWith("POST /api/window")).length, {
          timeout: 10_000,
        })
        .toBe(16);
      await close();
      expect(app.came).toEqual([]);
    } finally {
      await browser.close();
    }
  },
  minutes,
);

it(
  "keeps a request with GET back when the project says that it changes something",
  async () => {
    const browser = await chromium.launch();
    const visit = async (wishes: GuardWishes) => {
      const { page, close, held } = await open(browser, `${app.url}/pumps/p-100`, wishes);
      await page.waitForSelector("form");
      await close();
      return held();
    };
    try {
      // The page says so itself, and nothing in the request does.
      expect(await visit({})).toEqual([]);
      expect(app.came.splice(0)).toEqual(["GET /api/pumps/p-100/users"]);
      const before = app.data();
      expect(await visit({ writes })).toEqual(["GET /api/pumps/:one/users"]);
      expect(app.came).toEqual([]);
      expect(app.data()).toBe(before);
    } finally {
      await browser.close();
    }
  },
  minutes,
);

it(
  "knows a question from a change when both come with a POST",
  async () => {
    const browser = await chromium.launch();
    /** Which of these come to the server. */
    const cameOf = async (all: [path: string, body: unknown][], wishes: GuardWishes = {}) => {
      app.came.length = 0;
      const { page, close } = await open(browser, `${app.url}/shift`, wishes);
      await page.evaluate(
        (all) =>
          Promise.all(
            all.map(([path, body]) =>
              fetch(path, { method: "POST", body: JSON.stringify(body) }).catch(() => undefined),
            ),
          ),
        all,
      );
      await close();
      return app.came.map((one) => one.replace("POST ", "")).sort();
    };
    try {
      expect(
        await cameOf([
          ["/graph/a", { query: "query Pumps($at: Int) { pumps(at: $at) { name } }" }],
          ["/graph/b", { query: "{ pumps { name } }" }],
          ["/graph/c", { query: "mutation { pause(id: 1) { name } }" }],
          ["/graph/d", { query: "fragment A on Pump { name } mutation Do { pause { ...A } }" }],
          ["/graph/e", [{ query: "{ pumps { name } }" }, { query: "mutation { stop }" }]],
          // What somebody searches for is no question to the server, and can be something to keep.
          ["/searches", { query: "north {pump}" }],
          ["/searches", { query: "" }],
        ]),
      ).toEqual(["/graph/a", "/graph/b"]);
      expect(
        await cameOf(
          [
            ["/rpc/list", {}],
            ["/pumps/p-1/preview", {}],
            ["/pumps/p-1", {}],
            ["/graph", { id: "a1", operationName: "mutation" }],
          ],
          { reads: ["POST /rpc/*", "POST /pumps/:one/preview", "POST /graph"] },
        ),
      ).toEqual(["/pumps/p-1/preview", "/rpc/list"]);
    } finally {
      await browser.close();
    }
  },
  minutes,
);
