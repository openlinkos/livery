import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { type ComponentName, components, icons, tokenRoleNames } from "@openlinkos/livery-spec";
import { describe, expect, test } from "vitest";
import { componentsAbout } from "../dist/search.js";
import { specificationFor } from "../dist/specification.js";

const bin = join(import.meta.dirname, "../bin/livery.js");
function find(...words: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [bin, "find", ...words], {
    encoding: "utf8",
  });
  return { status, stdout, stderr };
}

/** What somebody asks who does not know the names here, with every answer that is right. */
const questions: readonly (readonly [question: string, ...ComponentName[]])[] = [
  ["delete a machine and ask first", "ConfirmDialog"],
  ["are you sure", "ConfirmDialog"],
  ["loading spinner", "Skeleton"],
  ["how do I show that a page is loading", "Skeleton"],
  ["toast after saving", "Toasts"],
  ["date range", "TimeRangeInput"],
  ["dropdown menu of actions", "Menu"],
  ["choose one of many countries with search", "Combobox"],
  ["pick one of four options", "Select", "RadioGroup", "SegmentedControl"],
  ["turn a setting on or off", "Switch"],
  ["list of machines with sorting", "Table"],
  ["data grid", "Table"],
  ["modal with a form", "Dialog"],
  ["side panel with details of a row", "Drawer"],
  ["key value list of facts", "FactList"],
  ["user avatar with name", "Identity"],
  ["badge for the status of a server", "StatusBadge"],
  ["disk usage", "Meter"],
  ["progress of an upload", "Progress"],
  ["error message at the top of the page", "Callout"],
  ["empty list", "EmptyState"],
  ["nothing found", "EmptyState"],
  ["password field", "SecretInput"],
  ["one time code", "OneTimeCodeInput"],
  ["upload a file", "FileInput"],
  ["search and filters above a table", "FilterBar"],
  ["navigation sidebar", "NavList", "AppShell"],
  ["page title with buttons", "PageHeader"],
  ["log output of a job", "LogViewer"],
  ["line chart of cpu over time", "LineChart"],
  ["kpi card", "Stat"],
  ["uptime of the last 90 days", "StatusStrip"],
  ["relative time", "Time"],
  ["activity feed", "Timeline"],
  ["copy to clipboard", "CopyButton"],
  ["compare two versions of a file", "Diff"],
  ["folder tree", "Tree"],
  ["buttons beside each other", "Inline"],
  ["three columns of cards", "Grid"],
  ["do something with selected rows", "BulkBar"],
  ["unsaved changes", "SaveBar"],
  ["accordion", "Collapsible"],
  ["help text on hover", "Tooltip"],
  ["switch workspace", "ObjectSwitcher"],
  ["label and error of a field", "Field"],
  ["number with a unit", "Amount"],
  ["pages of a long list", "Pagination"],
  ["multi-line text", "Textarea"],
  ["websocket disconnected", "LiveIndicator"],
  ["ssh session", "Terminal"],
];

describe("a question", () => {
  const spec = specificationFor(undefined);

  test("finds the component", () => {
    const places = questions.map(([question, ...right]) => {
      const names = componentsAbout(spec, question).map(({ item }) => item);
      return { question, place: names.findIndex((name) => right.includes(name)) };
    });
    const missed = places.filter(({ place }) => place < 0 || place > 2);
    // The right one is among the first three nearly always, and mostly the first.
    expect(missed.length, JSON.stringify(missed)).toBeLessThanOrEqual(1);
    expect(places.filter(({ place }) => place === 0).length).toBeGreaterThanOrEqual(44);
  });

  test("in words that nobody uses has no answer", () => {
    const { status, stdout, stderr } = find("zzz", "qqq");
    expect({ status, stdout }).toEqual({ status: 1, stdout: "" });
    expect(stderr).toContain("Nothing in the specification is about “zzz qqq”");
  });

  test("that is none is refused", () => {
    expect(find()).toEqual({
      status: 2,
      stdout: "",
      stderr: "livery find: say what you look for\n",
    });
  });
});

describe("a component", () => {
  test("is found however its name is written", () => {
    const { status, stdout } = find("DateTimeInput");
    expect(status).toBe(0);
    for (const name of ["date-time-input", "date time input", "<DateTimeInput>", "datetimeinput"]) {
      expect(find(name).stdout, name).toBe(stdout);
    }
  });

  test("comes with its interface, an example and what not to do", () => {
    const { stdout } = find("Button");
    expect(stdout).toMatch(/^Button: Does something when pressed/);
    expect(stdout).toContain("Going to an object, a list or a document: `Link`");
    expect(stdout).toContain('import { Button } from "@openlinkos/livery";');
    expect(stdout).toContain('intent?: "neutral" | "primary" | "danger" = "neutral"  // ');
    expect(stdout).toContain("onPress?: () => void  // ");
    expect(stdout).toContain("Do use at most one `primary` in view.");
  });

  test("is a small part of its page to read", () => {
    const spec = specificationFor(undefined);
    const sizes = (["Button", "Select", "ConfirmDialog", "FactList"] as const).map((name) => ({
      answer: find(name).stdout.length,
      page: find(name, "--page").stdout.length,
    }));
    for (const { answer, page } of sizes) expect(answer).toBeLessThan(page / 2);
    // The largest one leaves out what most of its props mean, and says how to ask.
    const table = find("Table").stdout;
    expect(table.length).toBeLessThan(6000);
    expect(table).toContain("livery find Table.<prop> says what one means");
    expect(find("Table", "--all").stdout.length).toBeGreaterThan(table.length * 1.5);
    for (const name of Object.keys(spec.components.Table.props)) expect(table).toContain(name);
  });
});

test.each([
  ["Table.rowDetail", /^Table\.rowDetail\?: \(row: Row\) => ReactNode {2}\/\/ /],
  ["Table.columns.kind", /^Table\.columns\.kind\?: "text" \| "number" = "text".*\n {2}"text": /],
  ["Table columns kind", /^Table\.columns\.kind\?/],
  ["Button.root", /^Button, part root: /],
  ["busy", /^The prop busy\. .*\nThe state busy, \[data-busy\] for a style: /],
  ["intent", /^intent: .*\n(.*\n)+The prop intent\. In: .*Button/],
  ["trash", /^The icon "delete": /],
  ["color.accent.text", /^color\.accent\.text, var\(--lv-color-accent-text\): .*4\.5:1 on/],
  ["--lv-color-accent-text", /^color\.accent\.text, /],
  ["var(--lv-color-accent-text)", /^color\.accent\.text, /],
  ["destructive actions", /^Destructive actions: How is something deleted\?/],
])("answers %s", (words, answer) => {
  const { status, stdout } = find(...words.split(" "));
  expect(status).toBe(0);
  expect(stdout).toMatch(answer);
  // An answer that is only one thing does not cost much to read.
  expect(stdout.length).toBeLessThan(2500);
});

test("the beginning of a role lists all that begin with it", () => {
  const { stdout } = find("color.accent");
  const wanted = tokenRoleNames.filter((role) => role.startsWith("color.accent."));
  expect(stdout.trim().split("\n")).toHaveLength(wanted.length);
});

test("answers a program", () => {
  const { found } = JSON.parse(find("ask", "before", "deleting", "--json").stdout) as {
    found: { kind: string; name: string; text: string; page?: string }[];
  };
  expect(found[0]).toMatchObject({ kind: "component", name: "ConfirmDialog" });
  expect(found[0]?.page).toMatch(/confirm-dialog\.md$/);
});

test("knows every component and every icon by its name", () => {
  const spec = specificationFor(undefined);
  expect(Object.keys(spec.usage).sort()).toEqual(Object.keys(components).sort());
  expect(Object.keys(spec.iconNames).sort()).toEqual(Object.keys(icons).sort());
  for (const [name, { when, instead, example, rules, names }] of Object.entries(spec.usage)) {
    expect(when.length, name).toBeGreaterThan(0);
    expect(instead.length, name).toBeGreaterThan(0);
    expect(rules.length, name).toBeGreaterThan(0);
    expect(names.length, name).toBeGreaterThan(0);
    expect(example, name).toContain(`<${name}`);
  }
});
