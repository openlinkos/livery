import "@openlinkos/livery/base.css";
import { implementation } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import { type ComponentType, useLayoutEffect, useRef, useState } from "react";
import {
  beside,
  meddled,
  noticesFlaws,
  onceOpen,
  set,
  spoiled,
  unmoved,
  withProps,
} from "../flaws.tsx";

type Row = { readonly id: string; readonly name: string };
type Give = (value: unknown) => void;

/** Changes an attribute of all that match, unless it has the value already. */
const every =
  (selector: string, attribute: string, value: string | null) => (root: HTMLElement) => {
    for (const element of root.querySelectorAll(selector)) {
      if (element.getAttribute(attribute) === value) continue;
      if (value === null) element.removeAttribute(attribute);
      else element.setAttribute(attribute, value);
    }
  };

/** Keeps a key from the table, as if the table did not know it. */
const deaf = (...keys: readonly string[]) =>
  meddled("Table", (grid) => {
    const listen = (event: KeyboardEvent) => {
      if (!grid.isConnected) removeEventListener("keydown", listen, true);
      else if (keys.includes(event.key)) event.stopImmediatePropagation();
    };
    addEventListener("keydown", listen, true);
  });

/** Listens to the keys before the table does, as long as it is there. */
const hearing = (hear: (event: KeyboardEvent, grid: HTMLElement) => void) =>
  onceOpen("Table", (grid) => {
    const listen = (event: KeyboardEvent) => event.isTrusted && hear(event, grid);
    addEventListener("keydown", listen, true);
    return () => removeEventListener("keydown", listen, true);
  });

/** The right table, which gives other IDs of open or chosen rows than it should. */
const giving = (
  event: "onOpenRowsChange" | "onSelectedChange",
  change: (ids: readonly string[]) => readonly string[],
) =>
  withProps("Table", (props) => ({
    [event]: (ids: string[]) => (props[event] as Give | undefined)?.(change(ids)),
  }));

/** The row of a machine. */
const rowOf = (grid: ParentNode, name: string) =>
  [...grid.querySelectorAll<HTMLElement>('[data-livery="table.row"]:not([inert])')].find(
    (row) => row.querySelector('[data-livery="table.name"]')?.textContent === name,
  );

noticesFlaws(suites.table, {
  reorder: unmoved("Table", '"row" with data-moving'),
  semantics: {
    "it is a plain table": {
      component: meddled("Table", (grid) => grid.removeAttribute("role")),
      because: "grid",
    },
    "it has another name": {
      component: withProps("Table", () => ({ label: "Other" })),
      because: "accessible name",
    },
    "the column of the actions has no words over it": {
      component: spoiled("Table", (root) => {
        const words = root.querySelector('th[data-livery="table.actions"] > span')?.firstChild;
        if (words?.nodeValue) words.nodeValue = "";
      }),
      because: "the words over the actions",
    },
    "the first cell is like any other": {
      component: spoiled("Table", every('[data-livery="table.name"]', "role", "gridcell")),
      because: "rowheader",
    },
    "every box has the same name": {
      component: spoiled("Table", (grid) => {
        every('tbody [role="checkbox"]', "aria-labelledby", null)(grid);
        every('tbody [role="checkbox"]', "aria-label", "Select")(grid);
      }),
      because: "the box of a row",
    },
  },
  touch: {
    "the marks wait for a pointer": {
      component: meddled("Table", (root) => {
        for (const mark of root.querySelectorAll<HTMLElement>("[data-livery='table.mark']")) {
          mark.style.visibility = "hidden";
        }
      }),
      because: "a mark that can be seen",
    },
  },
  sorting: {
    "it sorts letter by letter": {
      component: withProps("Table", ({ columns }) => ({
        columns: (columns as { id: string }[]).map((column) =>
          column.id === "name"
            ? { ...column, sortValue: ({ name }: Row) => name.replace("10", "1") }
            : column,
        ),
      })),
      because: "names, once pressed",
    },
    "it does not say how it is sorted": {
      component: spoiled("Table", every("[aria-sort]", "aria-sort", "none")),
      because: "aria-sort",
    },
    "numbers start with the lowest": {
      component: withProps("Table", ({ columns }) => ({
        columns: (columns as object[]).map((column) => ({ ...column, kind: "text" })),
      })),
      because: "numbers, once pressed",
    },
    "rows without a value come first": {
      component: withProps("Table", ({ columns }) => ({
        columns: (columns as { sortValue?: (row: Row) => unknown }[]).map((column) => ({
          ...column,
          ...(column.sortValue && { sortValue: (row: Row) => column.sortValue?.(row) ?? 1000 }),
        })),
      })),
      because: "numbers, once pressed",
    },
    "it gives something else": {
      component: withProps("Table", ({ onSortChange }) => ({
        onSortChange: () => (onSortChange as Give)("name"),
      })),
      because: "what it gives",
    },
  },
  "project sorts": {
    "it sorts as well": {
      component: withProps("Table", ({ columns, sort }) => ({
        columns: (columns as object[]).map((column) => ({
          ...column,
          sortValue: ({ name }: Row) => name,
        })),
        defaultSort: sort,
      })),
      because: "web-2",
    },
    "it shows the sort before the project agrees": {
      component: withProps("Table", () => ({ sort: undefined })),
      because: "before `sort` changes",
    },
  },
  selection: {
    "it forgets what is on another page": {
      component: withProps("Table", ({ onSelectedChange }) => ({
        onSelectedChange: (ids: string[]) =>
          (onSelectedChange as Give)(ids.filter((id) => id !== "elsewhere")),
      })),
      because: "one",
    },
    "Shift does nothing": {
      component: beside("Table", () => {
        const listen = (event: MouseEvent) => {
          if (!event.shiftKey || !(event.target instanceof Element)) return;
          event.stopPropagation();
          event.preventDefault();
          event.target
            .closest('[role="checkbox"]')
            ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        };
        addEventListener("click", listen, true);
        return () => removeEventListener("click", listen, true);
      }),
      because: "a range",
    },
    "a chosen row does not say so": {
      component: spoiled("Table", every("tbody tr", "aria-selected", null)),
      because: "its row",
    },
    "the box in the header is never half": {
      component: spoiled("Table", every('thead [aria-checked="mixed"]', "aria-checked", "false")),
      because: "the box in the header",
    },
  },
  keyboard: {
    "every control is a stop": {
      component: deaf("Tab"),
      because: "after leaving with Tab",
    },
    "arrows do nothing": {
      component: deaf("ArrowDown", "ArrowRight"),
      because: "after {ArrowDown}",
    },
    "End does nothing": {
      component: deaf("End"),
      because: "after {End}",
    },
  },
  "page keys": {
    "Page Down does nothing": { component: deaf("PageDown"), because: "after Page Down" },
    "Page Up does nothing": { component: deaf("PageUp"), because: "after Page Up" },
  },
  "right to left": {
    "the arrows are not mirrored": {
      component: hearing((event) => {
        const other = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" }[event.key];
        if (!other) return;
        event.stopImmediatePropagation();
        event.target?.dispatchEvent(new KeyboardEvent("keydown", { key: other, bubbles: true }));
      }),
      because: "after the arrow to the left",
    },
  },
  "columns that do not fit": {
    "the focus goes where nobody sees it": {
      component: meddled("Table", (grid) => {
        grid.parentElement?.style.setProperty("overflow", "clip");
      }),
      because: "after End",
    },
    "the first column covers it": {
      component: meddled("Table", (grid) => {
        grid.addEventListener("focusin", () => {
          grid.parentElement?.style.setProperty("scroll-padding", "0px", "important");
        });
      }),
      because: "on the way back",
    },
  },
  "little room": {
    "it stays a table": {
      component: spoiled("Table", (grid) => {
        const root = grid.closest('[data-livery="table"]');
        root?.removeAttribute("data-collapsed");
      }),
      because: "collapsed",
    },
    "the values have no labels": {
      component: spoiled("Table", (grid) => {
        for (const term of grid.querySelectorAll('[data-livery="table.term"]')) {
          if (term.textContent) term.textContent = "";
        }
      }),
      because: "labels in a row",
    },
    "it reaches out at the side": {
      component: meddled("Table", (grid) => {
        grid.style.minInlineSize = "400px";
      }),
      because: "how wide it is",
    },
    "browsers take it for boxes": {
      component: spoiled("Table", every('[data-livery="table.cell"]', "role", null)),
      because: "what it is",
    },
    "nothing can be sorted": {
      component: withProps("Table", () => ({ sort: null })),
      because: "sorted by a number",
    },
  },
  "a small table": {
    "it is always a list": {
      component: spoiled("Table", (grid) => {
        const root = grid.closest('[data-livery="table"]');
        if (!root?.hasAttribute("data-collapsed")) root?.setAttribute("data-collapsed", "");
      }),
      because: "collapsed",
    },
  },
  "keyboard choice": {
    "the space bar scrolls": {
      component: deaf(" "),
      because: "the space bar on a cell",
    },
    "Ctrl and A marks the page": {
      component: deaf("a"),
      because: "Ctrl and A",
    },
  },
  "keyboard choice at the box": {
    "the box takes the space bar as well": {
      component: hearing(({ key, target }) => {
        if (key === " " && target instanceof HTMLElement) setTimeout(() => target.click());
      }),
      because: "the space bar on the box",
    },
  },
  opening: {
    "only the first cell opens it": {
      component: meddled("Table", (grid) => {
        for (const cell of grid.querySelectorAll<HTMLElement>('[data-livery="table.cell"]')) {
          cell.onclick = (event) => event.stopPropagation();
        }
      }),
      because: "after a press on another cell",
    },
    "a control in the row opens it too": {
      component: withProps("Table", ({ rowActions, onRowPress }) => ({
        rowActions: (row: Row) => (
          <span onPointerUp={() => (onRowPress as Give)(row)} role="presentation">
            {(rowActions as (row: Row) => never)(row)}
          </span>
        ),
      })),
      because: "after pressing controls in it",
    },
    "Enter does nothing": {
      component: deaf("Enter"),
      because: "after Enter",
    },
  },
  address: {
    "it is a button that navigates": {
      component: withProps("Table", () => ({ rowHref: undefined, onRowPress: () => {} })),
      because: "link",
    },
  },
  columns: {
    "every column can be hidden": {
      component: withProps("Table", ({ columns }) => ({
        columns: (columns as object[]).map((column) => ({ ...column, optional: true })),
      })),
      because: "which have to stay",
    },
    "the project decides and does nothing": {
      component: withProps("Table", () => ({ hiddenColumns: [] })),
      because: "after hiding one",
    },
  },
  groups: {
    "groups stand in the order of the sort": {
      component: withProps("Table", ({ rows }) => ({ rows: (rows as Row[]).toReversed() })),
      because: "the groups",
    },
    "rows are not sorted in their group": {
      component: withProps("Table", () => ({ defaultSort: null })),
      because: "the groups",
    },
  },
  "thousands of rows": {
    "it does not say how many there are": {
      component: meddled("Table", (grid) => grid.removeAttribute("aria-rowcount")),
      because: "how many there are",
    },
    "it draws all of them": {
      component: withProps("Table", ({ rows }) => ({ rows: (rows as Row[]).slice(0, 100) })),
      because: "rows that are drawn",
    },
    "the keyboard ends at the last row that is drawn": {
      component: deaf("End"),
      because: "after Ctrl and End",
    },
  },
  "sorted once": {
    "it sorts at every step": {
      component: function Flawed(props) {
        const [, scrolled] = useState(0);
        const Right = implementation.Table as ComponentType<Readonly<Record<string, unknown>>>;
        return (
          <div onScrollCapture={(event) => scrolled((event.target as Element).scrollTop)}>
            <Right {...props} rows={[...(props.rows as Row[])]} />
          </div>
        );
      },
      because: "comparisons while scrolling",
    },
  },
  "only what comes": {
    "all rows in view are drawn again at every step": {
      component: function Flawed(props) {
        const [, scrolled] = useState(0);
        const Right = implementation.Table as ComponentType<Readonly<Record<string, unknown>>>;
        return (
          <div onScrollCapture={(event) => scrolled((event.target as Element).scrollTop)}>
            <Right {...props} rowActions={() => null} />
          </div>
        );
      },
      because: "rows in view that are drawn again",
    },
    "a row that is scrolled into view comes in": {
      component: beside("Table", () => {
        const observer = new MutationObserver((records) => {
          for (const row of records.flatMap(({ addedNodes }) => [...addedNodes])) {
            if (row instanceof HTMLTableRowElement) row.setAttribute("data-entering", "");
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        return () => observer.disconnect();
      }),
      because: "rows that come or leave while scrolling",
    },
    "every row is there": {
      component: withProps("Table", ({ rows }) => ({ rows: (rows as Row[]).slice(0, 100) })),
      because: "rows that are there",
    },
  },
  "rows that open": {
    "only the button opens a row": {
      component: spoiled("Table", (grid) => {
        for (const cell of grid.querySelectorAll<HTMLElement>('[data-livery="table.cell"]')) {
          cell.onclick = (event) => event.stopPropagation();
        }
      }),
      because: "after a press on a cell",
    },
    "every row has a button": {
      component: withProps("Table", ({ rowDetail }) => ({
        rowDetail: (row: Row) => (rowDetail as (row: Row) => unknown)(row) ?? "Nothing more.",
      })),
      because: "buttons",
    },
    "it closes what was open before": {
      component: giving("onOpenRowsChange", (ids) => ids.slice(-1)),
      because: "after a press on a cell",
    },
    "Enter does nothing": {
      component: deaf("Enter"),
      because: "after Enter on a cell",
    },
    "a press in what is open closes it": {
      component: withProps("Table", ({ rowDetail, onOpenRowsChange }) => ({
        rowDetail: (row: Row) => {
          const content = (rowDetail as (row: Row) => never)(row);
          if (!content) return null;
          return (
            <span onPointerUp={() => (onOpenRowsChange as Give)([])} role="presentation">
              {content}
            </span>
          );
        },
      })),
      because: "after a press in what is open",
    },
    "it stands at the end of the table": {
      component: spoiled<HTMLTableElement>("Table", (grid) => {
        const [body] = grid.tBodies;
        const detail = body?.querySelector('[data-livery="table.detail"]');
        if (detail && detail !== body?.lastElementChild) body?.append(detail);
      }),
      because: "the lines",
    },
  },
  "open rows of a project": {
    "a row opens before the project agrees": {
      component: withProps("Table", ({ openRows }) => ({
        openRows: undefined,
        defaultOpenRows: openRows,
      })),
      because: "before `openRows` changes",
    },
    "a row with nothing to show says that it is open": {
      component: spoiled("Table", (grid) => set(rowOf(grid, "api-1"), "data-open", "")),
      because: "that row says that it is open",
    },
    "a row with nothing to show has an empty line under it": {
      component: withProps("Table", ({ rowDetail }) => ({
        rowDetail: (row: Row) => (rowDetail as (row: Row) => unknown)(row) ?? " ",
      })),
      because: "for a row with nothing to show",
    },
  },
  "names of what opens": {
    "every button has the same name": {
      component: spoiled("Table", every('[data-livery="table.toggle"]', "aria-labelledby", null)),
      because: "the button",
    },
    "it does not say that a row is open": {
      component: spoiled("Table", every('[data-livery="table.toggle"]', "aria-expanded", "false")),
      because: "open",
    },
    "it does not say what it opens": {
      component: spoiled("Table", every('[data-livery="table.toggle"]', "aria-controls", null)),
      because: "what it says it controls",
    },
    "what is open has no name": {
      component: spoiled(
        "Table",
        every('[data-livery="table.content"] > *', "aria-labelledby", null),
      ),
      because: "what is open",
    },
    "nothing says what the buttons are for": {
      component: spoiled("Table", (grid) => {
        const words = grid.querySelector('th[data-livery="table.fold"] > span')?.firstChild;
        if (words?.nodeValue) words.nodeValue = "";
      }),
      because: "the words over the buttons",
    },
  },
  "rows under rows": {
    "they are shown before anybody asks": {
      component: withProps("Table", () => ({ defaultOpenRows: ["m1"] })),
      because: "closed",
    },
    "it is a plain grid": {
      component: spoiled("Table", (grid) => set(grid, "role", "grid")),
      because: "what it is",
    },
    "a row does not say how deep it stands": {
      component: spoiled("Table", every('[data-livery="table.row"]', "aria-level", null)),
      because: "level, place, how many, open",
    },
    "a style cannot know how deep it stands": {
      component: spoiled("Table", (grid) => {
        for (const row of grid.querySelectorAll<HTMLElement>("[data-nested]")) {
          if (row.style.getPropertyValue("--livery-level")) {
            row.style.removeProperty("--livery-level");
          }
        }
      }),
      because: "the level for a style",
    },
    "all names begin at the same place": {
      component: spoiled("Table", (grid) => {
        for (const name of grid.querySelectorAll<HTMLElement>('[data-livery="table.name"]')) {
          if (!name.style.paddingInlineStart) name.style.paddingInlineStart = "4px";
        }
      }),
      because: "where its name begins",
    },
    "it sorts all rows together": {
      component: withProps("Table", ({ rowParent, sort }) => ({
        rowParent,
        sort: sort ?? undefined,
        columns: [
          {
            id: "name",
            label: "Name",
            cell: ({ name }: Row) => name,
            sortValue: ({ id, name }: Row) => (id === "m1" ? "a" : name),
          },
        ],
      })),
      because: "sorted",
    },
    "a row whose parent is on another page is lost": {
      component: withProps("Table", ({ rows, rowParent }) => {
        const parent = rowParent as (row: Row) => string | null | undefined;
        const ids = (rows as Row[]).map(({ id }) => id);
        return { rows: (rows as Row[]).filter((row) => ids.includes(parent(row) ?? "m1")) };
      }),
      because: "with parents that are not there",
    },
    "there is one level and no more": {
      component: withProps("Table", ({ rowParent }) => ({
        rowParent: (row: Row) => {
          const above = (rowParent as (row: Row) => string | undefined)(row);
          return row.id === "m4" && above === "m3" ? "m1" : above;
        },
      })),
      because: "levels one under the other",
    },
  },
  "a detail and rows under it": {
    "it shows only what the row says": {
      component: withProps("Table", () => ({ rowParent: undefined })),
      because: "the lines",
    },
    "it shows only the rows": {
      component: withProps("Table", () => ({ rowDetail: undefined })),
      because: "the lines",
    },
    "what it says stands beside the row and not under it": {
      component: spoiled("Table", every('[data-livery="table.detail"]', "aria-level", null)),
      because: "it stands with the rows under it",
    },
  },
  "choosing under a row": {
    "a row takes along what stands under it": {
      component: giving("onSelectedChange", (ids) =>
        ids.includes("m1") ? [...new Set([...ids, "m3", "m4"])] : ids,
      ),
      because: "one with rows under it",
    },
    "a closed row keeps to itself what is chosen in it": {
      component: spoiled("Table", every('tbody [aria-checked="mixed"]', "aria-checked", "false")),
      because: "one that hides it",
    },
    "all are those that one sees": {
      component: giving("onSelectedChange", (ids) => (ids.length === 4 ? ["m1", "m2"] : ids)),
      because: "all",
    },
    "a range takes along what nobody sees": {
      component: giving("onSelectedChange", (ids) =>
        ids.length === 2 ? ["m1", "m3", "m4", "m2"] : ids,
      ),
      because: "a range over a closed one",
    },
  },
  "keys in what is open": {
    "Tab passes over what is open": {
      component: withProps("Table", ({ rowDetail }) => ({
        rowDetail: (row: Row) => <div inert>{(rowDetail as (row: Row) => never)(row)}</div>,
      })),
      because: "Tab on an open row",
    },
    "every control after it is a stop": {
      component: deaf("Tab"),
      because: "Tab past the last control",
    },
    "the arrow keys go on in there": {
      component: hearing(({ key, target }, grid) => {
        const isInside = target instanceof Element && target.matches("tbody td td *, tbody p, p *");
        const isButton =
          target instanceof HTMLButtonElement &&
          target.closest('[data-livery="table.content"]') !== null;
        if (key !== "ArrowDown" || (!isInside && !isButton)) return;
        rowOf(grid, "db-1")?.querySelector("th")?.focus();
      }),
      because: "an arrow key in what is open",
    },
    "Escape does nothing": {
      component: deaf("Escape"),
      because: "after Escape",
    },
    "the focus goes with it": {
      component: spoiled("Table", (grid) => {
        const isOpen = grid.querySelector('[data-livery="table.detail"]:not([inert])');
        if (!isOpen) (document.activeElement as HTMLElement | null)?.blur();
      }),
      because: "the focus after it",
    },
  },
  "focus and what is open": {
    "the focus is lost with what it stood in": {
      component: meddled("Table", (_, { openRows }) => {
        if ((openRows as string[]).length === 0)
          (document.activeElement as HTMLElement | null)?.blur();
      }),
      because: "the row whose detail closed",
    },
    "what opens takes the focus": {
      component: meddled("Table", (grid, { openRows }) => {
        if ((openRows as string[]).length === 2) rowOf(grid, "web-2")?.querySelector("th")?.focus();
      }),
      because: "with another one open",
    },
  },
  "what opens is no news": {
    ...unmoved("Table", "how far a row below goes"),
    "what comes is lit as if it was new": {
      component: beside("Table", () => {
        const observer = new MutationObserver((records) => {
          for (const row of records.flatMap(({ addedNodes }) => [...addedNodes])) {
            if (row instanceof HTMLTableRowElement) row.setAttribute("data-arriving", "");
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        return () => observer.disconnect();
      }),
      because: "marks of something new",
    },
  },
  "open in little room": {
    "it reaches out at the side": {
      component: spoiled("Table", (grid) => {
        const content = grid.querySelector<HTMLElement>('[data-livery="table.content"]');
        if (content && !content.style.minInlineSize) content.style.minInlineSize = "400px";
      }),
      because: "how wide it is",
    },
    "it is as wide as its words": {
      component: spoiled("Table", (grid) => {
        const content = grid.querySelector<HTMLElement>('[data-livery="table.content"]');
        if (content && !content.style.inlineSize) content.style.inlineSize = "120px";
      }),
      because: "how wide what is open is",
    },
    "browsers take it for boxes": {
      component: spoiled("Table", every('[data-livery="table.detail"]', "role", null)),
      because: "what it is",
    },
    "a list has no levels": {
      component: spoiled("Table", (grid) => {
        for (const row of grid.querySelectorAll<HTMLElement>('[data-livery="table.row"]')) {
          if (!row.style.paddingInlineStart) row.style.paddingInlineStart = "8px";
        }
      }),
      because: "a name one level down",
    },
    "names stand where their buttons leave them": {
      component: spoiled("Table", (grid) => {
        const cell = rowOf(grid, "db-1")?.querySelector<HTMLElement>('[data-livery="table.name"]');
        if (cell && !cell.style.marginInlineStart) cell.style.marginInlineStart = "12px";
      }),
      because: "names of one level",
    },
  },
  "columns and what is open": {
    "a long line widens the table": {
      component: spoiled("Table", (grid) => {
        const shown = grid.querySelector<HTMLElement>('[data-livery="table.content"] > *');
        if (!shown || shown.style.contain) return;
        shown.style.contain = "none";
        shown.style.maxInlineSize = "none";
        shown.style.inlineSize = "max-content";
      }),
      because: "the columns",
    },
  },
  "the place in a long table": {
    "the rows go away under the eyes of a person": {
      component: function Flawed(props) {
        const Right = implementation.Table as ComponentType<Readonly<Record<string, unknown>>>;
        const open = (props.openRows as readonly string[]).join(" ");
        const seen = useRef(open);
        useLayoutEffect(() => {
          if (seen.current === open) return;
          seen.current = open;
          const box = document.querySelector('[data-livery="table.scroll"]');
          if (box && box.scrollTop > 0) box.scrollTop -= 60;
        }, [open]);
        return <Right {...props} />;
      },
      because: "after a row far above opened",
    },
    "what grows pushes the rest away": {
      component: beside("Table", (props) => {
        const { openRows } = props as { openRows: readonly string[] };
        const box = document.querySelector('[data-livery="table.scroll"]');
        const before = box?.scrollTop ?? 0;
        if (openRows.length !== 1 || !box || before === 0 || before > 1000) return undefined;
        const frame = requestAnimationFrame(() => box.scrollBy(0, before - box.scrollTop));
        return () => cancelAnimationFrame(frame);
      }),
      because: "after what is open right above grew",
    },
  },
  "every second row": {
    "it counts the rows that are drawn": {
      component: spoiled("Table", (grid) => {
        for (const [index, row] of [...grid.querySelectorAll("tbody tr[data-index]")].entries()) {
          set(row, "data-even", index % 2 ? "" : null);
        }
      }),
      because: "rows down",
    },
    "it counts through the groups": {
      component: spoiled("Table", (grid) => {
        for (const row of grid.querySelectorAll<HTMLElement>('[data-livery="table.row"]')) {
          set(row, "data-even", Number(row.dataset.index) % 2 ? "" : null);
        }
      }),
      because: "in groups",
    },
  },
  "focus after a change": {
    "the focus is lost with the row": {
      component: meddled("Table", (_, { rows }) => {
        if ((rows as Row[]).length < 4) (document.activeElement as HTMLElement | null)?.blur();
      }),
      because: "after its row went away",
    },
  },
  "a row deleted from its own menu": {
    "the focus is lost": {
      component: beside("Table", () => {
        const lose = ({ target }: FocusEvent) => {
          if (target instanceof HTMLTableCellElement) target.blur();
        };
        addEventListener("focusin", lose);
        return () => removeEventListener("focusin", lose);
      }),
      because: "one in the middle, at once",
    },
    "the same button of the next row has it": {
      component: beside("Table", () => {
        const pass = ({ target }: FocusEvent) => {
          if (target instanceof HTMLTableCellElement) target.querySelector("button")?.focus();
        };
        addEventListener("focusin", pass);
        return () => removeEventListener("focusin", pass);
      }),
      because: "one in the middle, at once",
    },
  },
  condition: {
    "it loads in silence": {
      component: withProps("Table", () => ({ busy: false })),
      because: "while loading",
    },
    "rows go away with an error": {
      component: withProps("Table", ({ rows, error }) => ({ rows: error ? [] : rows })),
      because: "rows with an error above them",
    },
    "the button does nothing": {
      component: withProps("Table", () => ({ onRetry: () => {} })),
      because: "after pressing the button",
    },
    "it does not say why it is empty": {
      component: withProps("Table", () => ({ empty: undefined })),
      because: "No machines yet.",
    },
  },
});
