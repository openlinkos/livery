import { describe, expect, it } from "vitest";
import { askOf, Behind, type List, listsIn, listsKept, textsOf } from "../cli/src/behind.ts";
import { compareAll } from "../cli/src/compare.ts";
import type { Flow } from "../cli/src/flows.ts";
import type { FormKept, Recorded, Summary } from "../cli/src/summary.ts";

type Tried = Parameters<typeof compareAll>[2][number];

const nothing: Summary = {
  pages: ["/"],
  shapes: { "/": "/" },
  links: {},
  forms: [],
  submits: [],
  can: {},
  counts: [],
  noughts: [],
  orders: [],
  facts: { facts: [], measured: ["/tanks 1440"], notLooked: [] },
  values: [],
  words: {},
};
const on = ["/tanks 1440"];
const linksTo = (...all: string[]): Summary["links"] =>
  Object.fromEntries(all.map((one) => [one, { name: "", on }]));
const form = (title: string, labels: string[], options: string[] = []): FormKept => ({
  title,
  button: "Save",
  on,
  fields: [
    ...labels.map((label) => ({ label, kind: "yes-no" as const, required: false })),
    ...(options.length > 0
      ? [{ label: "Tanks", kind: "choices" as const, required: false, options }]
      : []),
  ],
  focus: "",
  over: false,
});
const counts = (...labels: string[]) => labels.map((label) => ({ label, on }));
const tanks = (...names: string[]) => names.map((name, at) => ({ id: `${name}-${at}`, name, at }));

/** What the comparison says, with this data behind the interface before and that one behind the interface of now. */
function said(
  [before, had]: [Partial<Summary>, Record<string, unknown>],
  [after, has]: [Partial<Summary>, Record<string, unknown>],
  flows: { flow: Flow; why: string }[] = [],
) {
  const read = (all: Record<string, unknown>): List[] =>
    Object.entries(all).flatMap(([ask, answer]) => listsIn(ask, answer));
  const [old, now] = [
    { ...nothing, ...before },
    { ...nothing, ...after },
  ];
  const kept = listsKept(
    read(had),
    textsOf(
      old,
      flows.map((one) => one.flow),
    ),
  );
  const behind = new Behind(kept, read(has));
  const tried = flows.map(
    ({ flow: { goal, start, steps, end }, why }): Tried => ({
      goal,
      width: 1440,
      steps: steps.length,
      sum: "",
      start,
      way: steps,
      end,
      why,
    }),
  );
  const { items } = compareAll(
    { ...old, flows: tried } as unknown as Recorded,
    now,
    tried,
    [],
    behind,
  );
  return {
    behind,
    lost: items.filter((one) => one.state !== "unseen").map((one) => one.what),
    aside: items.filter((one) => one.state === "unseen").map((one) => one.what),
    kinds: items.map((one) => one.cause?.kind),
  };
}

describe("what is missing beside other data", () => {
  it("is not compared when the interface has the same for a record of now", () => {
    const { lost, aside } = said(
      [
        {
          links: linksTo("/files/Oil/print"),
          forms: [form("Add round", ["Oil 0"], ["Oil", "Tar"])],
          counts: counts("Oil 0"),
        },
        { tanks: tanks("Oil", "Tar") },
      ],
      [
        {
          links: linksTo("/files/Wax/print"),
          forms: [form("Add round", ["Wax 0"], ["Wax", "Gas"])],
          counts: counts("Wax 0"),
        },
        { tanks: tanks("Wax", "Gas") },
      ],
    );
    expect(lost).toEqual([]);
    expect(aside).toEqual([
      "Whether something leads to /files/Oil/print",
      'The field "Oil 0" of the form "Add round"',
      'How many there are of "Oil 0"',
    ]);
  });

  it("is lost when the interface has nothing of the kind for any record of now", () => {
    const before = {
      links: linksTo("/files/Oil/print"),
      forms: [form("Add round", ["Note", "Oil 0"])],
      counts: counts("Oil 0"),
    };
    const { lost, aside } = said(
      [before, { tanks: tanks("Oil", "Tar") }],
      [{ forms: [form("Add round", ["Note"])] }, { tanks: tanks("Wax", "Gas") }],
    );
    expect(aside).toEqual([]);
    expect(lost).toHaveLength(3);
  });

  it("is lost when the data still has the record", () => {
    const { lost, aside } = said(
      [{ links: linksTo("/files/Oil/print") }, { tanks: tanks("Oil", "Tar") }],
      [{ links: linksTo("/files/Wax/print") }, { tanks: tanks("Wax", "Oil") }],
    );
    expect(aside).toEqual([]);
    expect(lost).toEqual(["Nothing leads to /files/Oil/print any more"]);
  });

  it("is lost when another list still has the record, or when the list was not given", () => {
    const before: Parameters<typeof said>[0] = [
      { links: linksTo("/files/Oil/print") },
      { tanks: tanks("Oil", "Tar"), old: tanks("Oil") },
    ];
    const after = { links: linksTo("/files/Wax/print") };
    expect(said(before, [after, { tanks: tanks("Wax"), old: tanks("Oil") }]).aside).toEqual([]);
    expect(said(before, [after, {}]).aside).toEqual([]);
  });

  it("is lost when only a word of the interface is the same as a name", () => {
    // "Data" and "api" are names of records. The menu has a page "Data", and the server an address with "api".
    const { lost, aside } = said(
      [
        {
          links: linksTo("/Data", "/api/export"),
          forms: [form("Settings", ["Data export", "Data"])],
        },
        { groups: tanks("Data", "api", "Web") },
      ],
      [{ forms: [form("Settings", ["Name"])] }, { groups: tanks("Edge", "Build") }],
    );
    expect(aside).toEqual([]);
    expect(lost).toHaveLength(4);
  });

  it("takes an empty list for a reason only when the name can be nothing else", () => {
    const before = {
      links: linksTo("/files/oil-7/print", "/files/oil/print"),
    };
    const { lost, aside } = said(
      [before, { tanks: [{ name: "oil-7" }, { name: "oil" }] }],
      [{}, { tanks: [] }],
    );
    expect(aside).toEqual(["Whether something leads to /files/oil-7/print"]);
    expect(lost).toEqual(["Nothing leads to /files/oil/print any more"]);
  });

  it("does not take a state that many records have for a name", () => {
    const { lost } = said(
      [
        { forms: [form("Search", ["Late"])] },
        {
          tanks: [
            { name: "Oil", title: "Late" },
            { name: "Tar", title: "Late" },
          ],
        },
      ],
      [{ forms: [form("Search", ["Wax"])] }, { tanks: [{ name: "Wax", title: "Wax" }] }],
    );
    expect(lost).toEqual([
      'The field "Late" is not in the form "Search" any more. New there: "Wax"',
    ]);
  });

  it("holds the only form of a kind to that of another record", () => {
    const had = { tanks: tanks("Oil tank", "Tar tank") };
    const has = { tanks: tanks("Wax tank") };
    const before = [form("Edit Oil tank", ["Depth", "Owner"])];
    const after = [form("Edit Wax tank", ["Depth"])];
    expect(said([{ forms: before }, had], [{ forms: after }, has]).lost).toEqual([
      'The field "Owner" is not in the form "Edit Oil tank" any more',
    ]);
    // Nothing leads to such a form any more.
    expect(said([{ forms: before }, had], [{}, has]).lost).toEqual([
      expect.stringContaining('the form "Edit Oil tank"'),
    ]);
  });

  it("asks for the data of the record when a flow begins or ends at such a record", () => {
    const flow = (more: Partial<Flow>): Flow => ({
      goal: "Open a tank",
      start: "/tanks",
      steps: ["Oil tank"],
      end: { reads: ["Depth"] },
      ...more,
    });
    const none = 'step 1: nothing that can be pressed is named "Oil tank"';
    const had = { tanks: [{ id: "oil-1", name: "Oil tank" }] };
    const has = { tanks: [{ id: "wax-1", name: "Wax tank" }] };
    const now = { words: { "/tanks 1440": ["Wax tank"] }, links: linksTo("/tanks/:one") };
    const kindsOf = (one: Flow, why: string, after: Partial<Summary> = now) =>
      said([{}, had], [after, has], [{ flow: one, why }]).kinds;
    expect(kindsOf(flow({}), none)).toEqual(["renamed"]);
    expect(kindsOf(flow({ end: { reads: ["Oil tank"] } }), none)).toEqual(["locked"]);
    expect(kindsOf(flow({ start: "/tanks/oil-1" }), "the page is empty")).toEqual(["locked"]);
    const saves = flow({ steps: ["Save"], end: { sends: ["PUT /api/tanks/oil-1"] } });
    const unsent = "PUT /api/tanks/oil-1 was not sent";
    const kept = "Kept from the server on the way: PUT /api/tanks/wax-1";
    expect(kindsOf(saves, `${unsent}. ${kept}`)).toEqual(["locked"]);
    // Nothing was sent, the list is not there at all, or it stops at something else.
    expect(kindsOf(saves, unsent)).toEqual(["stops"]);
    expect(kindsOf(flow({}), none, {})).toEqual(["stops"]);
    expect(kindsOf(flow({}), "the page is empty")).toEqual(["stops"]);
    // Somebody has typed it, so it is not from the data.
    const types = flow({
      steps: [{ fill: "Name", with: "Oil tank" }],
      end: { reads: ["Oil tank"] },
    });
    expect(kindsOf(types, '"Oil tank" cannot be read')).toEqual(["stops"]);
  });

  it("is other data when many lists have lost most of their records, and not when one has", () => {
    const lists = (...all: string[]) =>
      Object.fromEntries(["a", "b", "c", "d", "e"].map((one, at) => [one, tanks(all[at] ?? "")]));
    const isOther = (had: Record<string, unknown>, has: Record<string, unknown>) =>
      said([{}, had], [{}, has]).behind.isOther;
    const had = lists("Oil", "Tar", "Wax", "Gas", "Ink");
    expect(isOther(had, had)).toBe(false);
    expect(isOther(had, lists("Oil", "Tar", "Wax", "Gas", "Dye"))).toBe(false);
    expect(isOther(had, lists("Oil", "Tar", "Wax", "Sap", "Dye"))).toBe(true);
    // Another record of the same name is no other data, and neither are more records than before.
    expect(isOther({ a: tanks("Oil") }, { a: tanks("Oil", "Oil") })).toBe(false);
    expect(isOther({ a: tanks("Oil") }, { a: tanks("Oil", "Tar", "Wax", "Gas") })).toBe(false);
  });
});

describe("what the record keeps of the data", () => {
  it("is nothing but names that the interface says anyway", () => {
    const rows = [
      { name: "Oil", pin: "4711", owner: { mail: "a@example.org" } },
      { name: "Tar", pin: "4712", owner: { mail: "b@example.org" } },
    ];
    const kept = listsKept(listsIn("api/tanks", { data: { items: rows, total: 2 } }), {
      labels: ["Oil"],
      others: [],
    });
    expect(kept).toEqual([
      {
        ask: "api/tanks",
        at: "data.items",
        many: 2,
        rows: [expect.stringMatching(/^[0-9a-f]{8}$/), expect.stringMatching(/^[0-9a-f]{8}$/)],
        names: ["Oil"],
        labels: ["Oil"],
      },
    ]);
  });

  it("is an address without the start of the application, and none with a secret in it", () => {
    const start = "http://localhost:4000/app";
    expect(askOf(`${start}/api/tanks?state=all`, start)).toBe("api/tanks?state=all");
    expect(askOf("http://localhost:4000/api/tanks", start)).toBe("/api/tanks");
    expect(askOf("https://api.example/tanks", start)).toBe("https://api.example/tanks");
    expect(askOf(`${start}/api/tanks?access_token=abc`, start)).toBeUndefined();
    expect(askOf(`${start}/api/tanks?author=ana`, start)).toBe("api/tanks?author=ana");
  });
});
