import { describe, expect, it } from "vitest";
import { compareAll, type Item } from "../cli/src/compare.ts";
import type { Fact } from "../cli/src/facts.ts";
import { type Group, groupLines, groupsOf } from "../cli/src/groups.ts";
import { placesIn } from "../cli/src/origin.ts";
import type { FieldKept, FormKept, Recorded, Summary } from "../cli/src/summary.ts";

const nothing: Summary = {
  pages: ["/boats", "/crew", "/quays"],
  shapes: { "/boats": "/boats", "/crew": "/crew", "/quays": "/quays" },
  links: {},
  forms: [],
  submits: [],
  can: {},
  counts: [],
  noughts: [],
  orders: [],
  facts: { facts: [], measured: [], notLooked: [] },
  values: [],
  words: {},
};
const widths = (...shapes: string[]) => shapes.flatMap((one) => [`${one} 1440`, `${one} 390`]);
const field = (label: string, more: Partial<FieldKept> = {}): FieldKept => ({
  label,
  kind: "text",
  required: false,
  ...more,
});
const form = (title: string, on: string, fields: FieldKept[], button = "Save"): FormKept => ({
  title,
  button,
  on: widths(on),
  fields,
  focus: "",
  over: false,
});
/** The same form, and nothing in it is marked. */
const unmarked = (one: FormKept): FormKept => ({
  ...one,
  fields: one.fields.map((it) => ({ ...it, required: false })),
});
type Submit = Summary["submits"][number];
const submit = (title: string, shape: string, more: Partial<Submit> = {}): Submit => ({
  title,
  address: shape,
  shape,
  width: 1440,
  button: "Save",
  labels: [],
  asks: [],
  steps: [],
  said: [],
  ...more,
});
const sending = (...sends: string[]): NonNullable<Submit["effect"]> => ({
  sends,
  typing: { sends: [], keeps: [] },
  keeps: [],
  goes: "/boats",
  moves: true,
  reads: [],
  says: [],
});
const lost = (before: Partial<Summary>, after: Partial<Summary>, flows: unknown[] = []): Item[] =>
  compareAll(
    {
      ...nothing,
      ...before,
      flows: flows.map((one) => ({ ...(one as object), sum: "" })),
    } as unknown as Recorded,
    { ...nothing, ...after },
    flows as Recorded["flows"],
  ).items;
const told = (items: Item[]) => {
  const { groups, single } = groupsOf(items);
  return {
    groups: groups.map(({ what, items: own }) => [what, own.length]),
    single: single.map((one) => one.what),
  };
};
const linesOf = (group: Group | undefined, items: Item[], more = {}) =>
  group ? groupLines(group, items, more).join("\n") : "";

const required = { required: true };
const boat = form("Add boat", "/boats", [
  field("Name", required),
  field("Length", required),
  field("Draught", required),
  field("Note"),
]);
const sailor = form("Add sailor", "/crew", [field("Full name", required), field("Rank")]);

describe("fields that had to be filled in", () => {
  const items = lost({ forms: [sailor, boat] }, { forms: [sailor, boat].map(unmarked) });

  it("are one group over all forms when nothing marks them, and it does not say that they can be left empty", () => {
    expect(told(items)).toEqual({
      groups: [["4 fields that had to be filled in are not marked as required any more", 4]],
      single: [],
    });
    expect(items[0]?.what).toBe(
      'The field "Full name" of the form "Add sailor" had to be filled in and is not marked as required any more. Whether the form still refuses it was not seen',
    );
    const [group] = groupsOf(items).groups;
    // The form with most of them comes first, because it is one place in the source.
    expect(group?.pages).toEqual(["/boats", "/crew"]);
    const text = linesOf(group, items, { required: 'write required="Enter a name." on each.' });
    expect(text).toContain('3 in "Add boat" on /boats: "Name", "Length" and "Draught"');
    expect(text).toContain('1 in "Add sailor" on /crew: "Full name"');
    expect(text).toContain('required="Enter a name."');
    expect(text).not.toContain("left empty now");
  });

  it("are apart when the form was sent without them", () => {
    const empty = { labels: ["Name", "Length", "Note"], isSent: true };
    const now = lost(
      { forms: [boat] },
      { forms: [unmarked(boat)], submits: [submit("Add boat", "/boats", { empty })] },
    );
    expect(told(now)).toEqual({
      groups: [["2 fields had to be filled in, and their form is sent without them now", 2]],
      single: [
        'The field "Draught" of the form "Add boat" had to be filled in and is not marked as required any more. Whether the form still refuses it was not seen',
      ],
    });
    expect(now[0]?.what).toBe(
      'The field "Name" of the form "Add boat" had to be filled in, and the form is sent without it now',
    );
  });

  it("are not called empty when the form did not go out without them", () => {
    const empty = { labels: ["Name", "Length"], isSent: false };
    const now = lost(
      { forms: [boat] },
      { forms: [unmarked(boat)], submits: [submit("Add boat", "/boats", { empty })] },
    );
    expect(now[0]?.what).toBe(
      'The field "Name" of the form "Add boat" had to be filled in and is not marked as required any more. The form did not go out while it was empty',
    );
    expect(linesOf(groupsOf(now).groups[0], now)).toContain(
      "The form did not go out while 2 of them were empty. Whether it still refuses the other one was not seen.",
    );
  });
});

describe("what a form has lost", () => {
  it("is one group for one form, with the choices behind which it can stand", () => {
    const kind = field("Kind", { kind: "choice" });
    const card = ["Number", "Month", "Holder"].map((one) => field(one));
    const old = form("New item", "/quays", [field("Name"), kind, ...card]);
    const items = lost(
      { forms: [old] },
      { forms: [form("New item", "/quays", [field("Name"), kind])] },
    );
    expect(told(items).groups).toEqual([
      ['3 fields are not in the form "New item" on /quays any more', 3],
    ]);
    const text = linesOf(groupsOf(items).groups[0], items);
    expect(text).toContain('"Number", "Month" and "Holder"');
    expect(text).toContain('"Kind" is a choice in it');
  });

  it("is one group for one form on several pages, with what the page said when nothing went out", () => {
    const add = (shape: string) => form("Add trip", shape, [field("Name")]);
    const pages = ["/boats", "/crew"];
    const before = sending("POST /api/trips with boats, name");
    const now = { ...sending(), says: ["Choose a boat."] };
    const items = lost(
      {
        forms: pages.map(add),
        submits: pages.map((one) => submit("Add trip", one, { effect: before })),
      },
      {
        forms: pages.map(add),
        submits: pages.map((one) => submit("Add trip", one, { effect: now })),
      },
    );
    const what = '"Save" of "Add trip" does not send POST /api/trips with boats, name any more';
    expect(told(items).groups).toEqual([[`${what}, on 2 pages`, 2]]);
    expect(items[0]?.what).toBe(`${what}. Nothing went out, and the page said "Choose a boat."`);
    expect(linesOf(groupsOf(items).groups[0], items)).toContain('"Choose a boat."');
  });

  it("is one group with what it sent when the form itself is not there and another one was taken for it", () => {
    const [name, words] = [field("Name"), field("Words")];
    const add = form("Add job", "/quays", [name, words]);
    const edit = form("Edit Check pumps", "/quays", [name, words, field("Zone"), field("Every")]);
    const sent = (title: string, one: string) => submit(title, "/quays", { effect: sending(one) });
    const items = lost(
      {
        forms: [add, edit],
        submits: [
          sent("Add job", "POST /api/jobs"),
          sent("Edit Check pumps", "PATCH /api/jobs/:one"),
        ],
      },
      { forms: [add], submits: [sent("Add job", "POST /api/jobs")] },
    );
    expect(told(items)).toEqual({
      groups: [
        ['The form "Edit Check pumps" of /quays was not found. 3 things of it are missing', 3],
      ],
      single: [],
    });
    expect(linesOf(groupsOf(items).groups[0], items)).toContain('"Add job"');
  });

  it("is one group when several fields take something else in the same way", () => {
    const old = form("Rules", "/quays", [
      field("Warn after", { kind: "choice" }),
      field("Call after", { kind: "choice" }),
    ]);
    const now = {
      ...old,
      fields: old.fields.map((one) => ({ ...one, kind: "number" as const })),
    };
    expect(told(lost({ forms: [old] }, { forms: [now] })).groups).toEqual([
      ["2 fields took one of several and take a number now", 2],
    ]);
  });
});

describe("links", () => {
  const link = (name = "", ...on: string[]) => ({ name, on: widths(...on) });

  it("to one kind of address are one group, and so are those that only lack what stood after the question mark", () => {
    const items = lost(
      {
        links: {
          "/boats": link("Boats", "/crew"),
          "/crew": link("Crew", "/boats"),
          "/boats?sort": link(),
          "/crew?view": link(),
          "/api/trips/20260101-ab1/film": link("Film", "/boats"),
          "/api/trips/20260102-cd2/film": link("Film", "/crew"),
          "/help": link("Help", "/boats"),
        },
      },
      { links: { "/boats": link("Boats", "/crew"), "/crew": link("Crew", "/boats") } },
    );
    expect(told(items)).toEqual({
      groups: [
        [
          "2 addresses are not reached any more with what stood after their question mark. Their pages are there",
          2,
        ],
        ["Nothing leads to 2 addresses like /api/trips/:one/film any more", 2],
      ],
      single: ['Nothing leads to /help any more (it was "Help")'],
    });
  });

  it("that share nothing stay by themselves", () => {
    const items = lost(
      { links: { "/help": link("Help", "/boats"), "/terms": link("Terms", "/crew") } },
      {},
    );
    expect(told(items).groups).toEqual([]);
    expect(told(items).single).toHaveLength(2);
  });
});

describe("facts and flows", () => {
  const measured = widths("/boats", "/crew", "/quays");
  const fact = (name: string, ...words: string[]): Fact => ({
    name,
    kind: "text",
    words,
    own: words,
    looks: [],
    unsure: [],
  });
  const facts = (...all: Fact[]) => ({
    facts: {
      facts: all,
      given: Object.fromEntries(measured.map((one) => [one, all.map((_, at) => at)])),
      measured,
      notLooked: [],
    },
  });

  it("of one page are one group, and of several pages none", () => {
    const names = ["boats: length", "crew: rank", "quays: depth"];
    const [length = "", rank = "", depth = ""] = names;
    const items = lost(
      facts(
        fact(length, "/boats 1440"),
        fact(rank, "/boats 390"),
        fact(depth, "/crew 1440", "/quays 1440"),
      ),
      facts(...names.map((one) => fact(one))),
    );
    expect(told(items)).toEqual({
      groups: [["2 things are not on /boats any more", 2]],
      single: ["quays: depth cannot be read there"],
    });
  });

  it("that could not be compared for one reason are one group after the others", () => {
    const names = ["boats: length", "crew: rank"];
    const items = lost(
      facts(...names.map((one, at) => fact(one, `/${["boats", "crew"][at]} 1440`))),
      { facts: { facts: [], measured: [], notLooked: [] } },
    );
    expect(told(items).groups).toEqual([
      ["2 things could not be compared: this page could not be opened now", 2],
    ]);
  });

  const flow = (goal: string, width: number, start: string, why: string) => ({
    goal,
    width,
    start,
    steps: 2,
    why,
  });
  const covered = (name: string) =>
    `step 1: "${name}" is there and no pointer gets to it, because something lies over it or it is outside of the window. There is "${name}"`;

  it("puts flows together that stop at the same place", () => {
    const items = lost({}, {}, [
      flow("Add boat", 390, "/boats", covered("Add boat")),
      flow("Import boats", 390, "/boats", covered("Import")),
      flow("Pay", 1440, "/crew", 'step 3: nothing that can be pressed is named "Pay"'),
      flow("Pay", 390, "/crew", 'step 3: nothing that can be pressed is named "Pay"'),
      flow("Leave", 1440, "/crew", 'step 1: nothing that can be pressed is named "Leave"'),
    ]);
    expect(told(items)).toEqual({
      groups: [
        ["2 flows stop on /boats at 390, because no pointer gets to a button", 2],
        ['"Pay" stops at 1440 and at 390 in the same way', 2],
      ],
      single: [
        '"Leave" cannot be done at 1440: step 1: nothing that can be pressed is named "Leave"',
      ],
    });
  });
});

it("keeps the name of a group when some of it has an answer, and puts the largest group first", () => {
  const small = form("Rules", "/quays", [field("Warn"), field("Call")]);
  const before = { forms: [small, boat] };
  const items = lost(before, {
    forms: [form("Rules", "/quays", [field("Other")]), unmarked(boat)],
  });
  const { groups } = groupsOf(items);
  expect(groups.map((one) => one.items.length)).toEqual([3, 2]);
  const [first] = groups;
  const rest = items.filter((one) => one.id !== first?.items[0]);
  expect(groupsOf(rest).groups.map((one) => one.id)).toContain(first?.id);
  expect(first?.id).toMatch(/^g[a-z0-9]{1,4}$/);
});

describe("the place in the source", () => {
  const files = {
    "src/crew.tsx": 'const title = "Add sailor";\n<Field label="Full name" />',
    "src/boats.tsx": '// Add boat\n<FormPage title={t("Add boat")}>\n<Field label="Name" />',
    "src/words.ts": 'export const words = { "Add boat": "Boot", Name: "Name" };',
    "src/other.tsx": '<FormPage title="Add boat"></FormPage>',
    "src/style/form.tsx": '<b title="Add boat"></b>',
  };
  const ran = { "/boats": ["src/boats.tsx", "src/words.ts", "src/style/form.tsx"] };

  it("is the file that runs on the page and has the title and most of the fields of the form", () => {
    const at = placesIn({ files, ran, without: ["src/style"] });
    expect(at("Add boat", ["Name", "Length"], "/boats")).toBe("src/boats.tsx:2");
    expect(at("Add sailor", ["Full name"], "/crew")).toBe("src/crew.tsx:1");
  });

  it("is not a file of every page that only has the words of the title", () => {
    const main = { ...files, "src/main.tsx": 'const name = "Skerry";' };
    const all = { "/boats": ["src/main.tsx", "src/boats.tsx"], "/crew": ["src/main.tsx"] };
    const at = placesIn({ files: main, ran: all, without: [] });
    expect(at("Skerry", ["Length"], "/boats")).toBeUndefined();
    // The labels tell it then.
    expect(at("Skerry", ["Name"], "/boats")).toBe("src/boats.tsx:3");
  });

  it("has the line of the title that is nearest to the fields", () => {
    const list = '<Button>{t("Add sailor")}</Button>';
    const own = '<Form title="Add sailor">\n<Field label="Full name" />';
    const at = placesIn({ files: { "src/crew.tsx": `${list}\n\n${own}` }, ran: {}, without: [] });
    expect(at("Add sailor", ["Full name"], "/crew")).toBe("src/crew.tsx:3");
  });

  it("has no line when the title stands on several and no label tells which", () => {
    const twice = {
      "src/crew.tsx": '<Button>{t("Add sailor")}</Button>\n<Form title="Add sailor" />',
    };
    const at = placesIn({ files: twice, ran: {}, without: [] });
    expect(at("Add sailor", ["Full name"], "/crew")).toBe("src/crew.tsx");
  });

  it("is not named when two files fit as well, or none", () => {
    const at = placesIn({ files, ran: {}, without: ["src/style"] });
    expect(at("Add boat", [], "/boats")).toBeUndefined();
    expect(at("Add quay", ["Depth"], "/quays")).toBeUndefined();
  });
});
