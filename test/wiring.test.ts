import { expect, it } from "vitest";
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
    ({ links: {}, shapes: {}, forms, submits }) as unknown as Summary;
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
