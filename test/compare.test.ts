import { describe, expect, it } from "vitest";
import { compareAll } from "../cli/src/compare.ts";
import type { Fact } from "../cli/src/facts.ts";
import type { Recorded, Summary } from "../cli/src/summary.ts";

const nothing: Summary = {
  pages: ["/machines", "/machines/web-1"],
  shapes: { "/machines": "/machines", "/machines/web-1": "/machines/:one" },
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
/** An interface in which these places show the address of a machine, on a desk and on a phone. */
const showing = (...words: string[]): Summary => {
  const address: Fact = {
    name: "machines: address",
    kind: "text",
    words,
    own: words,
    looks: [],
    unsure: [],
  };
  const spots = ["/machines", "/machines/:one"].flatMap((one) => [`${one} 1440`, `${one} 390`]);
  const given = Object.fromEntries(spots.map((one) => [one, [0]]));
  return { ...nothing, facts: { facts: [address], given, measured: spots, notLooked: [] } };
};
const lossesOf = (before: Summary, after: Summary) =>
  compareAll({ ...before, flows: [] } as unknown as Recorded, after, []).items.map(
    ({ state, where, now }) => ({ state, where, now }),
  );

describe("a column that a list leaves out on a phone", () => {
  const all = ["/machines 1440", "/machines 390"];

  it("is lost when only a desk shows it on another page", () => {
    expect(lossesOf(showing(...all), showing("/machines 1440", "/machines/:one 1440"))).toEqual([
      { state: "gone", where: ["/machines 390"], now: [] },
    ]);
  });

  it("is on another page when a phone shows it there", () => {
    expect(
      lossesOf(
        showing(...all),
        showing("/machines 1440", "/machines/:one 1440", "/machines/:one 390"),
      ),
    ).toEqual([{ state: "moved", where: ["/machines 390"], now: ["/machines/:one"] }]);
  });

  it("is asked for once when it is gone at both widths and stands at both on the same page", () => {
    expect(lossesOf(showing(...all), showing("/machines/:one 1440", "/machines/:one 390"))).toEqual(
      [{ state: "moved", where: all.toSorted(), now: ["/machines/:one"] }],
    );
  });
});
