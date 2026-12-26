import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { inTurn } from "../dist/turns.js";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const after = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

test("a check begins when the one before has ended, also when that failed", async () => {
  const order: string[] = [];
  const first = inTurn(async () => {
    await after(5000);
    order.push("the first ends");
    throw new Error("a flaw");
  });
  const second = inTurn(async () => {
    order.push("the second begins");
  });
  const failed = expect(first).rejects.toThrow("a flaw");
  await vi.advanceTimersByTimeAsync(5000);
  await Promise.all([failed, second]);
  expect(order).toEqual(["the first ends", "the second begins"]);
});

test("nobody waits for ever for a check that hangs", async () => {
  void inTurn(() => new Promise(() => {}));
  const next = vi.fn(async () => {});
  void inTurn(next);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(next).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(next).toHaveBeenCalled();
  const later = vi.fn(async () => {});
  await inTurn(later);
  expect(later).toHaveBeenCalled();
});
