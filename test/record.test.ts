import { execFile, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Item } from "../cli/src/compare.ts";
import { bend, idsIn, kindAt, leavesOf, nameOf, waysToChange } from "../cli/src/data.ts";
import type { Dropped } from "../cli/src/dropped.ts";
import { expectedIn, relaxed } from "../cli/src/expected.ts";
import type { Flow, FlowsFile } from "../cli/src/flows.ts";
import type { Recorded } from "../cli/src/summary.ts";
import { type Lost, lendPlaywright, serveApp, writeApp } from "./record/app.ts";

const minutes = 60_000;
let root: string;
let app: Awaited<ReturnType<typeof serveApp>>;
const read = (path: string) => readFileSync(join(root, path), "utf8");
const flowsPath = () => join(root, ".livery/record/flows.json");
const readFlows = () => JSON.parse(read(".livery/record/flows.json")) as FlowsFile;
const writeFlows = (file: FlowsFile) => writeFileSync(flowsPath(), JSON.stringify(file));

/** The command as a project runs it. The application is served by this process, so nothing here may wait for it. */
const livery = (...words: string[]) =>
  new Promise<{ code: number; words: string }>((done) => {
    execFile(
      "node",
      [resolve("cli/bin/livery.js"), ...words, "--url", app.url],
      { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 },
      (error, stdout, stderr) =>
        // How far it is comes on stderr meanwhile, so what is said at the end stands last here too.
        done({ code: error ? Number(error.code) : 0, words: stderr + stdout }),
    );
  });
const itemsNow = () =>
  (
    JSON.parse(read(".livery/out/compare.json")) as {
      items: Item[];
    }
  ).items;

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "livery-record-"));
  writeApp(root);
  lendPlaywright(root);
  app = await serveApp(root);
});
afterAll(() => {
  app?.close();
  rmSync(root, { recursive: true, force: true });
});

describe("livery record and livery compare", () => {
  const send: Flow = {
    goal: "Send an order",
    start: "/orders/A-100",
    steps: ["Mark as sent"],
    end: { reads: ["left the station"] },
  };

  it(
    "locks the record in one run, and takes flows into it that are added afterwards",
    async () => {
      const made = await livery("record");
      expect(made.words).toContain("The record is made, and locked");
      expect(made.words).toContain("It is of the interface that the project had");
      expect(made.words).toContain("Do this next, before a page is changed");
      expect(made.words).toContain(
        "livery compare needs the same as this record. It stands in the source, in src/data/orders.js.",
      );
      expect(made.code, made.words).toBe(0);
      const { flows } = readFlows();
      expect(flows[0]).toMatchObject({
        start: "/orders/new",
        end: { at: "/orders", sends: ["POST /api/orders"] },
      });
      expect(flows[1]?.goal).toMatch(/^Open "A-10\d" from the list$/);
      // The heading beside every page is no sign that the right one has opened.
      expect(JSON.stringify(flows[1]?.end)).not.toContain("Station east");
      const recorded = () =>
        (JSON.parse(read(".livery/record/record.json")) as { record: Recorded }).record;
      const first = recorded();
      expect(first.proof).toHaveLength(3);
      expect(Object.keys(first.links)).toEqual(expect.arrayContaining(["/orders/:one", "/help"]));
      const remark = first.facts.facts.find((one) => one.name === "orders: remark");
      expect(remark?.words).toEqual(["/orders/:one 1440", "/orders/:one 390"]);

      // A flow that cannot be done, or proves nothing, is not taken. The record stays as it was.
      writeFlows({ flows: [...flows, { ...send, steps: ["Sent it"] }] });
      const broken = await livery("record");
      expect(broken.code).toBe(1);
      expect(broken.words).toContain('"Send an order" at 1440: step 1');
      expect(broken.words).toContain('There is "Mark as sent"');
      writeFlows({ flows: [...flows, { ...send, end: { reads: ["Dun Harbour"] } }] });
      const weak = await livery("record");
      expect(weak.code).toBe(1);
      expect(weak.words).toContain('"It left the station today"');
      expect(recorded()).toEqual(first);

      writeFlows({ flows: [...flows, send] });
      const added = await livery("record");
      expect(added.words).toContain('Added to it: "Send an order"');
      expect(added.code, added.words).toBe(0);
      const { flows: walked, ...rest } = recorded();
      const { flows: before, ...others } = first;
      expect(rest).toEqual(others);
      expect(walked).toHaveLength(before.length + 2);
      // Only the flow was tried. The pages were not opened once more.
      expect(added.words).toMatch(/It took \d+ s: flows/);

      const again = await livery("record");
      expect(again.words).toContain("so nothing was done");
      expect(again.code).toBe(0);
    },
    8 * minutes,
  );

  it("keeps the record in Git, and neither pictures nor what can be made again", () => {
    const git = (...words: string[]) =>
      spawnSync("git", words, { cwd: root, encoding: "utf8" }).stdout;
    git("init", "-q");
    git("add", ".livery");
    expect(git("ls-files").trim().split("\n")).toEqual([
      ".livery/.gitignore",
      ".livery/record/flows.json",
      ".livery/record/record.json",
    ]);
  });

  it(
    "finds everything again in an interface that only looks different",
    async () => {
      writeApp(root, { isNew: true });
      const other = await livery("compare");
      // A button has another name. The command has sent the form with it, so it knows the way.
      expect(other.code, other.words).toBe(0);
      const ways = other.words.slice(other.words.indexOf("Done by another way"));
      expect(ways.split("\n\n")[0]).toMatch(/"Add order": .* > "?Enter order"?$/m);
      // Somebody can write the way down as well, and make it longer.
      const { flows } = readFlows();
      writeFlows({
        flows: flows.map(({ steps, ...one }) => ({
          ...one,
          steps: [
            ...(one.goal.startsWith("Open ") ? ["Due"] : []),
            ...steps.map((step) => (step === "Add order" ? "Enter order" : step)),
          ],
        })),
      });
      const { words, code } = await livery("compare");
      expect(code, words).toBe(0);
      expect(words).toContain("0 lost");
      expect(words).toContain("0 without an answer");
      // Which interface was recorded stands at the top, and so does what was changed in the record since.
      expect(words.split("\n").find((one) => one.includes("beside the record"))).toContain(
        "which is of the interface that the project had",
      );
      const since = words.slice(words.indexOf("Changed since the record was locked"));
      expect(since).toMatch(/"[^"]+": was "?Add order"?, is "?Enter order"?/);
      expect(since).toMatch(/"Open "A-10\d" from the list": was nothing, is "?Due"?/);
      expect(since.split("\n\n")[0]).not.toContain("Send an order");
      expect(words).toMatch(/"Open "A-10\d" from the list" takes 2 steps at 1440 and took 1/);
      expect(words.trim().split("\n").at(-1)).toContain("Everything has an answer");
    },
    8 * minutes,
  );

  it(
    "names each thing that is lost, takes answers, and keeps what was dropped",
    async () => {
      const lost: Lost[] = [
        "link",
        "field",
        "submit",
        "fact",
        "nought",
        "order",
        "flow",
        "moved",
        "test",
      ];
      writeApp(root, { isNew: true, lost });
      const { words, code } = await livery("compare");
      expect(code).toBe(1);
      const items = itemsNow();
      const find = (what: RegExp) => items.find((one) => what.test(one.what));
      expect(find(/^Nothing leads to \/help/)).toMatchObject({ layer: "wiring", state: "gone" });
      expect(find(/^The field "Contact" is not in/)).toMatchObject({ layer: "wiring" });
      expect(find(/does not send POST \/api\/orders/)).toMatchObject({ layer: "wiring" });
      expect(find(/^"Send an order" cannot be done at 1440/)).toMatchObject({ layer: "flows" });
      expect(find(/^orders: weight cannot be read/)).toMatchObject({
        state: "elsewhere",
        now: ["/orders/:one"],
      });
      expect(find(/^orders: remark cannot be read/)).toMatchObject({ state: "moved", now: ["/"] });
      expect(find(/^That there are none of/)).toMatchObject({ needs: "list.states" });
      expect(find(/^Put the records of all states in one order/)).toMatchObject({
        needs: "list.sort-all",
      });
      // One line for each layer, and what to do next at the end.
      expect(words.split("\n").filter((one) => /^(Wiring|Flows|Facts)/.test(one))).toHaveLength(3);
      expect(words).toContain("1 on another page now");
      expect(words.trim().split("\n").at(-1)).toContain("livery.mjs compare");
      expect(words).toContain(
        'tests/orders.spec.ts: was expect(page.getByText("A-100")).toBeVisible(), is expect(page.getByText("A-100")).toBeAttached()',
      );
      expect(words).not.toContain("Harbour");

      const sorted = find(/^Put the records/)?.id ?? "";
      const flow = items.find((one) => one.layer === "flows")?.id ?? "";
      const why = "The new style orders inside each state";
      expect(await livery("compare", "--drop", sorted, "--why", "no")).toMatchObject({
        code: 2,
        words: expect.stringContaining("sentence"),
      });
      expect(await livery("compare", "--drop", flow, "--why", why)).toMatchObject({
        code: 2,
        words: expect.stringContaining("is a flow"),
      });
      const answered = await livery("compare", "--drop", sorted, "--why", why);
      expect(answered.words).toContain("1 dropped with a reason");
      expect(answered.words).not.toContain(`  ${sorted}  `);
      expect(JSON.parse(read(".livery/dropped.json"))).toMatchObject([
        { id: sorted, needs: "list.sort-all", why },
      ] satisfies Partial<Dropped>[]);
    },
    8 * minutes,
  );

  it(
    "puts together what has one cause, takes one answer for it, and says when it is finished",
    async () => {
      writeApp(root, { isNew: true, lost: ["mark"] });
      const { words, code } = await livery("compare");
      expect(code).toBe(1);
      const items = itemsNow().filter((one) => /had to be filled in/.test(one.what));
      expect(items.map((one) => one.what).sort()).toEqual(
        ["Contact", "Customer", "Weight"].map(
          (one) =>
            `The field "${one}" of the form "Add order" had to be filled in, and the form is sent without it now`,
        ),
      );
      const head = /^1\. (g\w+) {2}3 fields had to be filled in, and their form is sent without/m;
      const group = head.exec(words)?.[1] ?? "";
      expect(group, words).not.toBe("");
      // What was dropped before is back. The report says that once, and not that it is still missing as well.
      expect(words).toMatch(/left this out, and it is there again: Put the records of all states/);
      expect(words).not.toContain("it is still not there");
      expect(words).toMatch(
        /3 in "Add order" on \/orders\/new: .* Most likely in src\/app\.js:\d+/,
      );
      expect(words).toContain("Not finished: 1 group is open.");
      expect(words.trim().split("\n").at(-1)).toContain("livery.mjs compare /orders/new");
      const all = read(".livery/out/open.txt");
      for (const { id } of items) expect(all).toContain(`  ${id}  `);

      const why = "/orders/new: the order is sent without them, and the office asks";
      const { words: left } = await livery("compare", "--found", group, "--why", why);
      expect(left).toMatch(
        new RegExp(`^Taken: ${group} \\(3 things\\) is found on /orders/new\\.$`, "m"),
      );
      expect(left).toContain("3 found by hand");
      // Only the lines about the answer name the group. The report does not ask for it any more.
      expect(left.slice(left.indexOf("beside the record"))).not.toContain(group);
      const answers = JSON.parse(read(".livery/record/answers.json"));
      expect(Object.keys(answers)).toEqual(expect.arrayContaining(items.map((one) => one.id)));
      // The reason was not right. The same id puts another one in its place, and takes it back.
      const right = "/orders/new: the mark is gone, and the office asks";
      const { words: corrected } = await livery("compare", "--found", group, "--why", right);
      expect(corrected).toContain(`In place of: "${why}"`);
      expect(corrected).toContain("3 found by hand");
      const { words: back, code: open } = await livery("compare", "--undo", group);
      expect(back).toContain(`Taken back: ${group} (3 things)`);
      expect(back).toContain("Not finished: 1 group is open.");
      expect(open).toBe(1);
    },
    8 * minutes,
  );

  it("does not compare with a record or with an end that somebody has changed", async () => {
    const file = readFlows();
    const [first, ...others] = file.flows;
    if (!first) throw new Error("There is no flow.");
    writeFlows({ flows: [{ ...first, end: { at: "/orders" } }, ...others] });
    expect((await livery("compare")).words).toContain("Only the steps may change");
    writeFlows(file);
    const text = read(".livery/record/record.json");
    writeFileSync(join(root, ".livery/record/record.json"), text.replace('"/help"', '"/helf"'));
    const changed = await livery("compare");
    expect(changed.words).toContain("proves nothing any more");
    expect(changed.code).toBe(2);
    writeFileSync(join(root, ".livery/record/record.json"), text);
  });
});

describe("what the tests of a project expect", () => {
  it("is read whole, over brackets and lines", () => {
    const text = `// expect(nothing).toBe(1)
      await expect(
        page.getByRole("button", { name: "On (1)" }),
      ).not.toBeVisible();
      expect(rows.map((one) => one.name)).toEqual(["a", "b"]);
      test.skip("asks before it deletes", async () => { expect(1).toBe(1); });`;
    expect(expectedIn(text)).toEqual([
      'expect(page.getByRole("button", { name: "On (1)" })).not.toBeVisible()',
      'expect(rows.map((one) => one.name)).toEqual(["a", "b"])',
      "test.skip: asks before it deletes",
      "expect(1).toBe(1)",
    ]);
  });

  it("is compared without what is only new", () => {
    const before = { "a.test.ts": ["one", "two"], "b.test.ts": ["one"], "c.test.ts": ["one"] };
    const after = { "a.test.ts": ["two", "three"], "b.test.ts": ["one", "two"] };
    expect(relaxed(before, after)).toEqual([
      { path: "a.test.ts", gone: ["one"], now: ["three"] },
      { path: "c.test.ts", gone: ["one"], now: [] },
    ]);
  });
});

describe("the data of an application", () => {
  const rows = [
    {
      id: "a",
      name: "First crate",
      size: 4,
      on: "2026-01-01",
      state: "open",
      at: { place: "Store 1" },
    },
    {
      id: "b",
      name: "Second crate",
      size: 5,
      on: "2026-01-02",
      state: "shut",
      at: { place: "Store 2" },
    },
  ];

  /** The fields of an answer as the command calls them, and the ways in which each is changed. */
  const fieldsOf = (path: string, value: unknown) => {
    const leaves = leavesOf(value);
    const ids = new Set(idsIn(leaves));
    const ways = leaves.map((one) => one.way);
    return leaves.map(({ way, values }) => [
      nameOf(way, kindAt(path, ids), ways),
      waysToChange(values, ids).join(),
    ]);
  };

  it("is found in an answer, and each field has its own ways to be changed", () => {
    expect(fieldsOf("/api/crates", { data: { items: rows }, total: 2 })).toEqual([
      ["crates: id", "next,same"],
      ["crates: name", "words,next"],
      ["crates: size", "more,less"],
      ["crates: on", "later,sooner"],
      ["crates: state", "next,same"],
      ["crates: at.place", "words,next"],
      // Beside the records stands how many there are, and that is no fact of one of them.
      ["all crates: total", "more,less"],
    ]);
  });

  it("has the same names in the answer about one record and in the list of all", () => {
    const [name, state] = ["First crate", "open"];
    expect(kindAt("/api/v1/crates/a", new Set(["a"]))).toEqual({ kind: "crates", isOne: true });
    expect(kindAt("/api/v1/crates/7f3a-120/notes", new Set())).toEqual({
      kind: "notes",
      isOne: false,
    });
    const namesOf = (path: string, value: unknown) => fieldsOf(path, value).map(([one]) => one);
    expect(namesOf("/api/v1/crates/120", { crate: { name, state }, others: 4 })).toEqual([
      "crates: name",
      "crates: state",
      "crates: others",
    ]);
    expect(namesOf("/api/v1/crates/120", { name, notes: [{ text: "Heavy" }] })).toEqual([
      "crates: name",
      "crates: notes.text",
    ]);
    expect(namesOf("/graphql", { data: { crates: { nodes: [{ name }] } } })).toEqual([
      "crates: name",
    ]);
    // Names that come from the data are no names of fields.
    expect(namesOf("/api/labels", { "app.example/name": "a", "2nd": "b" })).toEqual([
      "labels: value",
    ]);
  });

  const changed = (holder: unknown, way: string[], how: Parameters<typeof bend>[1]["how"]) => {
    const values = leavesOf(holder).find((one) => one.way.join() === way.join())?.values;
    const known = [...(values ?? [])].sort();
    return bend(holder, { way, how, mark: "qz001", known });
  };

  it("is changed in one field and in no other", () => {
    const holder = { items: structuredClone(rows) };
    expect(changed(holder, ["items", "[]", "at", "place"], "words")).toBe(2);
    expect(changed(holder, ["items", "[]", "state"], "next")).toBe(2);
    expect(changed(holder, ["items", "[]", "on"], "later")).toBe(2);
    expect(holder.items[0]).toEqual({
      ...rows[0],
      state: "shut",
      on: "2026-01-02",
      at: { place: "Store 1 qz001" },
    });
  });

  it("is changed in a second way that no order of the records can hide", () => {
    const holder = { items: structuredClone(rows) };
    expect(changed(holder, ["items", "[]", "state"], "same")).toBe(1);
    expect(holder.items.map((one) => one.state)).toEqual(["open", "open"]);
  });

  it("is changed by another amount than any field beside it", () => {
    const [now, before] = ["qz001", "qz002"].map((mark) => {
      const holder = { many: 0 };
      bend(holder, { way: ["many"], how: "more", mark, known: ["0"] });
      return holder.many;
    });
    expect(now).toBeGreaterThan(0);
    expect(before).toBeGreaterThan(0);
    expect(now).not.toBe(before);
  });

  it("is moved to another day and another hour, in the form in which it is written", () => {
    const days = {
      on: ["2026-01-31", "2026-01-31T09:05Z", "2026-01-31T23:30:10.250+08:00", "soon"],
    };
    changed(days, ["on", "[]"], "later");
    expect(days.on).toEqual([
      "2026-02-01",
      "2026-02-01T10:13Z",
      "2026-02-02T00:38:11.250+08:00",
      "soon",
    ]);
  });
});
