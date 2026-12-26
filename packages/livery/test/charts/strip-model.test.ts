import { expect, test } from "vitest";
import { readModel } from "../../dist/components/status-strip/model.js";

type Props = Parameters<typeof readModel>[0];
type Status = Props["items"][number]["status"];

const days = (statuses: readonly Status[], from = Date.parse("2026-03-01T00:00:00Z")) =>
  statuses.map((status, index) => ({
    id: String(index),
    start: new Date(from + index * 86_400_000).toISOString().slice(0, 10),
    status,
  }));
const iso = (instant: number) =>
  Number.isNaN(instant) ? "unknown" : new Date(instant).toISOString().slice(0, 10);

test("one tick for each interval while there is room", () => {
  const model = readModel({ items: days(["success", "danger", "neutral"]) }, 100, "UTC");
  expect(model.places.map(({ status }) => status)).toEqual(["success", "danger", "neutral"]);
  expect(model.places.map(({ start, end }) => [iso(start), iso(end)])).toEqual([
    ["2026-03-01", "2026-03-02"],
    ["2026-03-02", "2026-03-03"],
    ["2026-03-03", "2026-03-04"],
  ]);
  expect(model).toMatchObject({ gaps: 0, missing: 0 });
});

test("neighbours share a tick with the worst of them, the newest ones a full one", () => {
  const items = days(["warning", "success", "neutral", "success", "danger"]);
  const model = readModel({ items }, 3, "UTC");
  expect(model.places.map(({ status, items: inside }) => [status, inside.length])).toEqual([
    ["warning", 1],
    ["neutral", 2],
    ["danger", 2],
  ]);
  expect(iso(model.places[1]?.end ?? Number.NaN)).toBe("2026-03-04");
});

test("what was not measured is at the start, and the scale begins with it", () => {
  const model = readModel({ items: days(["success", "success"]), slots: 10 }, 100, "UTC");
  expect(model).toMatchObject({ gaps: 8, missing: 8 });
  expect([iso(model.start), iso(model.last)]).toEqual(["2026-02-21", "2026-03-02"]);
  const crowded = readModel({ items: days(["success", "success"]), slots: 10 }, 5, "UTC");
  expect(crowded).toMatchObject({ gaps: 4, missing: 8 });
  expect(crowded.places).toHaveLength(1);
});

test("fewer slots than intervals leave none out", () => {
  const model = readModel({ items: days(["success", "success"]), slots: 1 }, 100, "UTC");
  expect(model).toMatchObject({ gaps: 0, missing: 0 });
  expect(model.places).toHaveLength(2);
});

test("a single moment does not say when the empty places begin", () => {
  const items = [{ id: "a", start: "2026-03-01T10:00:00Z", status: "success" as const }];
  expect(readModel({ items, slots: 3 }, 100, "UTC").start).toBeNaN();
  expect(readModel({ items: [], slots: 3 }, 100, "UTC").places).toEqual([]);
});
