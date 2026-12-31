import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Browser, chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { firstsPath } from "../cli/src/behind.ts";
import {
  FirstAnswers,
  isOtherList,
  isSameAsk,
  readFirsts,
  writeFirsts,
} from "../cli/src/firsts.ts";
import { guard } from "../cli/src/held.ts";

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
    const host = (seen: string) => ({ name: "web-1", accounts: [{ name: "ops", seen }], seen });
    expect(isOtherList([host("09:00")], [host("09:01")])).toBe(false);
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

describe("a window that is given the first answers", () => {
  let browser: Browser;
  let server: Server;
  let start: string;
  /** Another server for the data, as many applications have one. */
  let other: string;
  let asked: string[] = [];
  const all = new FirstAnswers();

  beforeAll(async () => {
    server = createServer((request, response) => {
      const { pathname } = new URL(request.url ?? "/", "http://localhost");
      if (!pathname.startsWith("/api/"))
        return response.writeHead(200, { "Content-Type": "text/html" }).end("<!doctype html>");
      if (request.method === "GET") asked.push(request.url ?? "");
      const items = [{ id: asked.length, of: request.headers["x-customer"] ?? "" }];
      const others: Record<string, unknown> = {
        "/api/files": [{ link: "https://files.example/1?X-Amz-Signature=abc" }],
        "/api/me": { access_token: "abc", rights: [] },
        "/api/parts": { items, nextPageToken: "abc" },
      };
      return response
        .writeHead(200, {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "x-customer",
          "X-Total-Count": "7",
          "X-Session-Token": "secret",
        })
        .end(JSON.stringify(others[pathname] ?? items));
    });
    await new Promise<void>((done) => server.listen(0, done));
    const { port } = server.address() as AddressInfo;
    start = `http://127.0.0.1:${port}/app`;
    other = `http://localhost:${port}`;
    browser = await chromium.launch();
  });
  afterAll(async () => {
    await browser.close();
    server.close();
  });

  /** Asks for something in a new window, one time after the other, and gives back what came. */
  const ask = async (path: string, { times = 1, headers = {}, send = false, from = all } = {}) => {
    asked = [];
    const context = await browser.newContext();
    await guard(context, { given: from.at(start), send });
    const page = await context.newPage();
    await page.goto(start);
    const came = await page.evaluate(
      async ({ path, times, headers }) => {
        const came: string[] = [];
        for (let time = 0; time < times; time++) {
          const answer = await fetch(path, { headers });
          came.push(`${answer.headers.get("x-total-count")} ${await answer.text()}`);
        }
        return came;
      },
      { path, times, headers },
    );
    // What came is kept a moment later.
    await expect.poll(() => all.asks.length).toBeGreaterThan(0);
    await page.waitForTimeout(100);
    await context.close();
    return { came, asked };
  };

  it("gets the same list as the window before", async () => {
    const { came } = await ask("/app/../api/visits?of=today");
    expect(came).toEqual(['7 [{"id":1,"of":""}]']);
    expect(all.asks).toEqual(["/api/visits?of=today"]);
    expect(all.all[0]?.headers).toEqual({
      "content-type": "application/json",
      "x-total-count": "7",
    });
    expect(await ask("/api/visits?of=today")).toEqual({ came, asked: [] });
    // With other words it is another list.
    expect((await ask("/api/visits?of=week")).asked).toEqual(["/api/visits?of=week"]);
    const { came: customer } = await ask("/api/visits?of=today", {
      headers: { "x-customer": "north" },
    });
    expect(customer).toEqual(['7 [{"id":1,"of":"north"}]']);
  });

  it("gets the list of another server too", async () => {
    const { came } = await ask(`${other}/api/crates`);
    expect(await ask(`${other}/api/crates`)).toEqual({ came, asked: [] });
  });

  it("asks the server for what works only for a while, and for what nobody may keep", async () => {
    for (const path of ["/api/files", "/api/me"]) {
      await ask(path);
      expect((await ask(path)).asked).toEqual([path]);
    }
    await ask("/api/parts");
    expect((await ask("/api/parts")).asked).toEqual([]);
  });

  it("asks the server when everything is let through, and when it waits there for news", async () => {
    expect((await ask("/api/visits?of=today", { send: true })).asked).toHaveLength(1);
    expect((await ask("/api/visits?of=today", { times: 25 })).asked).toHaveLength(5);
  });

  it("gets only the lists that move when these are known", async () => {
    all.only(["/api/visits"]);
    expect((await ask("/api/visits?of=today")).asked).toEqual([]);
    expect((await ask(`${other}/api/crates`)).asked).toEqual(["/api/crates"]);
  });

  it("gets every other list as it was first in this run, when a comparison asks", async () => {
    const from = all.repeating();
    const first = await ask("/api/boats", { from });
    expect(first.asked).toEqual(["/api/boats"]);
    expect(await ask("/api/boats", { from })).toEqual({ came: first.came, asked: [] });
    // Those that move are still given as the record has them, and the record does not get the others.
    expect((await ask("/api/visits?of=today", { from })).asked).toEqual([]);
    expect(from.asks).not.toContain("/api/boats");
    expect((await ask("/api/boats")).asked).toEqual(["/api/boats"]);
  });
});
