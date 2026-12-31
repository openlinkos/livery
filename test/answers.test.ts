import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Answers, addressesIn, pagesNamedIn } from "../cli/src/answers.ts";
import type { Item } from "../cli/src/compare.ts";
import type { Dropped } from "../cli/src/dropped.ts";
import { groupsOf } from "../cli/src/groups.ts";

let root: string;
const url = "http://127.0.0.1:4000/quay/";
const write = (path: string, value: unknown) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof value === "string" ? value : JSON.stringify(value));
};
const read = <Value>(path: string) => JSON.parse(readFileSync(join(root, path), "utf8")) as Value;
const answers = () => read<Answers>(".livery/record/answers.json");
const dropped = () => read<Dropped[]>(".livery/dropped.json");
/** The command as a project runs it. No answer opens a browser, so nothing has to run for it. */
const compare = (...words: string[]) => {
  const { status, stdout, stderr } = spawnSync(
    "node",
    [resolve("cli/bin/livery.js"), "compare", ...words],
    { cwd: root, encoding: "utf8" },
  );
  return { code: status, said: stdout, refused: stderr, last: stdout.trim().split("\n").at(-1) };
};

const item = (id: string, what: string, shape: string, more: Partial<Item> = {}): Item => ({
  id,
  layer: "facts",
  state: "gone",
  what,
  where: [`${shape} 1440`, `${shape} 390`],
  now: [],
  ...more,
});
const wind = item("f1", "boats: wind cannot be read there", "/boats");
const crane = item("f2", "quays: crane cannot be read there", "/quays/:one");
const onCrew = { cause: { kind: "page", of: "/crew", name: "crew", on: "/crew" } } as const;
const crew = [
  item("c1", "crew: rank cannot be read there", "/crew", onCrew),
  item("c2", "crew: boat cannot be read there", "/crew", onCrew),
  item("c3", "crew: since cannot be read there", "/crew", onCrew),
];
const group = groupsOf(crew).groups[0]?.id ?? "";

/** A project in which these things were asked about, without a browser. */
function asked(items: Item[], more: Record<string, unknown> = {}) {
  const record = {
    on: "2026-12-01",
    from: "the interface that the project had",
    pages: ["/boats"],
    shapes: { "/boats": "/boats" },
    submits: [],
    forms: [],
    flows: [],
    facts: { facts: [] },
  };
  const sum = createHash("sha256").update(JSON.stringify(record)).digest("hex");
  write(".livery/record/record.json", { sum, record });
  write(".livery/out/compare.json", {
    there: { wiring: 3, flows: 0, facts: 9 },
    items,
    differences: [],
    from: record.from,
    to: "Docket 2.0.2",
    recorded: record.on,
    pages: 4,
    url,
    shapes: ["/", "/boats", "/crew", "/quays", "/quays/:one"],
    notLooked: [],
    back: [],
    still: [],
    names: 0,
    tests: [],
    ...more,
  });
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "livery-answers-"));
  write("package.json", { dependencies: { react: "19.2.0" } });
  write("src/app.js", 'export const routes = [{ path: "/boats" }, { path: "/setup" }];\n');
  asked([wind, crane, ...crew]);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("an answer that was taken", () => {
  it("says so first, with where it is, and how it is corrected and taken back", () => {
    const { said, code, refused } = compare(
      "--found",
      "f1",
      "--why",
      "/boats: the head of each group says the wind",
    );
    const [first, second, third] = said.split("\n");
    expect(first).toBe("Taken: f1 is found on /boats.");
    expect(second).toContain("What you saw there was not checked");
    expect(third).toContain("answer once more with the same id");
    expect(third).toContain("node .livery/livery.mjs compare --undo f1");
    expect(refused).toBe("");
    // Others are open still.
    expect(code).toBe(1);
    expect(answers().f1).toMatchObject({
      how: "found",
      why: "/boats: the head of each group says the wind",
    });
  });

  it("ends with 0 only when nothing is left, and never with 2", () => {
    const why = ["--why", "/boats: the head of each group says it"];
    asked([wind, { ...crane, state: "unseen", why: "the page is another one each time" }]);
    // What is left could not be compared. A comparison ends with 2 for that, and this answer was taken.
    const some = compare("--found", "f1", ...why);
    expect(some.said).toMatch(/^Taken: /);
    expect(some.code).toBe(1);
    const all = compare("--found", "f2", ...why);
    expect(all.code).toBe(0);
    expect(all.last).toContain("Everything has an answer");

    // The source has changed since the pages were put beside the style.
    asked([wind], { pictured: true });
    const stale = compare("--found", "f1", ...why);
    expect(stale.said).toMatch(/^Taken: /);
    expect(stale.said).toContain("Nothing is open any more");
    expect(stale.said).not.toContain("Everything has an answer");
    expect(stale.last).toContain("livery.mjs look");
    expect(stale.code).toBe(1);

    // Pages were not opened since the source has changed.
    asked([wind], { run: { opened: [], files: [], over: ["/crew"], waiting: [], kinds: 4 } });
    const over = compare("--found", "f1", ...why);
    expect(over.last).toContain("compare --again");
    expect(over.code).toBe(1);
  });

  it("is replaced by another one, also when the last comparison did not ask about it", () => {
    compare("--found", "f1", "--why", "/boats: seen beside the name");
    asked([crane]);
    const { said, code } = compare("--found", "f1", "--why", "/boats: in the title of the row");
    expect(said.split("\n")[0]).toBe("Taken: f1 is found on /boats.");
    expect(said).toContain('In place of: "/boats: seen beside the name"');
    expect(code).toBe(1);
    expect(answers().f1?.why).toBe("/boats: in the title of the row");
  });

  it("is taken back, and the thing is open again", () => {
    asked([wind]);
    expect(compare("--found", "f1", "--why", "/boats: in the title of the row").code).toBe(0);
    const { said, code } = compare("--undo", "f1");
    expect(said.split("\n")[0]).toBe("Taken back: f1 has no answer any more, and is open again.");
    expect(said).toContain("  f1  boats: wind cannot be read there.");
    expect(code).toBe(1);
    expect(answers()).toEqual({});

    const none = compare("--undo", "f1");
    expect(none.refused).toContain("f1 has no answer that could be taken back");
    expect(none.code).toBe(2);
  });

  it("is taken back when the last comparison did not ask about it, and says when it is asked", () => {
    compare("--found", "f1", "--why", "/boats: in the title of the row");
    asked([]);
    const { said, code } = compare("--undo", "f1");
    expect(said.split("\n")[0]).toBe(
      "Taken back: f1 has no answer any more. The last comparison did not ask about f1. The next one asks about what it misses.",
    );
    expect(answers()).toEqual({});
    expect(code).toBe(0);

    asked([wind, crane]);
    for (const id of ["f1", "f2"]) compare("--found", id, "--why", "/boats: in the title");
    asked([crane]);
    const some = compare("--undo", "f1", "--undo", "f2");
    expect(some.said.split("\n")[0]).toBe(
      "Taken back: f1 and f2 have no answer any more. The last comparison did not ask about f1. The next one asks about what it misses. Open again: f2.",
    );
    expect(some.code).toBe(1);
  });

  it("goes for a group, and is corrected and taken back with the id of the group", () => {
    asked([wind, ...crew]);
    compare("--found", "c1", "--why", "/crew: beside each name");
    const first = compare("--found", group, "--why", "/crew: in the second line of each row");
    expect(first.said.split("\n")[0]).toBe(`Taken: ${group} (2 things) is found on /crew.`);
    expect(first.said).toContain("c1 had an answer before and keeps it.");

    // All of the group has an answer now, and only those that were given with its id are replaced.
    const second = compare("--found", group, "--why", "/crew: under each name on a phone");
    expect(second.said.split("\n")[0]).toBe(`Taken: ${group} (2 things) is found on /crew.`);
    expect(answers()).toMatchObject({
      c1: { why: "/crew: beside each name" },
      c2: { why: "/crew: under each name on a phone" },
      c3: { why: "/crew: under each name on a phone" },
    });

    const back = compare("--undo", group);
    expect(back.said.split("\n")[0]).toBe(
      `Taken back: ${group} (2 things) has no answer any more, and is open again.`,
    );
    expect(Object.keys(answers())).toEqual(["c1"]);
    compare("--found", "c2", "--why", "/crew: under each name");
    compare("--found", "c3", "--why", "/crew: under each name");
    const own = compare("--undo", group);
    expect(own.code).toBe(2);
    expect(own.refused).toContain("c1, c2 and c3");
  });

  it("does not leave a thing among what was left out when it is found after all", () => {
    compare("--drop", "f1", "--why", "Nobody reads the wind any more");
    expect(dropped()).toMatchObject([{ id: "f1", why: "Nobody reads the wind any more" }]);
    const other = compare("--drop", "f1", "--why", "The person said that the wind can go");
    expect(other.said.split("\n")[0]).toBe("Taken: f1 is left out.");
    expect(dropped()).toMatchObject([{ id: "f1", why: "The person said that the wind can go" }]);

    // The reason can still be corrected when the next comparison does not ask about it.
    asked([crane]);
    compare("--drop", "f1", "--why", "The person said on Monday that the wind can go");
    expect(dropped()).toMatchObject([
      { id: "f1", what: wind.what, why: "The person said on Monday that the wind can go" },
    ]);

    compare("--found", "f1", "--why", "/boats: in the title of the row");
    expect(dropped()).toEqual([]);
    expect(answers().f1?.how).toBe("found");
    // Nothing says any more what it was, so it cannot be written down as left out.
    const again = compare("--drop", "f1", "--why", "Nobody reads the wind any more");
    expect(again.code).toBe(2);
    expect(again.refused).toContain("compare --undo f1");

    asked([crane]);
    compare("--drop", "f2", "--why", "The crane is gone from the quay");
    compare("--undo", "f2");
    expect(dropped()).toEqual([]);
  });
});

describe("an answer that is not taken", () => {
  const refuse = (...words: string[]) => {
    const { code, said, refused } = compare(...words);
    expect(code).toBe(2);
    expect(said).toBe("");
    expect(refused).toMatch(/^Not taken\. /);
    expect(existsSync(join(root, ".livery/record/answers.json"))).toBe(false);
    expect(existsSync(join(root, ".livery/dropped.json"))).toBe(false);
    return refused;
  };

  it("names no page on which the thing is now", () => {
    const said = refuse("--found", "f2", "--why", "The crane stands beside the name of the quay");
    expect(said).toContain('compare --found f2 --why "/address: what you saw there"');
    expect(said).toContain("It was on /quays/:one.");
    expect(said).toContain("leave it open");
    // A request is no page.
    refuse("--found", "f2", "--why", "Pressed Save, and PATCH /api/quays/:one goes out");
    refuse("--found", "f2", "--why", "The crane is Up / Down in the list");
  });

  it("names a page that the application does not have", () => {
    const said = refuse("--found", "f2", "--why", "/quais/:one: beside the name of the quay");
    expect(said).toContain("/quais/:one");
    expect(said).toContain("no page");
    expect(refuse("--found", "f2", "--why", "/quays/:one/cranes: a list of them")).toContain(
      "/quays and /quays/:one",
    );
  });

  it("names a page and nothing else", () => {
    expect(refuse("--found", "f2", "--why", "/quays/:one")).toContain("sentence");
  });

  it("writes nothing down when one of several cannot be answered", () => {
    refuse("--drop", "f1", "--drop", "f9", "--why", "Nobody reads this any more");
  });
});

describe("what could not be checked of an answer", () => {
  it("is a page of the source that no comparison has opened", () => {
    const { said, code } = compare("--found", "f1", "--why", "/setup: in the last step");
    expect(said.split("\n")[0]).toBe("Taken: f1 is found on /setup.");
    expect(said).toContain(
      "/setup is in the source, and the last comparison did not open it. So whether the application has this page was not checked.",
    );
    expect(code).toBe(1);
  });

  it("is an address beside one that is there", () => {
    const { said } = compare("--found", "f1", "--why", "/boats > Rig, which leads to /boats/rig/1");
    expect(said.split("\n")[0]).toBe("Taken: f1 is found on /boats.");
    expect(said).toContain(
      "Neither the last comparison nor the source knows /boats/rig/1, so that was not checked.",
    );
  });

  it("is every address when an earlier version of the command has compared", () => {
    asked([wind], { shapes: undefined });
    const { said, code } = compare("--found", "f1", "--why", "/harbour: beside each boat");
    expect(said.split("\n")[0]).toBe("Taken: f1 is found on /harbour.");
    expect(said).toContain("Whether the application has this page was not checked");
    expect(code).toBe(0);
  });
});

describe("the pages that a reason names", () => {
  const reads: [string, string[]][] = [
    ["/boats: in the head", ["/boats"]],
    ["Kinds > Alert on /timeline writes ?kinds=alert", ["/timeline"]],
    [
      "On /audit, /changes and /sign-ins it is beside the list.",
      ["/audit", "/changes", "/sign-ins"],
    ],
    ["Edit opens /quays/:one; PATCH /api/quays/:one goes out", ["/quays/:one"]],
    ["Pressed Save: POST /api/quays goes out", []],
    ["Seen at http://127.0.0.1:4000/quay/boats/7?tab=log.", ["/boats/7"]],
    ["Seen at http://localhost:5173/boats", ["/boats"]],
    ["Seen at http://127.0.0.1:4000/quay/", ["/"]],
    ["It leads to https://docs.example/boats now", []],
    ["It was on / and /sign-in", ["/", "/sign-in"]],
    ["/: below the figures", ["/"]],
    ["The state is Up / Down, and/or 9/10", []],
    ["src/pages/boats.tsx has it, and ./boats too", []],
    ["在/boats上，每组的标题里", ["/boats"]],
    ["/quays/<id>/log/", ["/quays/<id>/log"]],
  ];
  it.each(reads)("are found in %s", (why, found) => {
    expect(addressesIn(why, url)).toEqual(found);
  });

  it("are pages of the application whatever stands for the name of an object", () => {
    const shapes = ["/", "/boats", "/quays/:one", "/quays/:one/log", "/crew/ana"];
    const { known, written, unknown } = pagesNamedIn(
      "/quay/boats, /quays/north, /quays/{id}/log, /crew/:one, /setup, /quays/north/rope and /",
      { shapes, url, routes: () => ["/setup"] },
    );
    expect(known).toEqual(["/boats", "/quays/north", "/quays/{id}/log", "/crew/:one", "/"]);
    expect(written).toEqual(["/setup"]);
    expect(unknown).toEqual(["/quays/north/rope"]);
  });
});
