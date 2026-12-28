import { chromium } from "playwright";
import { expect, it } from "vitest";
import { takeCensus } from "../cli/src/census.ts";
import { type Compared, compareWiring } from "../cli/src/compare.ts";
import { wayTo } from "../cli/src/flows.ts";
import type { Place } from "../cli/src/gather.ts";
import { Addresses } from "../cli/src/routes.ts";
import type { Summary } from "../cli/src/summary.ts";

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
  } finally {
    await browser.close();
  }
}, 60_000);
