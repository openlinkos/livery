import { describe, expect, it } from "vitest";
import { composeText, pagesOf } from "../cli/src/compose.ts";
import type { Place } from "../cli/src/gather.ts";

const recipes = ["overview", "list", "object", "single", "form", "settings", "sign-in"];
const frame = ["Orders", "People", "Sign out"];

interface On {
  search?: boolean;
  columns?: string[];
  facts?: string[];
  /** The name of the button that sends the form, and its fields. */
  form?: [string, string[]];
  headings?: string[];
  buttons?: string[];
  recipe?: string;
}
/** A page as the browser has read it, with the frame that every page has. */
const page = (shape: string, on: On): Place => {
  const { search, columns = [], facts = [], form, headings = [], buttons = [], recipe } = on;
  return {
    address: shape.replace(":one", "a-17"),
    shape,
    width: 1440,
    kind: "page",
    ...(recipe && { recipe }),
    names: { buttons: [...frame, ...buttons], headings, fields: form?.[1] ?? [] },
    census: {
      ...(search && { search: "#search" }),
      sorts: columns.map((label) => ({ label })),
      values: facts.map((label) => ({ label, values: ["one"] })),
      counts: [],
      rows: [],
      forms: form ? [{ submit: { name: form[0] } }] : [],
      fields: (form?.[1] ?? []).map((label) => ({ form: 0, label })),
    },
  } as unknown as Place;
};

const places = [
  page("/", { headings: ["Overview", "Late"] }),
  page("/orders", {
    search: true,
    columns: ["Order", "Due"],
    headings: ["Orders"],
    buttons: ["Add order", "Order", "Due"],
  }),
  page("/orders?state", { search: true, columns: ["Order", "Due"], headings: ["Orders"] }),
  // It opens beside the list, so everything of the list is on it too.
  page("/orders/:one", {
    search: true,
    columns: ["Order", "Due"],
    headings: ["Orders", "Lamp", "Items", "29 Dec 2026, 06:00"],
    buttons: ["Add order", "Approve", "Notes 3"],
  }),
  page("/orders/new", { form: ["Add", ["Name", "Due", "Place"]], headings: ["Orders"] }),
  page("/people", { search: true, headings: ["People"] }),
  page("/people/ada", { facts: ["Role", "Team"], buttons: ["Edit"] }),
  page("/people/bo", { facts: ["Role", "Team"], buttons: ["Edit"] }),
  page("/mail", { form: ["Save", ["Server", "Port", "Sender"]], headings: ["Mail"] }),
  page("/sign-in", { headings: ["Overview", "Late"] }),
];
const project = { signIn: { at: "/app/sign-in", steps: [] } };

describe("the pages of a plan", () => {
  const all = pagesOf(places, recipes, project, false);
  const at = (address: string) => all.find((one) => one.page === address);

  it("have each a recipe from what stands on them, when no style has drawn them", () => {
    expect(Object.fromEntries(all.map((one) => [one.page, one.recipe]))).toEqual({
      "/": "overview",
      "/mail": "settings",
      "/orders": "list",
      "/orders/:one": "object",
      "/orders/new": "form",
      "/people": "list",
      "/people/ada": "object",
      "/people/bo": "object",
      "/sign-in": "sign-in",
    });
  });

  it("say what needs a place, without the frame and without the list behind an object", () => {
    expect(at("/orders")?.holds).toEqual(["a search", "columns: Order, Due", "buttons: Add order"]);
    expect(at("/orders/:one")?.holds).toEqual(["parts: Items", "buttons: Approve, Notes"]);
    expect(at("/people/ada")?.holds).toEqual(["facts: Role, Team", "buttons: Edit"]);
    expect(at("/mail")?.holds).toEqual(['a form with 3 fields and "Save"']);
  });

  it("are all in the text, and those of one kind share a line", () => {
    const said = composeText(all).join("\n");
    for (const one of all) expect(said).toContain(one.page);
    expect(said).toContain("  object (3 pages)\n");
    expect(said).toContain("/people/ada, /people/bo  facts: Role, Team");
  });

  it("have the recipe of their component when a style has drawn them", () => {
    const drawn = [
      page("/loans", { recipe: "list" }),
      page("/loans?new", { recipe: "form" }),
      page("/loans?new", { recipe: "form" }),
      page("/loans?state", { recipe: "list" }),
      page("/desk", {}),
    ];
    expect(pagesOf(drawn, recipes, {}, true).map((one) => [one.page, one.recipe])).toEqual([
      ["/desk", undefined],
      ["/loans", "list"],
      ["/loans?new", "form"],
    ]);
    // What a project says about its page counts more than what the page looks like.
    const kinds = { "/desk": "overview" };
    expect(pagesOf(drawn, recipes, { kinds }, true)[0]?.recipe).toBe("overview");
  });
});
