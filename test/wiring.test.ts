import { chromium } from "playwright";
import { expect, it } from "vitest";
import { takeCensus } from "../cli/src/census.ts";
import { type Compared, compareWiring } from "../cli/src/compare.ts";
import { wayTo } from "../cli/src/flows.ts";
import type { Place } from "../cli/src/gather.ts";
import { Addresses } from "../cli/src/routes.ts";
import { type Summary, targetOf } from "../cli/src/summary.ts";

const links = (...names: string[]) => names.map((one) => `/app/${one}`);

it("opens every page of an application that stands below a base", () => {
  // The source says /orders, because what stands before it is added in one place.
  const pages = ["orders", "people", "boats", "tides", "reports"];
  const addresses = new Addresses(pages.map((one) => `/${one}`));
  expect(addresses.choose(links(...pages))).toEqual(links(...pages));
  expect(addresses.shapeOf("/app/orders").key).toBe("/app/orders");
  expect(addresses.isObject("/app/orders")).toBe(false);
  // Of many objects it still takes two.
  const orders = links("orders/rope", "orders/buoy", "orders/anchor", "orders/chain", "orders/net");
  expect(addresses.choose(orders)).toEqual(orders.slice(0, 2));
  expect(addresses.isObject("/app/orders/rope")).toBe(true);
  // An object can be named in the query as well. A time, a kind or an order is no object.
  const asked = links("boats?id=b-17f3a0", "boats?id=b-28c1d4", "boats?id=b-39e2b5");
  expect(addresses.choose(asked)).toEqual(asked.slice(0, 2));
  const kinds = links(
    "boats?kind=sail",
    "boats?kind=row",
    "boats?at=2026-05-04",
    "boats?at=2026-05-05",
  );
  expect(addresses.choose(kinds)).toEqual([kinds[0], kinds[2]]);
});

it("does not take the button of another form for the one that it looks for", () => {
  const form = (label: string, button: string) => ({
    title: "Boats",
    button,
    on: ["/boats 1440"],
    over: true,
    fields: [{ label, kind: "text" as const, required: false, choices: [] }],
  });
  const submit = (label: string, button: string, sends: string) => ({
    title: "Boats",
    address: "/boats",
    shape: "/boats",
    width: 1440,
    button,
    labels: [label],
    asks: [],
    steps: [],
    said: [],
    effect: {
      sends: [sends],
      typing: { sends: [], keeps: [] },
      keeps: [],
      goes: "/boats",
      moves: false,
      reads: [],
      says: [],
    },
  });
  const add = [form("Name", "Add boat"), submit("Name", "Add boat", "POST /api/boats")] as const;
  const load = [form("Lines", "Check"), submit("Lines", "Check", "POST /api/load")] as const;
  const summary = (forms: unknown[], submits: unknown[]) =>
    ({ pages: [], links: {}, shapes: {}, forms, submits }) as unknown as Summary;
  const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
  // The form is there, and nobody could send it: that is no reason to say that it sends something else.
  compareWiring(
    summary([add[0], load[0]], [add[1], load[1]]),
    summary([add[0], load[0]], [add[1]]),
    result,
  );
  expect(result.items.map(({ state, what }) => [state, what])).toEqual([
    ["unseen", 'What "Check" of "Boats" does'],
  ]);
});

it("knows a form again whose title has the name of another record now", () => {
  const form = (title: string) => ({
    title,
    button: "Save",
    on: ["/items/:one 1440"],
    over: true,
    focus: "",
    fields: [{ label: "Place", kind: "choice" as const, required: false }],
  });
  const submit = (title: string, sends: string) => ({
    title,
    shape: "/items/:one",
    width: 1440,
    button: "Save",
    labels: ["Place"],
    asks: [],
    effect: {
      sends: [sends],
      typing: { sends: [], keeps: [] },
      keeps: [],
      goes: "/items/:one",
      moves: false,
      reads: [],
      says: [],
    },
  });
  const places = "Places of Wi-Fi";
  const summary = (forms: unknown[], submits: unknown[]) =>
    ({ pages: [], links: {}, shapes: {}, forms, submits }) as unknown as Summary;
  const compare = (now: unknown[]) => {
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    const before = summary([form(places)], [submit(places, "POST /api/items with ids, place")]);
    compareWiring(before, summary([form(places), form("Places of Mail")], now), result);
    return result.items.map(({ state, what }) => [state, what]);
  };
  // Both records were opened, and the form of one of them was sent.
  expect(compare([submit("Places of Mail", "POST /api/items with ids, place")])).toEqual([]);
  // The form of the same record says what became of it.
  const less = submit(places, "POST /api/items with ids");
  expect(compare([submit("Places of Mail", "POST /api/items with ids, place"), less])).toEqual([
    ["gone", expect.stringContaining('"Save" of "Places of Wi-Fi" sends')],
  ]);
});

it("does not call something lost on a page where not everything was pressed", () => {
  const field = (label: string) => ({ label, kind: "text" as const, required: false });
  const form = (title: string, page: string, ...labels: string[]) => ({
    title,
    button: "Save",
    on: [`${page} 1440`],
    over: true,
    focus: "",
    fields: labels.map(field),
  });
  const lead = { "/reports": { name: "Reports", on: ["/boats 1440"] } };
  const before = {
    pages: [],
    links: lead,
    shapes: {},
    submits: [],
    forms: [form("Boat", "/boats", "Name", "Length"), form("Crew", "/crew", "Name", "Rank")],
  } as unknown as Summary;
  // A form of another page has a field with the same name, and is another form all the same.
  const after = {
    pages: [],
    links: {},
    shapes: {},
    submits: [],
    forms: [form("Harbour", "/harbours", "Name")],
  } as unknown as Summary;
  const compare = (unpressed: string[]) => {
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    compareWiring(before, after, result, unpressed);
    return result.items.map(({ state, what }) => `${state}: ${what}`);
  };
  expect(compare([])).toEqual([
    'gone: Nothing leads to /reports any more (it was "Reports")',
    'gone: The field "Length" is not in the form "Boat" any more',
    'gone: The field "Rank" is not in the form "Crew" any more',
  ]);
  expect(compare(["/boats"])).toEqual([
    "unseen: Whether something leads to /reports",
    'unseen: Everything in the form "Boat"',
    'gone: The field "Rank" is not in the form "Crew" any more',
  ]);
});

it("does not take the form that changes something for the one that adds it", () => {
  const form = (title: string, button: string, ...labels: string[]) => ({
    title,
    button,
    on: ["/groups 1440"],
    over: true,
    focus: "",
    fields: labels.map((label) => ({ label, kind: "text", required: false })),
  });
  const summary = (...forms: unknown[]) =>
    ({ pages: [], links: {}, shapes: {}, submits: [], forms }) as unknown as Summary;
  const change = form("Change Data", "Save", "Name", "Above", "Note");
  const compare = (now: unknown) => {
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    const before = summary(form("Add a group", "Add", "Name", "Above", "Note"), change);
    compareWiring(before, summary(now, change), result);
    return result.items.map(({ state, what }) => `${state}: ${what}`);
  };
  // The other form has every field that this one had, and so it is more like it than what is left of it.
  expect(compare(form("Add a group", "Add", "Above", "Note"))).toEqual([
    'gone: The field "Name" is not in the form "Add a group" any more',
  ]);
  expect(compare(form("Add a group", "Add", "Name", "Above", "Note"))).toEqual([]);
});

it("says that a form was not seen where it was, when only its fields are somewhere else", () => {
  const form = (title: string, page: string) => ({
    title,
    button: "",
    on: [`${page} 1440`],
    over: false,
    focus: "",
    fields: ["By person", "By kind"].map((label) => ({ label, kind: "choice", required: false })),
  });
  const summary = (...forms: unknown[]) =>
    ({ pages: [], links: {}, shapes: {}, submits: [], forms }) as unknown as Summary;
  const differences = (now: unknown) => {
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    compareWiring(summary(form("Changes", "/changes")), summary(now), result);
    return result.differences;
  };
  expect(differences(form("Changes", "/log"))).toEqual([
    'the form "Changes" is on /log at 1440 now',
  ]);
  expect(differences(form("Filter", "/commands"))).toEqual([
    'the form "Changes" was not seen on /changes, and one with its fields is on /commands at 1440',
  ]);
});

it("does not take the part of a form that a phone shows for the whole form", () => {
  const form = (title: string, button: string, width: number, ...labels: string[]) => ({
    title,
    button,
    on: [`/visits ${width}`],
    over: false,
    focus: "",
    fields: labels.map((label) => ({ label, kind: "choice", required: false })),
  });
  const summary = (...forms: unknown[]) =>
    ({ pages: [], links: {}, shapes: {}, submits: [], forms }) as unknown as Summary;
  const filters = ["Person", "Way", "Result"];
  const old = { ...form("Visits", "", 1440, ...filters), on: ["/visits 1440", "/visits 390"] };
  const compare = (...now: unknown[]) => {
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    compareWiring(summary(old), summary(...now), result);
    return result.items.map((one) => one.what);
  };
  // With a time in the address a phone shows only this one, and the others stand behind a button.
  const part = form("Visits", "", 390, "Time");
  const day = { label: "Way", kind: "day", required: false };
  part.fields.push(day);
  expect(compare(part, form("Visits", "Show", 1440, "Time", ...filters))).toEqual([]);
  // Each width can have something that the other has not.
  const both = [form("Visits", "", 390, "Person"), form("Visits", "Show", 1440, "Way", "Result")];
  expect(compare(...both)).toEqual([]);
  expect(compare(part, form("Visits", "Show", 1440, "Time", "Person", "Way"))).toEqual([
    'The field "Result" is not in the form "Visits" any more. New there: "Time"',
  ]);
  // Two forms that stand beside each other are two forms, whatever title they have.
  const beside = [
    form("Visits", "", 1440, "Person", "Way"),
    form("Visits", "Load", 1440, "Result"),
  ];
  expect(compare(...beside)).toEqual(['The field "Result" is not in the form "Visits" any more']);
});

it("does not take a choice for the button that sends a form, whatever its name is", async () => {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage();
    const choice = (name: string) =>
      `<button type="button" role="combobox" aria-expanded="false" aria-label="${name}">All</button>`;
    await tab.setContent(`<main><h1>Visits</h1>${choice("Person")}${choice("Sign in to")}</main>`);
    const { fields, forms } = await tab.evaluate(takeCensus, []);
    expect(fields.map((one) => one.label)).toEqual(["Person", "Sign in to"]);
    expect(forms.map((one) => [one.title, one.submit])).toEqual([["Visits", null]]);
  } finally {
    await browser.close();
  }
}, 60_000);

it("takes two filters at once for there when each of them can be set", () => {
  const summary = (links: Summary["links"]) =>
    ({ pages: ["/log"], links, shapes: {}, forms: [], submits: [] }) as unknown as Summary;
  const lost = (before: Summary["links"], after: Summary["links"]) => {
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    compareWiring(summary(before), summary(after), result);
    return result.items.map((one) => one.what);
  };
  // Whoever goes through an interface sets some filters one after the other, and never all of them in every order.
  const pressed = { "/log?range&result": { name: "", on: [] } };
  const range = { "/log?range": { name: "Today", on: ["/ 1440"] } };
  const result = { "/log?page&result": { name: "", on: [] } };
  expect(lost(pressed, { ...range, ...result })).toEqual([]);
  expect(lost(pressed, range)).toEqual(["Nothing leads to /log?range&result any more"]);
  // The same filters of another list say nothing of this one.
  expect(lost(pressed, { ...range, "/jobs?result": { name: "", on: [] } })).toHaveLength(1);
  // A link that sets both at once is a way that somebody takes, and it is gone.
  const link = { "/log?range&result": { name: "Failed today", on: ["/ 1440"] } };
  expect(lost(link, { ...range, ...result })).toEqual([
    'Nothing leads to /log?range&result any more (it was "Failed today")',
  ]);
});

it("finds a field again whose label says more or less, and a box that has become one of several", () => {
  const field = (label: string, kind: string, options?: string[]) => ({
    label,
    kind,
    required: false,
    ...(options && { options }),
  });
  const lost = (before: unknown[], after: unknown[]) => {
    const form = (fields: unknown[]) =>
      ({
        pages: [],
        links: {},
        shapes: {},
        submits: [],
        forms: [{ title: "", button: "", on: ["/log 1440"], over: false, focus: "", fields }],
      }) as unknown as Summary;
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    compareWiring(form(before), form(after), result);
    return result.items.map((one) => one.what);
  };
  const name = field("Name", "text");
  const filter = field("Filter by person", "choice");
  expect(lost([name, filter], [name, field("Person", "choice")])).toEqual([]);
  expect(lost([name, field("按用户筛选", "choice")], [name, field("用户", "choice")])).toEqual([]);
  // With two of them nobody can say which one it is, and a field that was there before is itself.
  const two = [field("Person", "choice"), field("Person in charge", "choice")];
  expect(lost([name, field("Filter by person in charge", "choice")], [name, ...two])).toHaveLength(
    1,
  );
  expect(lost([name, two[0], filter], [name, two[0]])).toHaveLength(1);
  // What one types in has another meaning with another label.
  expect(lost([name, field("Signing key", "text")], [name, field("Key", "text")])).toHaveLength(1);
  const ada = field("Ada Lovelace ada", "yes-no");
  expect(lost([name, ada], [name, field("ada · Ada Lovelace", "yes-no")])).toEqual([]);
  const quays = ["North 3", "South 2"];
  const boxes = quays.map((one) => field(one, "yes-no"));
  expect(lost([name, ...boxes], [name, field("Quays", "choices", ["North", "South"])])).toEqual([]);
  expect(lost([name, field("Quays", "choices", quays)], [name, ...boxes])).toEqual([]);
  expect(lost([name, field("Quays", "choices", quays)], [name, boxes[0]])).toHaveLength(1);
});

it("finds what an address showed when its value has another name, and the links of other rows", () => {
  const summary = (links: Summary["links"], shapes: Summary["shapes"]) =>
    ({ pages: [], links, shapes, forms: [], submits: [] }) as unknown as Summary;
  const compare = (before: Summary, after: Summary) => {
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    compareWiring(before, after, result);
    return { lost: result.items.map((one) => one.what), differences: result.differences };
  };
  const at = (address: string) => ({ [address]: "/boats" });
  const by = (target: string) => ({ [target]: { name: "", on: [] } });
  const before = summary(by("/boats?view"), at("/boats?view=late"));
  const after = (value: string) =>
    summary(by("/boats?group"), { ...at("/boats?view=late"), ...at(`/boats?group=${value}`) });
  expect(compare(before, after("late"))).toEqual({
    lost: [],
    differences: ["What /boats?view showed is at /boats?group now"],
  });
  expect(compare(before, after("ready")).lost).toHaveLength(1);
  // One that asks for more shows less than that.
  const more = summary(by("/boats?group&quay"), {
    ...at("/boats?view=late"),
    ...at("/boats?group=late&quay=north"),
  });
  expect(compare(before, more).lost).toHaveLength(1);
  // The file of each object has an address of its own, and it is the same file for all of them.
  const objects = { "/boats/n-17": "/boats/:one", "/boats/n-18": "/boats/:one" };
  expect(targetOf("/api/boats/n-17/file", objects, [])).toBe("/api/boats/:one/file");
  const on = ["/boats 1440"];
  const sites = ["https://north.example.org/", "https://south.example.org/"];
  const row = (one = "") => ({ [one]: { name: "Open", on } });
  const rows = summary({ ...row(sites[0]), ...row(sites[1]) }, {});
  // A button in each row leads there now, and one of a kind is pressed.
  expect(compare(rows, summary(by(sites[0] ?? ""), {})).lost).toEqual([]);
  expect(compare(rows, summary({}, {})).lost).toHaveLength(2);
});

it("says what a form does not say, and does not call it a loss that it sends more", () => {
  const form = {
    title: "Boat",
    button: "Save",
    on: ["/boats 1440"],
    over: true,
    focus: "",
    fields: [{ label: "Name", kind: "text", required: true }],
  };
  const submit = (sends: string, silent: boolean) => ({
    title: "Boat",
    shape: "/boats",
    width: 1440,
    button: "Save",
    labels: ["Name"],
    silent,
    effect: {
      sends: [sends],
      typing: { sends: [], keeps: [] },
      keeps: [],
      goes: "/boats",
      moves: false,
      reads: [],
      says: [],
    },
  });
  const compare = (sends: string, silent: boolean, required: boolean) => {
    const summary = (one: unknown, fields: unknown[]) =>
      ({
        pages: [],
        links: {},
        shapes: {},
        forms: [{ ...form, fields }],
        submits: [one],
      }) as unknown as Summary;
    const result = { there: { wiring: 0 }, items: [], differences: [] } as unknown as Compared;
    compareWiring(
      summary(submit("POST /api/boats with name, quay", false), form.fields),
      summary(submit(sends, silent), [{ label: "Name", kind: "text", required }]),
      result,
    );
    return { lost: result.items.map((one) => one.what), differences: result.differences };
  };
  const more = "POST /api/boats with length, name, quay";
  expect(compare(more, false, true)).toEqual({
    lost: [],
    differences: [`"Save" of "Boat" sends "${more}" and sent "POST /api/boats with name, quay"`],
  });
  expect(compare("POST /api/boats with name", false, true).lost).toHaveLength(1);
  expect(compare("POST /api/boats with name, quay", true, false).lost).toEqual([
    'Nothing says any more that the field "Name" of the form "Boat" has to be filled in',
    '"Save" of "Boat" can be pressed while something is missing. Nothing happens then, and nothing says what is missing',
  ]);
});

it("names what leads to the end of a flow now when a step has another name", () => {
  const place = (shape: string, width: number, to: string, name: string) => ({
    shape,
    width,
    census: { links: [{ to, name }] },
  });
  const places = [
    place("/vault", 1440, "/vault/tools/generator?from=list", "Tools"),
    place("/vault", 390, "/vault/tools/generator", "More tools"),
    place("/people", 1440, "/vault/tools/generator", "New password"),
  ] as unknown as Place[];
  const flow = { goal: "Make a password", start: "/vault", steps: ["Generator"] };
  const end = { at: "/vault/tools/generator" };
  const way = (width: number, more = {}) => wayTo(places, { ...flow, end, ...more }, width);
  expect(way(1440)).toBe("Tools");
  expect(way(390)).toBe("More tools");
  expect(way(1440, { start: "/people?team=2" })).toBe("New password");
  expect(way(1440, { start: "/" })).toBeUndefined();
  expect(way(1440, { end: { reads: ["Password"] } })).toBeUndefined();
});

it("does not take the place in which one looks for a page for a field", async () => {
  const look = (more: string) =>
    `<main><h1>Boats</h1></main><dialog open aria-label="Go to">
      <input role="combobox" aria-label="Go to" aria-expanded="true" aria-controls="all"><kbd>Esc</kbd>
      <div role="listbox" id="all"><div role="option">Boats</div><div role="option">Crew</div></div>${more}</dialog>`;
  const browser = await chromium.launch();
  const read = async (html: string) => {
    const tab = await browser.newPage();
    await tab.setContent(html);
    return (await tab.evaluate(takeCensus, [])).fields.map((one) => one.label);
  };
  try {
    expect(await read(look(""))).toEqual([]);
    expect(await read(look('<button aria-label="Close"></button>'))).toEqual([]);
    // Here somebody chooses one and sends it, or fills in more than that.
    expect(await read(look("<button>Add</button>"))).toEqual(["Go to"]);
    expect(await read(look("<label>Note <input></label>"))).toEqual(["Go to", "Note"]);
  } finally {
    await browser.close();
  }
}, 60_000);

it("reads the same form in a dialog and in a panel that has its name", async () => {
  const boxes = ["North", "South", "Quay"].map(
    (one) => `<label><input type="checkbox"> ${one}</label>`,
  );
  const form = `<h2 id="name">Add boat</h2><form><label>Name <input></label>${boxes.join("")}
    <fieldset><legend>Days</legend>${boxes.join("")}</fieldset><button>Add</button></form>`;
  const page = (around: string) =>
    `<main><h1>Boats</h1><section>${around.replace("form", form)}</section></main>`;
  const browser = await chromium.launch();
  const read = async (html: string) => {
    const tab = await browser.newPage();
    await tab.setContent(html);
    const { fields, forms } = await tab.evaluate(takeCensus, []);
    return {
      titles: forms.map((one) => one.title),
      fields: fields.map(({ label, kind, form }) => [label, kind, form]),
    };
  };
  try {
    const dialog = await read(page('<div role="dialog" aria-labelledby="name">form</div>'));
    expect(dialog).toEqual({
      titles: ["Add boat"],
      fields: [
        ["Name", "text", 0],
        ["North", "yes-no", 0],
        ["South", "yes-no", 0],
        ["Quay", "yes-no", 0],
        // Boxes that have a name together inside of the form are one field.
        ["Days", "choices", 0],
      ],
    });
    expect(await read(page('<div role="group" aria-labelledby="name">form</div>'))).toEqual(dialog);
    // A browser takes what a field is labelled by before the name that it gives itself, as long as it is there.
    const units = ["wait", "gone"].map((id) => `<input aria-label="Unit" aria-labelledby="${id}">`);
    const { fields } = await read(`<main><b id="wait">Wait</b>${units.join("")}</main>`);
    expect(fields.map(([label]) => label)).toEqual(["Wait", "Unit"]);
  } finally {
    await browser.close();
  }
}, 60_000);
