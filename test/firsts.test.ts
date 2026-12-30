import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { firstsPath } from "../cli/src/behind.ts";
import {
  FirstAnswers,
  isOtherList,
  isSameAsk,
  readFirsts,
  writeFirsts,
} from "../cli/src/firsts.ts";

const answer = (ask: string, value: unknown) => ({
  ask,
  by: "",
  on: 0,
  headers: {},
  text: JSON.stringify(value),
});

describe("whether a list has other records than at first", () => {
  const pump = (id: number, more = {}) => ({ id, name: `Pump ${id}`, ...more });

  it("is told by the keys of the records, and not by what else they say", () => {
    expect(isOtherList({ items: [pump(1)] }, { items: [pump(1, { seen: "now" })] })).toBe(false);
    expect(isOtherList({ items: [pump(1)] }, { items: [pump(2), pump(1)] })).toBe(true);
    // A page can show the first one alone.
    expect(isOtherList([pump(1), pump(2)], [pump(2), pump(1)])).toBe(true);
  });

  it("is told by everything in a record that has no key", () => {
    const visit = (at: string) => ({ at, who: "Mara" });
    expect(isOtherList([visit("09:00")], [visit("09:00")])).toBe(false);
    expect(isOtherList([visit("09:00")], [visit("09:01")])).toBe(true);
    // The person is the same in both, so their key does not tell the visits apart.
    const own = (at: string) => ({ ...visit(at), key: "mara" });
    expect(isOtherList([own("09:00"), own("09:01")], [own("09:02"), own("09:00")])).toBe(true);
  });

  it("counts lists that are empty, and lists inside of a record", () => {
    expect(isOtherList({ live: [] }, { live: [pump(1)] })).toBe(true);
    expect(isOtherList({ live: null }, { live: [] })).toBe(false);
    const alert = (sessions: number[]) => ({ id: "a", sessions: sessions.map((id) => ({ id })) });
    expect(isOtherList([alert([1])], [alert([2, 1])])).toBe(true);
  });

  it("does not come from a number beside the list", () => {
    expect(isOtherList({ items: [pump(1)], total: 1 }, { items: [pump(1)], total: 9 })).toBe(false);
  });
});

describe("whether two requests ask for the same", () => {
  const hour = 60 * 60_000;
  const noon = Date.parse("2026-12-30T12:00:00.000Z");
  const later = noon + 30 * hour;
  const isSame = (one: string, other: string) =>
    isSameAsk({ ask: one, on: noon }, { ask: other, on: later });
  const from = (time: number) =>
    `api/visits?from=${encodeURIComponent(new Date(time).toISOString())}`;

  it("is so for the same address, whatever the time", () => {
    expect(isSame(from(noon), from(noon))).toBe(true);
    expect(isSame("api/visits?page=1", "api/visits?page=2")).toBe(false);
  });

  it("is so for a time that is as long ago", () => {
    expect(isSame(from(noon - 24 * hour), from(later - 24 * hour + 2000))).toBe(true);
    expect(isSame(from(noon - 24 * hour), from(later - 48 * hour))).toBe(false);
    expect(isSame(`api/visits?from=${noon - hour}`, `api/visits?from=${later - hour}`)).toBe(true);
  });

  it("is so for the same day before", () => {
    const today = Date.parse("2026-12-30T00:00:00.000Z");
    const tomorrow = today + 24 * hour;
    expect(isSame(from(today), from(tomorrow))).toBe(true);
    expect(isSame(from(today - 24 * hour), from(tomorrow))).toBe(false);
    expect(isSame("api/visits?day=2026-12-30", "api/visits?day=2026-12-31")).toBe(true);
  });

  it("is not so for two keys that look like times", () => {
    expect(isSame("api/visits?of=1234567890", "api/visits?of=1234567891")).toBe(false);
  });
});

describe("the first answers of a server", () => {
  const firsts = () =>
    new FirstAnswers([
      answer("api/sessions?state=live", { items: [{ id: 1 }] }),
      answer("api/sessions?state=ended", { items: [] }),
      answer("api/crates", [{ id: "a", name: "North crate" }]),
    ]);

  it("tell where lists have moved, and one that was not answered again has not", () => {
    const now = new Map<string, unknown>([
      ["api/sessions?state=live", { items: [{ id: 2 }] }],
      ["api/crates", [{ id: "a", name: "North crate" }]],
    ]);
    expect(firsts().movedSince(now)).toEqual(["api/sessions"]);
    expect(firsts().movedSince(new Map())).toEqual([]);
  });

  it("are kept for every question to an address that has moved", () => {
    const root = mkdtempSync(join(tmpdir(), "livery-firsts-"));
    try {
      const all = firsts();
      expect(writeFirsts(root, new FirstAnswers(all.all, []))).toBeUndefined();
      all.only(["api/sessions"]);
      const moving = writeFirsts(root, all);
      expect(readFirsts(root, moving)?.asks).toEqual([
        "api/sessions?state=live",
        "api/sessions?state=ended",
      ]);
      const path = join(root, firstsPath);
      // Whoever changes them could hide a loss with it.
      writeFileSync(path, readFileSync(path, "utf8").replace("live", "lost"));
      expect(readFirsts(root, moving)).toBeUndefined();
      rmSync(path);
      expect(readFirsts(root, moving)).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
