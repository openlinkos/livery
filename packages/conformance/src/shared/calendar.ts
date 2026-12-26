import type { ComponentDefinition } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart } from "../mount.ts";
import { poll } from "../wait.ts";

/** The days of the month that the calendar shows, by their number. */
export const daysOf = (definition: ComponentDefinition) =>
  findParts(definition, "day").filter((day) => !day.hasAttribute("data-outside"));

export const dayOf = (definition: ComponentDefinition, number: number) => {
  const found = daysOf(definition).find((day) => day.textContent === String(number));
  if (!found) throw new Error(`the calendar has no day ${number}`);
  return found;
};

/** The days of an open calendar that has the focus on the tenth of March 2026, a Tuesday. */
export async function checkCalendarKeys(definition: ComponentDefinition): Promise<void> {
  const month = () => getPart(definition, "month").textContent;
  const focused = () => document.activeElement?.textContent;
  const press = async (key: string, day: string, of = "March 2026") => {
    await userEvent.keyboard(key);
    await poll(focused, { message: `the day after ${key}` }).toBe(day);
    expect(month(), `the month after ${key}`).toBe(of);
  };
  await poll(focused, { message: "the day at first" }).toBe("10");
  expect(document.activeElement, "the element with the focus").toBe(dayOf(definition, 10));
  await press("{ArrowRight}", "11");
  await press("{ArrowDown}", "18");
  await press("{ArrowUp}", "11");
  await press("{ArrowLeft}", "10");
  await press("{PageDown}", "10", "April 2026");
  await press("{PageUp}", "10");
  const name = dayOf(definition, 10).getAttribute("aria-label") ?? "";
  expect(name, "the name of a day").toMatch(/Tuesday, March 10, 2026/);
}
