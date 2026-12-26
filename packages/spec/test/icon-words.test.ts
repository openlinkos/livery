import { type IconName, iconMistake, iconNames, otherWordsFor } from "@openlinkos/livery-spec";
import { expect, test } from "vitest";

test("says nothing about the names of icons", () => {
  expect(iconNames.map(iconMistake).filter(Boolean)).toEqual([]);
});

test.each([
  ["server", "Write “machine”"],
  ["bell", "Write “alert” (Something that calls for a person) or “notification” (Notifications)"],
  ["plus", "Write “add”"],
  ["trash", "Write “delete”"],
  ["TrashIcon", "Write “delete”"],
  ["CheckCircle", "Write “success”"],
  ["globe", "Write “language”"],
  ["unicorn", "When none fits, leave the icon out"],
])("%s: %s", (name, instead) => {
  expect(iconMistake(name)).toContain(`There is no icon “${name}”.`);
  expect(iconMistake(name)).toContain(instead);
});

test("no other word is the name of an icon", () => {
  const names = new Set<string>(iconNames);
  for (const name of iconNames) {
    expect(otherWordsFor(name as IconName).filter((word) => names.has(word))).toEqual([]);
  }
});
