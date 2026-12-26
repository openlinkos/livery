import { Terminal as XTerm } from "@xterm/xterm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Finder, type Found } from "../dist/components/terminal/finder.js";

let terminal: XTerm;
let finder: Finder;
let found: Found;
const write = (data: string) => new Promise<void>((resolve) => terminal.write(data, resolve));
/** Longer than the finder waits before it reads what is new. */
const soon = () => new Promise((resolve) => setTimeout(resolve, 200));
/** How many lines were searched meanwhile. */
async function searched(run: () => Promise<void>) {
  const spy = vi.spyOn(String.prototype, "matchAll");
  await run();
  await soon();
  const { length } = spy.mock.calls;
  spy.mockRestore();
  return length;
}

beforeEach(() => {
  terminal = new XTerm({ allowProposedApi: true, cols: 40, rows: 10, scrollback: 1000 });
  terminal.open(document.body.appendChild(document.createElement("div")));
  finder = new Finder(terminal, (now) => {
    found = now;
  });
});
afterEach(() => {
  finder.dispose();
  terminal.dispose();
  document.body.replaceChildren();
});

test("only what is new and what is on the screen is searched again", async () => {
  await write("ready\r\n".repeat(900));
  const all = await searched(async () => finder.search("ready"));
  expect(all).toBeGreaterThan(900);
  expect(found.count).toBe(900);
  const one = await searched(() => write("ready\r\n"));
  expect(one).toBeLessThanOrEqual(12);
  expect(found).toEqual({ count: 901, current: 900 });
});

test("lines that are dropped at the start take their matches along", async () => {
  await write("one\r\n");
  await write("two\r\n".repeat(500));
  finder.search("one");
  expect(found).toEqual({ count: 1, current: 1 });
  // It goes on from where a person has come to.
  finder.search("two");
  expect(found).toEqual({ count: 500, current: 9 });
  await write("three\r\n".repeat(800));
  await soon();
  // 1000 lines, and the screen.
  expect(found.count).toBe(1010 - 800 - 1);
  finder.search("one");
  expect(found.count).toBe(0);
});

test("a program that empties the screen, or takes all of it, is followed", async () => {
  await write("ready\r\nready");
  finder.search("ready");
  expect(found.count).toBe(2);
  await write("\u001B[2J\u001B[H");
  await soon();
  expect(found.count).toBe(0);
  await write("ready\r\n".repeat(30));
  await write("\u001B[?1049hready in another screen");
  await soon();
  expect(found.count).toBe(1);
  await write("\u001B[?1049l");
  await soon();
  expect(found.count).toBe(30);
  await write("\u001Bcready");
  await soon();
  expect(found.count).toBe(1);
});

test("a screen with another width breaks the lines anew, and the place stays", async () => {
  await write(`${"x".repeat(30)}needle\r\n`.repeat(3));
  finder.search("needle");
  finder.step(-1);
  expect(found).toEqual({ count: 3, current: 2 });
  terminal.resize(32, 10);
  await soon();
  expect(found).toEqual({ count: 3, current: 2 });
});
