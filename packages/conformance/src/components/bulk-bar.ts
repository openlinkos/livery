import { bulkBar } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, there } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";

const items = [
  { id: "restart", label: "Restart", icon: "refresh" },
  { id: "move", label: "Move", disabled: true },
  { id: "delete", label: "Delete", intent: "danger" },
] as const;

const base = { count: 3, items };

const buttons = () => there(getPart(bulkBar, "root").querySelectorAll("button"));
const button = (words: string) => {
  const found = buttons().find(({ textContent }) => textContent === words);
  if (!found) throw new Error(`no button “${words}”`);
  return found;
};
const words = () => getPart(bulkBar, "count").textContent;

export const bulkBarSuite = defineSuite(bulkBar, {
  base,
  samples: { total: 1204 },
  reach: { tools: { props: {} } },
  checks: {
    announcements: {
      requires:
        "says how many are chosen in a status that is there before the first choice and after the last",
      async run(target) {
        const { update } = await mount(target, "BulkBar", { ...base, count: 0 });
        const status = getPart(bulkBar, "count");
        expect(status, "the count").toHaveRole("status");
        expect(findParts(bulkBar, "tools"), "buttons with nothing chosen").toHaveLength(0);
        const { height } = getPart(bulkBar, "root").getBoundingClientRect();
        expect(height, "the height with nothing chosen").toBe(0);
        await update({ ...base, count: 1204 });
        expect(words(), "with some chosen").toBe("1,204 selected");
        expect(getPart(bulkBar, "count"), "the status is the same element").toBe(status);
        await update({ ...base, count: 1204, total: 1204 });
        expect(words(), "with all chosen").toBe("All 1,204 selected");
        await update({ ...base, count: 0 });
        expect(words(), "with nothing chosen again").toBe("None selected");
      },
    },
    "select all": {
      requires: "offers everything on all pages as long as not everything is chosen",
      async run(target) {
        const all = recorder<void>();
        const props = { ...base, total: 1204, onSelectAll: all.call };
        const { update } = await mount(target, "BulkBar", props);
        await userEvent.click(button("Select all 1,204"));
        expect(all.count, "times it was called").toBe(1);
        await update({ ...props, count: 1204 });
        const left = buttons().filter(({ textContent }) => textContent?.startsWith("Select all"));
        expect(left, "the offer when all are chosen").toHaveLength(0);
      },
    },
    keyboard: {
      requires: "is a named toolbar: one stop, arrow keys between buttons, past what is disabled",
      async run(target) {
        const pressed = recorder<string>();
        await mount(target, "BulkBar", {
          ...base,
          items: items.map((item) => ({ ...item, onPress: () => pressed.call(item.id) })),
          onClear: () => pressed.call("clear"),
        });
        const tools = getPart(bulkBar, "tools");
        expect(tools).toHaveRole("toolbar");
        expect(tools).toHaveAccessibleName("With the selected rows");
        await userEvent.tab();
        expect(document.activeElement, "after Tab").toBe(button("Clear"));
        await userEvent.keyboard("{ArrowRight}");
        expect(document.activeElement, "after ArrowRight").toBe(button("Restart"));
        await userEvent.keyboard("{ArrowRight}");
        expect(document.activeElement, "past what is disabled").toBe(button("Delete"));
        await userEvent.keyboard("{Enter}");
        expect(pressed.values, "after Enter").toEqual(["delete"]);
        await userEvent.tab();
        expect(tools.contains(document.activeElement), "still in it after Tab").toBe(false);
      },
    },
    focus: {
      requires: "gives the focus back when the choice is given up from the bar",
      async run(target) {
        const before = document.createElement("div");
        before.innerHTML = '<button type="button">First</button><button type="button">Row</button>';
        document.body.prepend(before);
        const [first, row] = before.querySelectorAll("button");
        try {
          const { update } = await mount(target, "BulkBar", { ...base, onClear: () => {} });
          row?.focus();
          button("Clear").focus();
          await update({ ...base, count: 0 });
          expect(document.activeElement, "where it came from").toBe(row);
          await update({ ...base, count: 2 });
          button("Delete").focus();
          row?.remove();
          await update({ ...base, count: 0 });
          expect(document.activeElement, "near where it came from").toBe(first);
        } finally {
          before.remove();
        }
      },
    },
    busy: {
      requires: "keeps the focus on an action that is under way, and lets it be pressed once",
      async run(target) {
        const pressed = recorder<void>();
        const [restart] = items;
        const item = { ...restart, onPress: pressed.call };
        const { update } = await mount(target, "BulkBar", { ...base, items: [item] });
        await userEvent.click(button("Restart"));
        await update({ ...base, items: [{ ...item, busy: true }] });
        const now = buttons().find(({ textContent }) => textContent?.includes("Restart"));
        expect(document.activeElement, "the focus").toBe(now);
        await userEvent.keyboard("{Enter}");
        expect(pressed.count, "times it was pressed").toBe(1);
      },
    },
  },
});
