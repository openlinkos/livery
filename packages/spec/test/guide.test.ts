import { components } from "@openlinkos/livery-spec";
import { describe, expect, test } from "vitest";
import guide from "../dist/guide.json" with { type: "json" };

const names = Object.keys(components) as (keyof typeof components)[];

describe("guide.json", () => {
  test("has every component", () => {
    expect(Object.keys(guide.components).sort()).toEqual([...names].sort());
  });

  // A page without one of them is one that `livery find` cannot answer from.
  test.each(names)("%s: when, an example that has it, and rules", (name) => {
    const { when, example, rules } = guide.components[name];
    expect(when.length).toBeGreaterThan(0);
    expect(example).toMatch(new RegExp(`<${name}\\b|\\b(?:toast|resolveTimeRange)\\(`));
    expect(rules.length).toBeGreaterThan(0);
    // An address in the repository leads nowhere from an answer.
    expect(JSON.stringify([when, rules])).not.toMatch(/\]\([^)]*\.md/);
  });

  test("has the patterns, each with its question", () => {
    expect(guide.patterns.length).toBeGreaterThan(5);
    expect(guide.patterns.filter(({ question, rules }) => !question || !rules.length)).toEqual([]);
  });
});
