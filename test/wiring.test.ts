import { chromium } from "playwright";
import { expect, it } from "vitest";
import { takeCensus } from "../cli/src/census.ts";
import { type Compared, compareWiring } from "../cli/src/compare.ts";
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
