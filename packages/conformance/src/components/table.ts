import {
  checkbox,
  emptyState,
  menu,
  partSelector,
  type TableColumn,
  type TableProps,
  type TableSort,
  table,
} from "@openlinkos/livery-spec";
import { type ComponentType, createElement, useState } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { byTouch } from "../looks.ts";
import { type Around, findParts, getPart, mount, settled } from "../mount.ts";
import { room } from "../shared/boxes.ts";
import { markedBy, movesCheck } from "../shared/moves.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

interface Machine {
  readonly id: string;
  readonly name: string;
  readonly region: string | null;
  readonly load: number | null;
}

const machines: readonly Machine[] = [
  { id: "m1", name: "web-2", region: "Frankfurt", load: 12 },
  { id: "m2", name: "db-1", region: null, load: 71 },
  { id: "m3", name: "api-1", region: "Singapore", load: null },
  { id: "m4", name: "web-10", region: "Frankfurt", load: 9 },
];

const manyMachines = (count: number): Machine[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `m${index}`,
    name: `node-${index}`,
    region: index % 2 ? "Frankfurt" : "Singapore",
    load: index % 100,
  }));

const columns = [
  { id: "name", label: "Name", cell: ({ name }) => name, sortValue: ({ name }) => name },
  { id: "region", label: "Region", cell: ({ region }) => region, optional: true },
  {
    id: "load",
    label: "Load",
    kind: "number",
    cell: ({ load }) => load,
    sortValue: ({ load }) => load,
  },
] as const satisfies readonly TableColumn<Machine>[];

const base = { label: "Machines", rows: machines, columns };

/** More columns than the widest room of a test holds. */
const more = Array.from({ length: 12 }, (_, index) => ({
  id: `more-${index}`,
  label: `Region ${index}`,
  cell: ({ region }: Machine) => region,
}));
const manyColumns = [columns[0], ...more];

/** What a row shows when it is open. One of them has nothing more to say. */
const rowDetail = ({ name, load }: Machine) =>
  load === null ? null : createElement("p", {}, `${name} has a load of ${load}.`);

/** Two rows stand under the first one. */
const rowParent = ({ id }: Machine) => (id === "m3" || id === "m4" ? "m1" : null);

/** Buttons for a row, with the names that a project gives them. */
const rowActions = ({ name }: Machine) =>
  ["Restart", "Delete"].map((what) =>
    createElement(
      "button",
      { key: what, type: "button", style: { padding: 4 } },
      `${what} ${name}`,
    ),
  );

const namesInOrder = () => findParts(table, "name").map(({ textContent }) => textContent);
const grid = () => getPart(table, "grid");
const press = (name: string) => userEvent.click(sorter(name));
const sorter = (name: string) => {
  const found = findParts(table, "sorter").find(({ textContent }) => textContent?.includes(name));
  if (!found) throw new Error(`no head to sort by “${name}”`);
  return found;
};
/** The boxes that choose rows, that of the header first. */
const boxes = () => findParts(checkbox, "box");
const openChooser = async () => {
  await userEvent.click(chooserButton());
  await poll(() => findParts(menu, "entry").length, { message: "columns" }).toBe(3);
  await settled();
};
const chooserButton = () => {
  const button = getPart(table, "header").querySelector<HTMLElement>('[aria-haspopup="menu"]');
  if (!button) throw new Error("no button for the columns");
  return button;
};
const focused = () => document.activeElement as HTMLElement;
/** The button that opens a row. */
const toggle = (name: string) => {
  const found = rowOf(name).querySelector<HTMLElement>(partSelector(table, "toggle"));
  if (!found) throw new Error(`no button to open “${name}”`);
  return found;
};
const rowOf = (name: string) => {
  const found = findParts(table, "row").find(
    (row) => row.querySelector(partSelector(table, "name"))?.textContent === name,
  );
  if (!found) throw new Error(`no row “${name}”`);
  return found;
};
/** The cell with the load of a machine. */
const loadOf = (name: string) =>
  [...rowOf(name).querySelectorAll<HTMLElement>(partSelector(table, "cell"))].at(-1) as HTMLElement;
/** The rows and the details in the order in which they stand, the latter with a sign before. */
const linesInOrder = () =>
  [...(grid().querySelectorAll<HTMLElement>("tbody > tr[data-livery]") ?? [])].map((line) =>
    line.matches(partSelector(table, "detail"))
      ? `> ${line.textContent}`
      : line.querySelector(partSelector(table, "name"))?.textContent,
  );

/** Says in words where the focus is, for a failure that can be understood. */
function where(): string {
  const cell = focused().closest<HTMLElement>("td, th");
  if (!cell || !grid().contains(cell)) return "outside";
  const row = cell.closest("tr");
  const line = row?.querySelector('[data-livery="table.name"]')?.textContent ?? "header";
  return `${line}/${focused() === cell ? "" : "in "}${cell.textContent}`;
}

export const tableSuite = defineSuite(table, {
  base: base as never,
  samples: {
    selected: ["m1"],
    defaultSelected: ["m1"],
    currentRow: "m2",
    rowHref: (({ id }: Machine) => `#/machines/${id}`) as never,
    onRowPress: (() => {}) as never,
    rowGroup: (({ region }: Machine) => region ?? "Nowhere") as never,
    groupSummary: (() => "all up") as never,
    rowDetail: rowDetail as never,
    rowParent: rowParent as never,
  },
  reach: {
    head: {},
    sorter: {},
    mark: {},
    cell: {},
    blank: {},
    actions: { props: { rowActions } },
    toggle: { props: { rowDetail: rowDetail as never } },
    detail: { props: { rowDetail: rowDetail as never, openRows: ["m1", "m4"] } },
    content: { props: { rowDetail: rowDetail as never, openRows: ["m2"], selectable: true } },
    open: { props: { rowParent: rowParent as never, openRows: ["m1"], selected: ["m1"] } },
    nested: { props: { rowParent: rowParent as never, openRows: ["m1"], rowActions } },
    collapsed: { around: room(220), props: { rowActions } },
    term: {
      around: room(220),
      props: { rowDetail: rowDetail as never, rowParent: rowParent as never, openRows: ["m1"] },
    },
    value: {},
    order: { around: room(220), props: { rowActions } },
    overflowing: {
      around: room("min(700px, 100vw - 32px)"),
      props: { columns: manyColumns as never },
    },
    stuck: {
      props: { rows: manyMachines(60) },
      act: async () => {
        getPart(table, "scroll").scrollTop = 300;
        await settled();
      },
    },
    ascending: { props: { sort: { column: "name", direction: "ascending" } } },
    descending: { props: { sort: { column: "load", direction: "descending" } } },
    selected: { props: { selectable: true, selected: ["m1", "m2"] } },
    even: {},
  },
  checks: {
    reorder: movesCheck(table, {
      requires: "says of every row where it stood before the rows were sorted another way",
      part: "row",
      from: { ...base, sort: { column: "name", direction: "ascending" } },
      to: { ...base, sort: { column: "name", direction: "descending" } },
      sign: "data-moving",
      gives: ["move-x", "move-y"],
    }),
    semantics: {
      requires: "is a grid named by its label, with heads for its columns and its rows",
      async run(target) {
        await mount(target, "Table", { ...base, selectable: true });
        expect(grid()).toHaveRole("grid");
        expect(grid()).toHaveAccessibleName("Machines");
        for (const head of findParts(table, "head")) expect(head).toHaveRole("columnheader");
        for (const name of findParts(table, "name")) expect(name).toHaveRole("rowheader");
        const [all, ...rows] = boxes();
        expect(all, "the box in the header").toHaveAccessibleName("Select all rows");
        expect(rows[1], "the box of a row").toHaveAccessibleName("Select db-1");
        await mount(target, "Table", { ...base, rowActions });
        const [head] = findParts(table, "actions");
        expect(head?.textContent, "the words over the actions").toMatch(/\S/);
      },
    },
    sorting: {
      requires:
        "sorts by a head in both directions and then not at all, numbers from the highest, rows without a value last, and says so",
      async run(target) {
        const sorts = recorder<TableSort | null>();
        await mount(target, "Table", { ...base, onSortChange: sorts.call });
        const head = () => sorter("Name").closest("th");
        await press("Name");
        expect(namesInOrder(), "names, once pressed").toEqual(["api-1", "db-1", "web-2", "web-10"]);
        expect(head(), "aria-sort").toHaveAttribute("aria-sort", "ascending");
        await press("Name");
        expect(namesInOrder(), "names, pressed twice").toEqual([
          "web-10",
          "web-2",
          "db-1",
          "api-1",
        ]);
        await press("Name");
        expect(namesInOrder(), "pressed three times").toEqual(machines.map(({ name }) => name));
        expect(head(), "aria-sort").toHaveAttribute("aria-sort", "none");
        await press("Load");
        expect(namesInOrder(), "numbers, once pressed").toEqual([
          "db-1",
          "web-2",
          "web-10",
          "api-1",
        ]);
        await press("Load");
        expect(namesInOrder(), "numbers, pressed twice").toEqual([
          "web-10",
          "web-2",
          "db-1",
          "api-1",
        ]);
        expect(sorts.values, "what it gives").toEqual([
          { column: "name", direction: "ascending" },
          { column: "name", direction: "descending" },
          null,
          { column: "load", direction: "descending" },
          { column: "load", direction: "ascending" },
        ]);
      },
    },
    "project sorts": {
      requires: "leaves the rows as they are given for a column that the project sorts",
      async run(target) {
        const sorts = recorder<TableSort | null>();
        const props = {
          ...base,
          columns: [{ id: "name", label: "Name", cell: columns[0].cell, sortable: true }],
          sort: null,
          onSortChange: sorts.call,
        };
        const { update } = await mount(target, "Table", props);
        await press("Name");
        expect(sorts.values, "what it gives").toEqual([{ column: "name", direction: "ascending" }]);
        expect(namesInOrder()).toEqual(machines.map(({ name }) => name));
        expect(findParts(table, "head")[0], "before `sort` changes").toHaveAttribute(
          "aria-sort",
          "none",
        );
        await update({ ...props, sort: sorts.values[0] });
        expect(namesInOrder()).toEqual(machines.map(({ name }) => name));
        expect(findParts(table, "head")[0], "after it").toHaveAttribute("aria-sort", "ascending");
      },
    },
    touch: {
      requires: "shows where nothing can be pointed at which columns can be sorted",
      async run(target) {
        await mount(target, "Table", base);
        await byTouch(async () => {
          await settled();
          const marks = findParts(table, "mark");
          expect(marks.length, "marks").toBeGreaterThan(0);
          for (const mark of marks) {
            expect(
              mark.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
              "a mark that can be seen",
            ).toBe(true);
          }
        });
      },
    },
    selection: {
      requires:
        "chooses one row, a range with Shift, and all, and keeps what is chosen and not among the rows",
      async run(target) {
        const chosen = recorder<readonly string[]>();
        await mount(target, "Table", {
          ...base,
          selectable: true,
          defaultSelected: ["elsewhere"],
          onSelectedChange: chosen.call,
        });
        const [all, one, , , four] = boxes() as [
          HTMLElement,
          HTMLElement,
          HTMLElement,
          HTMLElement,
          HTMLElement,
        ];
        await userEvent.click(one);
        expect(chosen.values.at(-1), "one").toEqual(["elsewhere", "m1"]);
        expect(findParts(table, "row")[0], "its row").toHaveAttribute("aria-selected", "true");
        expect(all, "the box in the header").toHaveAttribute("aria-checked", "mixed");
        await userEvent.keyboard("{Shift>}");
        await userEvent.click(four);
        await userEvent.keyboard("{/Shift}");
        expect(chosen.values.at(-1), "a range").toEqual(["elsewhere", "m1", "m2", "m3", "m4"]);
        expect(all, "the box in the header").toHaveAttribute("aria-checked", "true");
        await userEvent.click(all);
        expect(chosen.values.at(-1), "none").toEqual(["elsewhere"]);
        await userEvent.click(all);
        expect(chosen.values.at(-1), "all").toEqual(["elsewhere", "m1", "m2", "m3", "m4"]);
      },
    },
    keyboard: {
      requires:
        "is one stop of the Tab key, comes back to where one was, and moves with arrows, Home, End and the Page keys",
      async run(target) {
        await mount(
          target,
          "Table",
          { ...base, rowActions },
          {
            around: (element) =>
              createElement(
                "div",
                {},
                createElement("button", { type: "button" }, "Before"),
                element,
                createElement("button", { type: "button" }, "After"),
              ),
          },
        );
        await userEvent.tab();
        await userEvent.tab();
        expect(where(), "after Tab").toBe("header/in Name");
        for (const [key, wanted] of [
          ["{ArrowDown}", "web-2/web-2"],
          ["{ArrowRight}", "web-2/Frankfurt"],
          ["{ArrowRight}", "web-2/12"],
          ["{ArrowRight}", "web-2/in Restart web-2Delete web-2"],
          ["{ArrowRight}", "web-2/in Restart web-2Delete web-2"],
          ["{ArrowDown}", "db-1/in Restart db-1Delete db-1"],
          ["{Home}", "db-1/db-1"],
          ["{End}", "db-1/in Restart db-1Delete db-1"],
          ["{Control>}{End}{/Control}", "web-10/in Restart web-10Delete web-10"],
        ] as const) {
          await userEvent.keyboard(key);
          expect(where(), `after ${key}`).toBe(wanted);
        }
        expect(focused().textContent, "the last control of the last cell").toBe("Delete web-10");
        await userEvent.keyboard("{ArrowUp}{ArrowLeft}");
        await userEvent.tab();
        expect(focused().textContent, "after leaving with Tab").toBe("After");
        await userEvent.tab({ shift: true });
        expect(focused().textContent, "after coming back").toBe("Restart api-1");
        await userEvent.tab({ shift: true });
        expect(focused().textContent, "after Shift and Tab").toBe("Before");
      },
    },
    "page keys": {
      requires: "moves by about as many rows as are in view with Page Down, and back with Page Up",
      async run(target) {
        await mount(target, "Table", { ...base, rows: manyMachines(1000) });
        await settled();
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}");
        const line = () => Number(where().match(/^node-(\d+)/)?.[1] ?? -1);
        const box = getPart(table, "scroll");
        const inView = Math.floor(
          box.clientHeight / (findParts(table, "row")[0]?.offsetHeight ?? 1),
        );
        expect(line(), "at the start").toBe(0);
        await userEvent.keyboard("{PageDown}");
        await poll(line, { message: "after Page Down" }).toBeGreaterThan(inView / 2);
        const first = line();
        expect(first, "rows passed over by Page Down").toBeLessThanOrEqual(inView);
        await userEvent.keyboard("{PageDown}");
        await poll(line, { message: "after Page Down again" }).toBe(2 * first);
        await poll(() => focused().getBoundingClientRect().bottom, {
          message: "it is in view",
        }).toBeLessThanOrEqual(box.getBoundingClientRect().bottom + 1);
        await userEvent.keyboard("{PageUp}");
        await poll(line, { message: "after Page Up" }).toBe(first);
      },
    },
    "right to left": {
      requires: "moves along the row with the arrow that points there, also from right to left",
      async run(target) {
        const rightToLeft: Around = (element) => createElement("div", { dir: "rtl" }, element);
        await mount(target, "Table", base, { around: rightToLeft });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}{ArrowLeft}");
        expect(where(), "after the arrow to the left").toBe("web-2/Frankfurt");
        await userEvent.keyboard("{ArrowRight}");
        expect(where(), "after the arrow to the right").toBe("web-2/web-2");
      },
    },
    "columns that do not fit": {
      requires: "brings the cell with the focus into view, also from under the first column",
      async run(target) {
        await mount(target, "Table", { ...base, columns: manyColumns }, { around: room(700) });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}{End}");
        const box = getPart(table, "scroll");
        const inView = () => {
          const cell = focused().getBoundingClientRect();
          const edge = getPart(table, "name").getBoundingClientRect().right;
          return cell.left >= edge - 1 && cell.right <= box.getBoundingClientRect().right + 1;
        };
        expect(box.scrollLeft, "after End").toBeGreaterThan(0);
        expect(inView(), "the last cell is in view").toBe(true);
        for (let step = 0; step < 11; step++) {
          await userEvent.keyboard("{ArrowLeft}");
          expect(inView(), "each cell on the way back is in view").toBe(true);
        }
      },
    },
    "little room": {
      requires:
        "becomes a list when its columns do not fit into little room: every value beside the label of its column, nothing cut off, and still sorted, chosen and moved through; with more room it is a table again",
      async run(target) {
        const props = { ...base, selectable: true, rowActions };
        await mount(target, "Table", props, { around: room(300) });
        const isList = () => "collapsed" in getPart(table, "root").dataset;
        await poll(isList, { message: "collapsed" }).toBe(true);
        const [first] = findParts(table, "row");
        const inFirst = (part: "term" | "value") =>
          findParts(table, part)
            .filter((one) => first?.contains(one))
            .map(({ textContent }) => textContent);
        expect(inFirst("term"), "labels in a row").toEqual(["Region", "Load"]);
        expect(inFirst("value"), "values in a row").toEqual(["Frankfurt", "12"]);
        const box = getPart(table, "scroll");
        expect(box.scrollWidth, "how wide it is").toBeLessThanOrEqual(box.clientWidth);
        for (const [part, role] of [
          ["row", "row"],
          ["name", "rowheader"],
          ["cell", "gridcell"],
        ] as const) {
          expect(findParts(table, part)[0], "what it is").toHaveAttribute("role", role);
        }

        const order = getPart(table, "order").querySelector("button") as HTMLElement;
        const entries = () => findParts(menu, "entry");
        await userEvent.click(order);
        await poll(() => entries().length, { message: "what to sort by" }).toBe(2);
        await settled();
        await userEvent.click(entries()[1] as HTMLElement);
        const byLoad = ["db-1", "web-2", "web-10", "api-1"];
        expect(namesInOrder(), "sorted by a number").toEqual(byLoad);
        expect(order.textContent, "the words on the button").toContain("Load");
        await userEvent.click(entries()[1] as HTMLElement);
        expect(namesInOrder()[0], "sorted the other way").toBe("web-10");
        await userEvent.keyboard("{Escape}");
        await settled();

        await userEvent.click(findParts(table, "cell")[0] as HTMLElement);
        await userEvent.keyboard("{ArrowDown}{ArrowRight} ");
        expect(where(), "after two arrow keys").toBe("web-2/Load12");
        expect(findParts(table, "row")[1], "the row chosen there").toHaveAttribute(
          "aria-selected",
          "true",
        );

        const around = getPart(table, "root").parentElement as HTMLElement;
        around.style.inlineSize = "700px";
        await poll(isList, { message: "collapsed with more room" }).toBe(false);
        expect(findParts(table, "head"), "heads with more room").toHaveLength(3);
        around.style.inlineSize = "300px";
        await poll(isList, { message: "collapsed again" }).toBe(true);
      },
    },
    "a small table": {
      requires: "stays a table in little room when its columns fit",
      async run(target) {
        const props = { ...base, columns: columns.slice(0, 1) };
        await mount(target, "Table", props, { around: room(300) });
        await settled();
        expect(getPart(table, "root").dataset.collapsed, "collapsed").toBeUndefined();
        expect(findParts(table, "head"), "heads").toHaveLength(1);
      },
    },
    "keyboard choice": {
      requires: "chooses with the space bar and all rows with Ctrl and A",
      async run(target) {
        const chosen = recorder<readonly string[]>();
        await mount(target, "Table", {
          ...base,
          selectable: true,
          onSelectedChange: chosen.call,
        });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}{ArrowRight} ");
        expect(chosen.values, "the space bar on a cell").toEqual([["m1"]]);
        await userEvent.keyboard("{ArrowDown}{ArrowDown}{Shift>} {/Shift}");
        expect(chosen.values.at(-1), "with Shift").toEqual(["m1", "m2", "m3"]);
        await userEvent.keyboard("{Control>}a{/Control}");
        expect(chosen.values.at(-1), "Ctrl and A").toEqual(["m1", "m2", "m3", "m4"]);
      },
    },
    "keyboard choice at the box": {
      requires: "chooses with the space bar on the box of a row as on any other cell, once a press",
      async run(target) {
        const chosen = recorder<readonly string[]>();
        await mount(target, "Table", {
          ...base,
          selectable: true,
          onSelectedChange: chosen.call,
        });
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}");
        expect(focused(), "where Tab and Down lead").toBe(boxes()[1]);
        await userEvent.keyboard(" ");
        expect(chosen.values, "the space bar on the box").toEqual([["m1"]]);
        await userEvent.keyboard("{ArrowDown}{ArrowDown}{Shift>} {/Shift}");
        expect(chosen.values.at(-1), "with Shift").toEqual(["m1", "m2", "m3"]);
        await userEvent.keyboard(" ");
        expect(chosen.values.at(-1), "the space bar once more").toEqual(["m1", "m2"]);
        await userEvent.keyboard("{Control>}{Home}{/Control} ");
        expect(chosen.values.at(-1), "on the box in the header").toEqual(["m1", "m2", "m3", "m4"]);
      },
    },
    opening: {
      requires:
        "opens a row from its first cell, from a press anywhere in it and with Enter, but not from a control in it",
      async run(target) {
        const opened = recorder<Machine>();
        await mount(target, "Table", {
          ...base,
          rowActions,
          selectable: true,
          onRowPress: opened.call,
        });
        const ids = () => opened.values.map(({ id }) => id);
        await userEvent.click(findParts(table, "opener")[0] as HTMLElement);
        expect(ids(), "after a press on the first cell").toEqual(["m1"]);
        await userEvent.click(findParts(table, "cell")[2] as HTMLElement);
        expect(ids(), "after a press on another cell").toEqual(["m1", "m2"]);
        const action = [...document.querySelectorAll("button")].find(
          ({ textContent }) => textContent === "Delete web-2",
        );
        await userEvent.click(action as HTMLElement);
        await userEvent.click(boxes()[1] as HTMLElement);
        expect(ids(), "after pressing controls in it").toEqual(["m1", "m2"]);
        await userEvent.click(findParts(table, "cell")[4] as HTMLElement);
        await userEvent.keyboard("{ArrowRight}{Enter}");
        expect(ids(), "after Enter").toEqual(["m1", "m2", "m3", "m3"]);
      },
    },
    address: {
      requires: "has real links to its rows",
      async run(target) {
        const rowHref = ({ id }: Machine) => `#/machines/${id}`;
        await mount(target, "Table", { ...base, rowHref });
        const [link] = findParts(table, "opener");
        expect(link).toHaveRole("link");
        expect(link).toHaveAccessibleName("web-2");
        expect(link).toHaveAttribute("href", "#/machines/m1");
      },
    },
    columns: {
      requires: "hides a column and shows it again, but not the first and not one that has to stay",
      async run(target) {
        const hidden = recorder<readonly string[]>();
        await mount(target, "Table", { ...base, onHiddenColumnsChange: hidden.call });
        const heads = () => findParts(table, "head").map(({ textContent }) => textContent);
        await openChooser();
        const entries = () => findParts(menu, "entry");
        expect(
          entries().map((entry) => entry.getAttribute("aria-disabled") === "true"),
          "which have to stay",
        ).toEqual([true, false, true]);
        await userEvent.click(entries()[1] as HTMLElement);
        expect(heads(), "after hiding one").toEqual(["Name", "Load"]);
        expect(findParts(table, "cell")).toHaveLength(machines.length);
        await userEvent.click(entries()[1] as HTMLElement);
        expect(heads(), "after showing it again").toEqual(["Name", "Region", "Load"]);
        expect(hidden.values, "what it gives").toEqual([["region"], []]);
        await userEvent.keyboard("{Escape}");
        await poll(() => document.activeElement === chooserButton(), {
          message: "focus after Escape",
        }).toBe(true);
      },
    },
    groups: {
      requires:
        "puts rows under headings in the order in which groups appear, and sorts within each group",
      async run(target) {
        await mount(target, "Table", {
          ...base,
          rowGroup: ({ region }: Machine) => region ?? "Nowhere",
          groupSummary: (rows: readonly Machine[]) => rows.map(({ name }) => name).join("+"),
          defaultSort: { column: "load", direction: "ascending" },
        });
        const text = (part: "count" | "summary") =>
          findParts(table, part).map(({ textContent }) => textContent?.trim());
        expect(text("count"), "how many").toEqual(["2", "1", "1"]);
        expect(text("summary"), "the groups").toEqual(["web-10+web-2", "db-1", "api-1"]);
        expect(namesInOrder(), "the rows").toEqual(["web-10", "web-2", "db-1", "api-1"]);
        for (const title of findParts(table, "title")) expect(title).toHaveRole("rowheader");
      },
    },
    "thousands of rows": {
      requires:
        "draws only the rows in view, says how many there are, and reaches the last with the keyboard",
      async run(target) {
        await mount(target, "Table", {
          ...base,
          columns: columns.map((column) => ({ ...column, optional: false })),
          rows: manyMachines(5000),
        });
        await settled();
        expect(findParts(table, "row").length, "rows that are drawn").toBeLessThan(100);
        expect(grid(), "how many there are").toHaveAttribute("aria-rowcount", "5001");
        await userEvent.tab();
        await userEvent.keyboard("{Control>}{End}{/Control}");
        await poll(where, { message: "after Ctrl and End" }).toBe("node-4999/99");
        expect(focused().closest("tr")).toHaveAttribute("aria-rowindex", "5001");
        const box = getPart(table, "scroll").getBoundingClientRect();
        await poll(() => focused().getBoundingClientRect().bottom, {
          message: "it is in view",
        }).toBeLessThanOrEqual(box.bottom + 1);
        // Scrolling away with the wheel does not lose the focus.
        getPart(table, "scroll").scrollTop = 0;
        await settled();
        expect(where(), "after scrolling away").toBe("node-4999/99");
        await userEvent.keyboard("{Control>}{Home}{/Control}");
        await poll(where, { message: "after Ctrl and Home" }).toBe("header/in Name");
      },
    },
    "sorted once": {
      requires: "does not sort again while a person scrolls",
      async run(target) {
        let compared = 0;
        class Counted extends Date {
          override valueOf() {
            compared += 1;
            return super.valueOf();
          }
        }
        await mount(target, "Table", {
          ...base,
          rows: manyMachines(2000),
          columns: [
            columns[0],
            {
              id: "since",
              label: "Since",
              cell: ({ load }: Machine) => load,
              sortValue: ({ load }: Machine) => new Counted((load ?? 0) * 1000),
            },
          ],
          defaultSort: { column: "since", direction: "descending" },
        });
        await settled();
        expect(compared, "comparisons to sort").toBeGreaterThan(1000);
        compared = 0;
        for (let step = 1; step <= 10; step++) {
          getPart(table, "scroll").scrollTop = step * 200;
          await settled();
        }
        expect(findParts(table, "row")[0]?.dataset.index, "rows that have come").not.toBe("0");
        expect(compared, "comparisons while scrolling").toBe(0);
      },
    },
    "only what comes": {
      requires:
        "draws only the rows that come into view while a person scrolls, and lets none of them come in or leave as if it was another one",
      async run(target) {
        const drawn = new Set<string>();
        const [name, , load] = columns;
        const watched = [
          {
            ...name,
            cell: (machine: Machine) => {
              drawn.add(machine.name);
              return machine.name;
            },
          },
          load,
        ];
        await mount(target, "Table", { ...base, rows: manyMachines(1284), columns: watched });
        await settled();
        const names = () =>
          new Set(findParts(table, "row").map((row) => row.querySelector("th")?.textContent ?? ""));
        const box = getPart(table, "scroll");
        const height = findParts(table, "row")[0]?.offsetHeight ?? 0;
        const marks = [
          "data-entering",
          "data-arriving",
          "data-starting-style",
          "data-ending-style",
        ];
        const marked: string[] = [];
        const observer = new MutationObserver((records) => {
          for (const { target: row, attributeName } of records) {
            const isRow = row instanceof Element && row.matches(partSelector(table, "row"));
            if (isRow && row.hasAttribute(attributeName ?? "")) marked.push(`${attributeName}`);
          }
        });
        observer.observe(box, { subtree: true, attributeFilter: marks });
        try {
          // Down for a while, and up again by less.
          for (const rows of [2, 2, 5, 2, 2, 5, 2, -2, -5, -2]) {
            const before = names();
            drawn.clear();
            box.scrollTop += rows * height;
            await settled();
            const again = [...drawn].filter((one) => before.has(one));
            expect(again, "rows in view that are drawn again").toEqual([]);
          }
        } finally {
          observer.disconnect();
        }
        expect(findParts(table, "row").length, "rows that are there").toBeLessThan(100);
        expect(names().has("node-0"), "the first row is still there").toBe(false);
        expect(marked, "rows that come or leave while scrolling").toEqual([]);
      },
    },
    "rows that open": {
      requires:
        "opens a row with its button and with a press or Enter anywhere in it, shows below it what the project says of it, gives the IDs of all that are open, and has no button where there is nothing to show",
      async run(target) {
        const open = recorder<readonly string[]>();
        await mount(target, "Table", { ...base, rowDetail, onOpenRowsChange: open.call });
        expect(findParts(table, "toggle"), "buttons").toHaveLength(3);
        await userEvent.click(toggle("web-2"));
        expect(open.values, "after a press on the button").toEqual([["m1"]]);
        expect(linesInOrder(), "the lines").toEqual([
          "web-2",
          "> web-2 has a load of 12.",
          "db-1",
          "api-1",
          "web-10",
        ]);
        await userEvent.click(loadOf("web-10"));
        expect(open.values.at(-1), "after a press on a cell").toEqual(["m1", "m4"]);
        await userEvent.click(loadOf("api-1"));
        expect(open.values, "after a press where there is nothing to open").toHaveLength(2);
        await userEvent.click(findParts(table, "content")[0]?.querySelector("p") as HTMLElement);
        expect(open.values, "after a press in what is open").toHaveLength(2);
        await userEvent.click(loadOf("db-1"));
        await userEvent.keyboard("{Enter}");
        expect(open.values.at(-1), "after Enter on a cell").toEqual(["m1", "m4"]);
        await userEvent.click(toggle("web-2"));
        expect(open.values.at(-1), "after closing one").toEqual(["m4"]);
        expect(findParts(table, "detail"), "what is open").toHaveLength(1);
      },
    },
    "open rows of a project": {
      requires:
        "opens and closes only what the project says when it keeps the open rows, and passes over an ID that has nothing to show",
      async run(target) {
        const open = recorder<readonly string[]>();
        const props = { ...base, rowDetail, openRows: ["m3"], onOpenRowsChange: open.call };
        const { update } = await mount(target, "Table", props);
        expect(findParts(table, "detail"), "for a row with nothing to show").toHaveLength(0);
        expect(rowOf("api-1").dataset.open, "that row says that it is open").toBeUndefined();
        await userEvent.click(toggle("web-2"));
        expect(open.values, "what it gives").toEqual([["m3", "m1"]]);
        expect(findParts(table, "detail"), "before `openRows` changes").toHaveLength(0);
        await update({ ...props, openRows: ["m1"] });
        expect(findParts(table, "detail"), "after it").toHaveLength(1);
        await update({ ...props, openRows: [] });
        expect(findParts(table, "detail"), "with none").toHaveLength(0);
      },
    },
    "names of what opens": {
      requires:
        "says of a button which row it opens, whether it is open and what it shows, and names that the same way",
      async run(target) {
        await mount(target, "Table", { ...base, rowDetail });
        expect(toggle("db-1"), "closed").toHaveAttribute("aria-expanded", "false");
        expect(toggle("db-1"), "the button").toHaveAccessibleName("Details of db-1");
        await userEvent.click(toggle("db-1"));
        expect(toggle("db-1"), "open").toHaveAttribute("aria-expanded", "true");
        const shown = document.getElementById(toggle("db-1").getAttribute("aria-controls") ?? "");
        expect(getPart(table, "content").contains(shown), "what it says it controls").toBe(true);
        expect(shown, "what is open").toHaveAccessibleName("Details of db-1");
        expect(grid(), "without rows under rows").toHaveRole("grid");
        const head = findParts(table, "fold")[0];
        expect(head?.textContent, "the words over the buttons").toMatch(/\S/);
        await mount(target, "Table", { ...base, rowParent });
        expect(toggle("web-2"), "a row with rows under it").toHaveAccessibleName(
          "Rows under web-2",
        );
      },
    },
    "rows under rows": {
      requires:
        "shows rows under the one they belong to while it is open, says how deep each stands and among how many, sorts within a parent, and loses no row",
      async run(target) {
        const props = { ...base, rowParent };
        const { update } = await mount(target, "Table", props);
        expect(namesInOrder(), "closed").toEqual(["web-2", "db-1"]);
        expect(grid(), "what it is").toHaveRole("treegrid");
        await userEvent.click(toggle("web-2"));
        expect(namesInOrder(), "open").toEqual(["web-2", "api-1", "web-10", "db-1"]);
        const places = findParts(table, "row").map((row) =>
          ["level", "posinset", "setsize", "expanded"]
            .map((name) => row.getAttribute(`aria-${name}`) ?? "-")
            .join(" "),
        );
        expect(places, "level, place, how many, open").toEqual([
          "1 1 2 true",
          "2 1 2 -",
          "2 2 2 -",
          "1 2 2 -",
        ]);
        expect(
          findParts(table, "row").map(({ dataset, style }) =>
            "nested" in dataset ? style.getPropertyValue("--livery-level") : "top",
          ),
          "the level for a style",
        ).toEqual(["top", "1", "1", "top"]);
        const inFrom = (name: string) => {
          const range = document.createRange();
          range.selectNodeContents(rowOf(name).querySelector("th") as HTMLElement);
          return range.getBoundingClientRect().left;
        };
        expect(inFrom("api-1"), "where its name begins").toBeGreaterThan(inFrom("web-2"));
        await press("Name");
        expect(namesInOrder(), "sorted").toEqual(["db-1", "web-2", "api-1", "web-10"]);
        await press("Name");
        expect(namesInOrder(), "sorted the other way").toEqual([
          "web-2",
          "web-10",
          "api-1",
          "db-1",
        ]);
        await press("Name");
        // A row whose parent is on another page, and two that each stand under the other.
        const strange = ({ id }: Machine) => ({ m1: "m2", m2: "m1", m4: "elsewhere" })[id];
        await update({ ...props, rowParent: strange, openRows: ["m1", "m2"] });
        expect(namesInOrder().toSorted(), "with parents that are not there, or in a ring").toEqual(
          machines.map(({ name }) => name).toSorted(),
        );
        // Deeper than it is made for.
        const deep = ({ id }: Machine) => ({ m2: "m1", m3: "m2", m4: "m3" })[id];
        await update({ ...props, rowParent: deep, openRows: ["m1", "m2", "m3"] });
        expect(
          findParts(table, "row").map((row) => row.getAttribute("aria-level")),
          "levels one under the other",
        ).toEqual(["1", "2", "3", "4"]);
      },
    },
    "a detail and rows under it": {
      requires: "shows what a row says of itself first, and the rows under it after that",
      async run(target) {
        await mount(target, "Table", { ...base, rowDetail, rowParent, defaultOpenRows: ["m1"] });
        expect(linesInOrder(), "the lines").toEqual([
          "web-2",
          "> web-2 has a load of 12.",
          "api-1",
          "web-10",
          "db-1",
        ]);
        expect(getPart(table, "detail"), "it stands with the rows under it").toHaveAttribute(
          "aria-level",
          "2",
        );
      },
    },
    "choosing under a row": {
      requires:
        "chooses each row for itself, says of a closed one that rows under it are chosen, and means all rows with “all”, also those that nobody sees",
      async run(target) {
        const chosen = recorder<readonly string[]>();
        const props = { ...base, rowParent, selectable: true, onSelectedChange: chosen.call };
        await mount(target, "Table", { ...props, defaultOpenRows: ["m1"] });
        const boxOf = (name: string) => rowOf(name).querySelector('[role="checkbox"]');
        await userEvent.click(boxOf("web-2") as HTMLElement);
        expect(chosen.values.at(-1), "one with rows under it").toEqual(["m1"]);
        await userEvent.click(boxOf("web-2") as HTMLElement);
        await userEvent.click(boxOf("api-1") as HTMLElement);
        expect(chosen.values.at(-1), "one under another").toEqual(["m3"]);
        await userEvent.click(toggle("web-2"));
        expect(boxOf("web-2"), "one that hides it").toHaveAttribute("aria-checked", "mixed");
        await userEvent.click(boxes()[0] as HTMLElement);
        expect(chosen.values.at(-1)?.toSorted(), "all").toEqual(["m1", "m2", "m3", "m4"]);
        await mount(target, "Table", props);
        await userEvent.click(boxOf("web-2") as HTMLElement);
        await userEvent.keyboard("{Shift>}");
        await userEvent.click(boxOf("db-1") as HTMLElement);
        await userEvent.keyboard("{/Shift}");
        expect(chosen.values.at(-1), "a range over a closed one").toEqual(["m1", "m2"]);
      },
    },
    "keys in what is open": {
      requires:
        "goes over what is open with the arrow keys, into it and through it with Tab, back to it with Escape, and leaves the arrow keys to what stands in there",
      async run(target) {
        const buttons = ({ name }: Machine) =>
          ["Ping", "Log"].map((what) =>
            createElement("button", { key: what, type: "button" }, `${what} ${name}`),
          );
        const props = { ...base, rowDetail: buttons, defaultOpenRows: ["m1"] };
        await mount(target, "Table", props, {
          around: (element) =>
            createElement(
              "div",
              {},
              createElement("button", { type: "button" }, "Before"),
              element,
              createElement("button", { type: "button" }, "After"),
            ),
        });
        const words = () => focused().textContent;
        const content = () => getPart(table, "content");
        await userEvent.tab();
        await userEvent.tab();
        expect(where(), "after Tab").toBe("header/in Name");
        await userEvent.keyboard("{ArrowDown}");
        expect(where(), "on the row").toBe("web-2/web-2");
        await userEvent.tab();
        expect(words(), "Tab on an open row").toBe("Ping web-2");
        await userEvent.keyboard("{ArrowDown}");
        expect(words(), "an arrow key in what is open").toBe("Ping web-2");
        await userEvent.tab();
        expect(words(), "Tab in what is open").toBe("Log web-2");
        await userEvent.keyboard("{Escape}");
        expect(focused(), "after Escape").toBe(content());
        await userEvent.keyboard("{ArrowDown}");
        expect(where(), "the arrow key on what is open").toBe("db-1/db-1");
        await userEvent.keyboard("{ArrowUp}");
        expect(focused(), "and back").toBe(content());
        await userEvent.keyboard("{Enter}");
        expect(words(), "Enter on what is open").toBe("Ping web-2");
        await userEvent.tab();
        await userEvent.tab();
        expect(words(), "Tab past the last control").toBe("After");
        await userEvent.tab({ shift: true });
        await userEvent.keyboard("{ArrowUp}{ArrowLeft}{Home}");
        expect(focused(), "Home on the row").toBe(toggle("web-2"));
        await userEvent.keyboard("{Enter}");
        expect(findParts(table, "content"), "Enter on the button").toHaveLength(0);
        expect(focused(), "the focus after it").toBe(toggle("web-2"));
      },
    },
    "focus and what is open": {
      requires:
        "keeps the focus where it is when rows above open, and gives it to the row when what it stood in is closed",
      async run(target) {
        const props = {
          ...base,
          rowDetail: ({ name }: Machine) => createElement("button", { type: "button" }, name),
          rowParent,
          openRows: ["m1"],
        };
        const { update } = await mount(target, "Table", props);
        await settled();
        getPart(table, "content").querySelector("button")?.focus();
        await update({ ...props, openRows: [] });
        expect(rowOf("web-2").contains(focused()), "the row whose detail closed").toBe(true);
        await update({ ...props, openRows: ["m1"] });
        loadOf("web-10").focus();
        await update({ ...props, openRows: ["m1", "m4"] });
        expect(where(), "with another one open").toBe("web-10/9");
        await update({ ...props, openRows: [] });
        expect(rowOf("web-2").contains(focused()), "the row that hides it").toBe(true);
        loadOf("db-1").focus();
        await update({ ...props, openRows: ["m1"] });
        expect(where(), "after a row above opened").toBe("db-1/71");
        await userEvent.keyboard("{ArrowUp}");
        expect(where(), "the arrow key goes on from there").toBe("web-10/9");
      },
    },
    "what opens is no news": {
      requires:
        "lets the rows below slide away from what is opened, and marks nothing in it as new",
      async run(target) {
        const props = { ...base, rowDetail, rowParent, openRows: [] as readonly string[] };
        const { update } = await mount(target, "Table", props);
        await settled();
        const row = partSelector(table, "row");
        const news: string[] = [];
        const observer = new MutationObserver((records) => {
          for (const { target: element, addedNodes } of records) {
            for (const one of [element, ...addedNodes]) {
              if (one instanceof Element && one.hasAttribute("data-arriving")) news.push("new");
            }
          }
        });
        observer.observe(document.body, {
          subtree: true,
          childList: true,
          attributeFilter: ["data-arriving"],
        });
        try {
          for (const openRows of [["m1"], []]) {
            const moved = await markedBy("data-moving", row, ["move-y"], () =>
              update({ ...props, openRows }),
            );
            const way = Number.parseFloat(moved[0]?.["move-y"] ?? "0");
            expect(Math.abs(way), "how far a row below goes").toBeGreaterThan(20);
            expect(way < 0, "rows go down when one is opened, and up again").toBe(
              openRows.length > 0,
            );
          }
        } finally {
          observer.disconnect();
        }
        expect(news, "marks of something new").toEqual([]);
      },
    },
    "open in little room": {
      requires:
        "shows what is open under its entry of the list, as wide as the list, and says with the place of a name what stands under what",
      async run(target) {
        const props = { ...base, rowDetail, rowParent, selectable: true, defaultOpenRows: ["m1"] };
        await mount(target, "Table", props, { around: room(300) });
        await poll(() => "collapsed" in getPart(table, "root").dataset, {
          message: "collapsed",
        }).toBe(true);
        await settled();
        const box = getPart(table, "scroll");
        expect(box.scrollWidth, "how wide it is").toBeLessThanOrEqual(box.clientWidth);
        const content = getPart(table, "content").getBoundingClientRect();
        expect(content.width, "how wide what is open is").toBeGreaterThan(box.clientWidth - 2);
        const above = rowOf("web-2").getBoundingClientRect();
        expect(content.top, "it stands under its entry").toBeGreaterThanOrEqual(above.bottom - 1);
        for (const [part, role] of [
          ["detail", "row"],
          ["content", "gridcell"],
          ["fold", "gridcell"],
        ] as const) {
          expect(findParts(table, part).at(-1), "what it is").toHaveAttribute("role", role);
        }
        const inFrom = (name: string) => {
          const range = document.createRange();
          range.selectNodeContents(rowOf(name).querySelector("th") as HTMLElement);
          return range.getBoundingClientRect().left;
        };
        expect(inFrom("db-1"), "names of one level").toBe(inFrom("web-2"));
        expect(inFrom("api-1"), "a name one level down").toBeGreaterThan(inFrom("web-2"));
        await userEvent.click(toggle("web-2"));
        expect(namesInOrder(), "closed").toEqual(["web-2", "db-1"]);
      },
    },
    "columns and what is open": {
      requires: "leaves the columns as wide as they are when a row is opened, whatever it shows",
      async run(target) {
        const long = "node-".repeat(80);
        const wide = () => createElement("pre", {}, long);
        const props = { ...base, rowDetail: wide, openRows: [] as readonly string[] };
        const { update } = await mount(target, "Table", props);
        const widths = () => findParts(table, "head").map((head) => head.offsetWidth);
        const before = widths();
        await update({ ...props, openRows: ["m1"] });
        expect(widths(), "the columns").toEqual(before);
        const box = getPart(table, "scroll");
        expect(box.scrollWidth, "how wide the table is").toBeLessThanOrEqual(box.clientWidth);
      },
    },
    "the place in a long table": {
      requires:
        "holds what a person reads where it is while a row opens, while what is open above changes its height, and when it closes, and tells of nothing that is only scrolled to",
      async run(target) {
        const tall =
          (id: string, height: number) =>
          ({ id: name }: Machine) =>
            createElement("div", { style: { blockSize: name === id ? height : 100 } }, name);
        const props = {
          ...base,
          rows: manyMachines(1284),
          rowDetail: tall("m3", 240),
          openRows: ["m3"] as readonly string[],
        };
        const { update } = await mount(target, "Table", props);
        await settled();
        const box = getPart(table, "scroll");
        const top = () => box.getBoundingClientRect().top;
        /** The first row that is wholly in view, and where. */
        const seen = () => {
          const head = getPart(table, "header").getBoundingClientRect().bottom;
          const row = findParts(table, "row").find(
            (one) => one.getBoundingClientRect().top >= head - 1,
          );
          const name = row?.querySelector("th")?.textContent;
          return { name, at: Math.round((row?.getBoundingClientRect().top ?? 0) - top()) };
        };
        const where = (name = "") => Math.round(rowOf(name).getBoundingClientRect().top - top());
        // Far enough that the open one is not drawn any more, and back until it is.
        box.scrollTop = 4000;
        await settled();
        const far = seen();
        await update({ ...props, rowDetail: tall("m3", 500), openRows: ["m3", "m5"] });
        await settled();
        expect(where(far.name), "after a row far above opened").toBe(far.at);
        await update({ ...props, openRows: [] });
        await settled();
        expect(where(far.name), "after all above closed").toBe(far.at);

        await update({ ...props, openRows: ["m3"] });
        box.scrollTop = 4 * 40 + 240 + 60;
        await settled();
        const near = seen();
        await update({ ...props, rowDetail: tall("m3", 500) });
        await settled();
        expect(where(near.name), "after what is open right above grew").toBe(near.at);
        await update({ ...props, rowDetail: tall("m3", 60) });
        await settled();
        expect(where(near.name), "after it shrank").toBe(near.at);

        // A row that opens itself does not move either.
        const [first] = props.openRows;
        const id = near.name?.replace("node-", "m") ?? "";
        await update({ ...props, openRows: [first, id] });
        await settled();
        expect(where(near.name), "after it opened itself").toBe(near.at);
      },
    },
    "every second row": {
      requires: "says the same of a row wherever it is scrolled to, and begins anew in each group",
      async run(target) {
        const shown = () =>
          Object.fromEntries(
            findParts(table, "row").map((row) => [
              row.querySelector('[data-livery="table.name"]')?.textContent,
              "even" in row.dataset,
            ]),
          );
        await mount(target, "Table", { ...base, rows: manyMachines(1000) });
        await settled();
        const before = shown();
        expect([before["node-0"], before["node-1"], before["node-2"]], "the first").toEqual([
          false,
          true,
          false,
        ]);
        const height = findParts(table, "row")[0]?.offsetHeight ?? 0;
        for (const rows of [9, 10, 11]) {
          getPart(table, "scroll").scrollTop = rows * height;
          await settled();
          for (const [name, even] of Object.entries(shown())) {
            expect(even, `${name}, ${rows} rows down`).toBe(before[name] ?? even);
            expect(even, `${name}, ${rows} rows down`).toBe(Number(name.slice(5)) % 2 === 1);
          }
        }
        const rowGroup = ({ region }: Machine) => region ?? "Nowhere";
        await mount(target, "Table", { ...base, rowGroup });
        expect(shown(), "in groups").toEqual({
          "web-2": false,
          "web-10": true,
          "db-1": false,
          "api-1": false,
        });
      },
    },
    "focus after a change": {
      requires: "keeps the focus in its place when the row that has it goes away",
      async run(target) {
        const { update } = await mount(target, "Table", base);
        await userEvent.tab();
        await userEvent.keyboard("{ArrowDown}{ArrowDown}");
        expect(where()).toBe("db-1/db-1");
        await update({ ...base, rows: machines.filter(({ id }) => id !== "m2") });
        expect(where(), "after its row went away").toBe("api-1/api-1");
        await update({ ...base, rows: [] });
        expect(where(), "after all rows went away").toBe("header/Name");
      },
    },
    "a row deleted from its own menu": {
      requires:
        "leaves the focus in the row that takes the place of one that a person deletes from its menu, on nothing that can be pressed",
      async run(target) {
        const { Button, ConfirmDialog, IconButton, Menu } = target.components;
        const Machines = ({ asks }: { asks: boolean }) => {
          const [rows, setRows] = useState(machines);
          const [asked, setAsked] = useState<string>();
          const remove = (id?: string) => setRows((all) => all.filter((row) => row.id !== id));
          const actions = ({ id, name }: Machine) =>
            createElement(Menu, {
              trigger: createElement(IconButton, { icon: "more", label: `More for ${name}` }),
              items: [
                {
                  id: "delete",
                  label: "Delete",
                  onPress: () => (asks ? setAsked(id) : remove(id)),
                },
              ],
            });
          return createElement(
            "main",
            null,
            createElement(target.components.Table as ComponentType<TableProps<Machine>>, {
              ...base,
              rows,
              rowActions: actions,
            }),
            createElement(ConfirmDialog, {
              title: "Delete it?",
              description: "It cannot be brought back.",
              action: "Delete it",
              open: asked !== undefined,
              onOpenChange: () => setAsked(undefined),
              onConfirm: () => remove(asked),
            }),
            createElement(Button, null, "After"),
          );
        };
        const more = (name: string) =>
          document.querySelector<HTMLElement>(`[aria-label="More for ${name}"]`);
        for (const asks of [false, true]) {
          const around = () => createElement(Machines, { asks });
          await mount(target, "Table", base, { around });
          const removeWithKeys = async (name: string) => {
            more(name)?.focus();
            await userEvent.keyboard("{Enter}");
            await poll(() => findParts(menu, "entry").length, { message: "menu" }).toBe(1);
            await settled();
            await userEvent.keyboard("{Enter}");
            if (asks) {
              const confirm = () =>
                [...document.querySelectorAll("button")].find(
                  ({ textContent }) => textContent === "Delete it",
                );
              await poll(confirm, { message: "the question" }).toBeTruthy();
              await settled();
              await userEvent.click(confirm() as HTMLElement);
            }
            await poll(() => more(name), { message: `“${name}” is gone` }).toBe(null);
          };
          const place = () => {
            const cell = focused();
            const row = cell.closest("tr")?.querySelector('[data-livery="table.name"]');
            const inTable = grid().contains(cell) && cell.matches("td, th");
            return inTable
              ? `the cell ${(cell as HTMLTableCellElement).cellIndex} of ${row?.textContent}`
              : cell.outerHTML.slice(0, 80);
          };
          const how = asks ? "after a question" : "at once";
          await removeWithKeys("db-1");
          await poll(place, { message: `one in the middle, ${how}` }).toBe("the cell 3 of api-1");
          await removeWithKeys("web-10");
          await poll(place, { message: `the last one, ${how}` }).toBe("the cell 3 of api-1");
          await userEvent.keyboard("{ArrowUp}");
          expect(focused(), "after an arrow key").toBe(more("web-2"));
        }
      },
    },
    condition: {
      requires:
        "says that it loads, that it loaded and that it failed, and keeps the rows that are there",
      async run(target) {
        const retries = recorder();
        const { update } = await mount(target, "Table", { ...base, rows: [], busy: true });
        const status = () => getPart(table, "root").querySelector('[role="status"]');
        expect(status(), "while loading").toHaveTextContent("Loading");
        expect(grid(), "while loading").toHaveAttribute("aria-busy", "true");
        await update({ ...base });
        expect(status(), "afterwards").toHaveTextContent("Loaded. Rows: 4");
        const error = "No answer from the server.";
        await update({ ...base, error, onRetry: retries.call });
        expect(getPart(table, "problem").textContent, "the problem").toContain(error);
        expect(findParts(table, "row"), "rows with an error above them").toHaveLength(4);
        await userEvent.click(
          getPart(table, "problem").querySelector("button") as HTMLButtonElement,
        );
        expect(retries.count, "after pressing the button").toBe(1);
        await update({ ...base, rows: [], empty: "No machines yet." });
        expect(getPart(emptyState, "root").textContent, "with nothing").toContain(
          "No machines yet.",
        );
      },
    },
  },
});
