import type { ReactNode } from "react";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const table = {
  name: "Table",
  summary: "Compares many things of one kind: one row for each thing, one column for each fact.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What is listed: “Machines”. It is spoken, not shown: a title says it on screen.",
    },
    rows: {
      type: "typed",
      typescript: "readonly Row[]",
      required: true,
      description:
        "The things, one for each row, in the order in which they stand without a sort. A new list means new rows, which are sorted anew, so do not make one at every render.",
    },
    rowId: {
      type: "typed",
      typescript: "(row: Row) => string",
      description:
        "What tells a row from all others, for ever. Can be left out when every row has an `id`.",
    },
    columns: {
      type: "items",
      part: "head",
      required: true,
      description:
        "The facts, in the order in which they are read. The first one names the thing: it stays in view, and a screen reader says it with every other cell.",
      fields: {
        id: { type: "string", required: true, description: "Tells it from the other columns." },
        label: { type: "text", required: true, description: "The head: one or two words." },
        cell: {
          type: "typed",
          typescript: "(row: Row) => ReactNode",
          required: true,
          description:
            "What stands in it for a row: text, a number, or components such as `Link` and `IconButton`. `null` and an empty text show that there is no value.",
        },
        kind: {
          type: "enum",
          values: {
            text: "Words, marks, moments. They start at one line.",
            number: "Amounts to compare. Their digits stand under each other.",
          },
          default: "text",
          description: "What is compared in it.",
        },
        sortValue: {
          type: "typed",
          typescript: "(row: Row) => string | number | Date | null | undefined",
          description:
            "What the table sorts the column by. Rows without a value come last. Only when all rows are there.",
        },
        sortable: {
          type: "boolean",
          description:
            "The project sorts by it, usually on the server, when `onSortChange` says so. Not needed with `sortValue`.",
        },
        optional: {
          type: "boolean",
          description: "A person can hide it. The first column cannot be hidden.",
        },
      },
    },
    sort: {
      type: "typed",
      typescript: '{ column: string; direction: "ascending" | "descending" } | null',
      controlled: true,
      description:
        "The column that the rows are sorted by, when the project keeps it. `null` is the order in which they were given.",
    },
    defaultSort: {
      type: "typed",
      typescript: '{ column: string; direction: "ascending" | "descending" } | null',
      description: "The sort at the start, when the table keeps it itself.",
    },
    onSortChange: {
      type: "event",
      gives: {
        typescript: '{ column: string; direction: "ascending" | "descending" } | null',
      },
      description:
        "Called when a person presses a head. The first press sorts, the second turns the order around, the third takes the sort away.",
    },
    selectable: {
      type: "boolean",
      description:
        "Rows can be chosen, to do something with several at once. Goes with a `BulkBar`.",
    },
    selected: {
      type: "strings",
      controlled: true,
      description:
        "The IDs of the chosen rows, when the project keeps them. Those that are not among `rows`, such as rows on another page, stay chosen.",
    },
    defaultSelected: {
      type: "strings",
      description: "The IDs of the rows chosen at the start, when the table keeps them itself.",
    },
    onSelectedChange: {
      type: "event",
      gives: "strings",
      description: "Called with the IDs of all chosen rows.",
    },
    hiddenColumns: {
      type: "strings",
      controlled: true,
      description:
        "The IDs of the hidden columns, when the project keeps them. Keep them for the person: nobody wants to hide a column twice.",
    },
    defaultHiddenColumns: {
      type: "strings",
      description: "The IDs of the columns hidden at the start, when the table keeps them itself.",
    },
    onHiddenColumnsChange: {
      type: "event",
      gives: "strings",
      description: "Called with the IDs of all hidden columns.",
    },
    rowHref: {
      type: "typed",
      typescript: "(row: Row) => string",
      description:
        "The address of the thing. The first cell becomes a link to it, and a press anywhere in the row follows it.",
    },
    onRowPress: {
      type: "event",
      gives: { typescript: "Row" },
      description:
        "Called when a person opens a row, for example to show it in a `Drawer`. The first cell becomes a button. With `rowHref` it is called as well.",
    },
    currentRow: {
      type: "string",
      description: "The ID of the row that is open beside the table.",
    },
    rowActions: {
      type: "typed",
      typescript: "(row: Row) => ReactNode",
      description:
        "What can be done with one row: up to two `IconButton`, or one with a `Menu`. They stand at the end of the row and name it: “Delete web-1”.",
    },
    rowGroup: {
      type: "typed",
      typescript: "(row: Row) => string",
      description:
        "Puts rows under headings: the name of the group a row belongs to. Groups stand in the order in which their first rows were given; a sort holds within each group.",
    },
    groupSummary: {
      type: "typed",
      typescript: "(rows: readonly Row[]) => ReactNode",
      description: "What to say about a group in its heading, beside the number of its rows.",
    },
    rowDetail: {
      type: "typed",
      typescript: "(row: Row) => ReactNode",
      description:
        "What a person reads under a row without leaving the list: more facts, a `Diff`, the output of a run. `null` for a row that has no more to say. It is there only while the row is open, so it can load what it shows.",
    },
    rowParent: {
      type: "typed",
      typescript: "(row: Row) => string | null | undefined",
      description:
        "Puts rows under other rows of the list: the ID of the one that a row belongs to. They are shown while that one is open, and a sort holds among them. A row stands at the top without an ID, or when the ID is not among `rows`. Made for one level; what goes deeper is a `Tree`.",
    },
    openRows: {
      type: "strings",
      controlled: true,
      description:
        "The IDs of the open rows, when the project keeps them. An open row shows its detail and the rows under it.",
    },
    defaultOpenRows: {
      type: "strings",
      description: "The IDs of the rows open at the start, when the table keeps them itself.",
    },
    onOpenRowsChange: {
      type: "event",
      gives: "strings",
      description:
        "Called with the IDs of all open rows. The one that was opened last is the last.",
    },
    empty: {
      type: "node",
      description:
        "What stands in place of the rows when there are none: why, and what to do about it. Left out, it says that there is nothing.",
    },
    busy: {
      type: "boolean",
      description:
        "Rows are being loaded. Without rows their place is held, with rows they stay and are marked.",
    },
    stale: {
      type: "boolean",
      description: "The rows may be out of date, because the connection was lost for example.",
    },
    error: {
      type: "text",
      description:
        "That the rows could not be loaded, and why. Rows that are there stay, with the error above them.",
    },
    onRetry: {
      type: "event",
      description: "Called when a person asks to load again. The button is there with `error`.",
    },
  },
  parts: {
    root: { description: "The frame around everything.", family: "panel" },
    problem: {
      description:
        "Says that loading failed: a `Callout` above the rows, or an `EmptyState` in their place.",
      when: { error: true },
    },
    notice: { description: "Says that the rows may be out of date.", when: { stale: true } },
    scroll: {
      description:
        "Holds the table, which scrolls in it: down, and sideways where there is room for that.",
    },
    grid: { description: "The table itself.", in: "scroll" },
    header: { description: "The line of heads. Stays at the top while rows scroll.", in: "grid" },
    head: {
      description:
        "The head of a column. When the table is `collapsed` there is only that of the first one, or `order` in its place.",
      in: "header",
      many: true,
      when: "the table is not `collapsed`, or no column can be sorted by",
    },
    order: {
      description:
        "Holds the button with the `Menu` that sorts, in place of the heads, when the table is `collapsed`.",
      in: "header",
      when: "the table is `collapsed` and a column can be sorted by",
    },
    sorter: {
      description: "Holds the words of a head and sorts by its column.",
      in: "head",
      many: true,
      interactive: "focus",
      when: "a column has a `sortValue` or is `sortable`",
    },
    mark: {
      description: "Shows the direction of the sort, or that there can be one.",
      mayHide: "the column is not sorted, and neither the pointer nor the focus is on it",
      in: "sorter",
      many: true,
      when: "a column has a `sortValue` or is `sortable`",
    },
    picker: {
      description: "The cell at the start, in the header and in rows, with a `Checkbox`.",
      in: "grid",
      many: true,
      when: { selectable: true },
    },
    group: {
      description: "The line above the rows of a group.",
      in: "grid",
      many: "in view",
      when: { rowGroup: true, rows: true },
    },
    title: {
      description: "The name of a group, held at the start while columns scroll.",
      in: "group",
      many: true,
      when: { rowGroup: true, rows: true },
    },
    count: {
      description: "The number of rows in a group.",
      in: "title",
      many: true,
      when: { rowGroup: true, rows: true },
    },
    summary: {
      description: "What the project says about a group.",
      in: "title",
      many: true,
      when: { rowGroup: true, groupSummary: true, rows: true },
    },
    row: { description: "One thing.", in: "grid", many: "in view", when: { rows: true } },
    fold: {
      description:
        "The cell before the name, in the header and in rows, for the button that opens the row.",
      in: "grid",
      many: true,
      when: [{ rowDetail: true }, { rowParent: true }],
    },
    toggle: {
      description: "Opens the row and closes it.",
      in: "fold",
      many: true,
      interactive: "focus",
      when: "a row has a detail, or rows under it",
    },
    detail: {
      description: "The line under an open row.",
      in: "grid",
      many: "in view",
      when: "a row with a `rowDetail` is open",
    },
    content: {
      description:
        "Holds what the project shows in that line, no wider than what is seen of the table.",
      in: "detail",
      many: true,
      when: "a row with a `rowDetail` is open",
    },
    name: {
      description: "The first cell of a row. Stays at the start while columns scroll.",
      in: "row",
      many: true,
      when: { rows: true },
    },
    opener: {
      description: "The first cell's content, when it leads to the thing.",
      in: "name",
      many: true,
      interactive: "focus",
      when: [
        { rowHref: true, rows: true },
        { onRowPress: true, rows: true },
      ],
    },
    cell: {
      description: "Every other fact of a row.",
      in: "row",
      many: true,
      when: "there are rows and a second column",
    },
    term: {
      description: "The label of the column beside its value, when the table is `collapsed`.",
      in: "cell",
      many: true,
      when: "the table is `collapsed` and has a second column",
    },
    value: {
      description:
        "Holds what the project puts into a cell. Without a box of its own (`display: contents`) as long as the table is not `collapsed`.",
      in: "cell",
      many: true,
      when: "there are rows and a second column",
    },
    blank: {
      description: "Stands where a row has no value.",
      in: "row",
      many: true,
      when: "a cell is `null` or empty",
    },
    actions: {
      description:
        "The cell at the end, in the header and in rows. In the header it holds the button with the `Menu` of the columns.",
      in: "grid",
      many: true,
      when: "there are `rowActions` or an `optional` column",
    },
    loading: {
      description: "Holds the `Skeleton` while the first rows are loaded.",
      when: { busy: true, rows: false, error: false },
    },
  },
  states: {
    busy: { description: "Rows are being loaded.", when: { busy: true } },
    stale: {
      shownBy: "notice",
      description: "The rows may be out of date.",
      when: { stale: true },
    },
    collapsed: {
      description:
        "It is a list. Each row has its name and actions on one line and its other values below, each beside the label of its column.",
      when: "its columns need more room than there is, and there is less than 40rem",
    },
    overflowing: {
      description: "Not all columns fit, so they scroll under the first one.",
      on: "scroll",
      when: "the columns need more room than there is, and there is 40rem or more",
    },
    stuck: {
      description: "Rows have scrolled under it.",
      on: "header",
      when: "a person scrolls down in a long table",
    },
    ascending: {
      description: "The rows are sorted by it, the lowest first.",
      on: "head",
      when: "`sort` names the column with `ascending`",
    },
    descending: {
      description: "The rows are sorted by it, the highest first.",
      on: "head",
      when: "`sort` names the column with `descending`",
    },
    selected: {
      shownBy: "picker",
      description: "It is chosen.",
      on: "row",
      when: "`selected` has its ID",
    },
    current: { description: "It is open beside the table.", on: "row", when: { currentRow: true } },
    even: {
      description:
        "Every second row, counted from the header, from the heading of its group or from the row that it stands under.",
      on: "row",
      when: "there are two rows",
    },
    open: {
      shownBy: "toggle",
      description: "Its detail and the rows under it are shown.",
      on: "row",
      when: "`openRows` has its ID, and it has something to show",
    },
    nested: {
      description: "It stands under another row.",
      on: "row",
      when: "`rowParent` gives the ID of a row that is open",
    },
  },
  variables: {
    level: {
      description: "Under how many rows a `nested` one stands, one under the other: 1 or more.",
      on: "row",
    },
  },
  ref: { part: "grid", element: "HTMLTableElement" },
  messages: {
    selectAll: {
      description: "Name of the box in the header.",
      en: "Select all rows",
      "zh-CN": "选择所有行",
    },
    selectRow: {
      description: "Stands before the first cell in the name of a row's box: “Select web-1”.",
      en: "Select",
      "zh-CN": "选择",
    },
    fold: {
      description: "Spoken as the head of the column with the buttons that open rows.",
      en: "Open and close",
      "zh-CN": "展开和收起",
    },
    details: {
      description:
        "Stands before the first cell in the name of the button that opens a row, and of what it opens: “Details of web-1”.",
      en: "Details of",
      "zh-CN": "详情",
    },
    nested: {
      description:
        "Stands there instead when a row has no detail and others under it: “Rows under web-1”.",
      en: "Rows under",
      "zh-CN": "下级行",
    },
    actions: {
      description: "Spoken as the head of the column of actions.",
      en: "Actions",
      "zh-CN": "操作",
    },
    sort: {
      description: "On the button that sorts, when the rows stand as they were given.",
      en: "Sort",
      "zh-CN": "排序",
    },
    sorted: {
      description: "On the button that sorts, with the column and the direction.",
      en: "Sort: {by}",
      "zh-CN": "排序：{by}",
    },
    ascending: {
      description: "The column that the rows are sorted by, the lowest first.",
      en: "{column}, ascending",
      "zh-CN": "{column}，升序",
    },
    descending: {
      description: "The column that the rows are sorted by, the highest first.",
      en: "{column}, descending",
      "zh-CN": "{column}，降序",
    },
    columns: {
      description: "Name of the button and the list for the columns.",
      en: "Choose columns",
      "zh-CN": "选择要显示的列",
    },
    none: { description: "Spoken where a cell is empty.", en: "None", "zh-CN": "无" },
    nothing: {
      description: "Shown when there are no rows and the project says nothing.",
      en: "There is nothing here.",
      "zh-CN": "这里没有内容。",
    },
    loading: { description: "Spoken when loading starts.", en: "Loading", "zh-CN": "正在加载" },
    loaded: {
      description: "Spoken when loading ends.",
      en: "Loaded. Rows: {count}",
      "zh-CN": "已加载，共 {count} 行",
    },
    stale: {
      description: "Shown above rows that may be out of date.",
      en: "These rows may be out of date.",
      "zh-CN": "这些内容可能已过时。",
    },
  },
} as const satisfies ComponentDefinition;

/** The column that rows are sorted by. */
export interface TableSort {
  readonly column: string;
  readonly direction: "ascending" | "descending";
}

type Columns = PropsOf<typeof table>["columns"][number];

/** One fact about every row, see `columns`. */
export type TableColumn<Row> = Omit<Columns, "cell" | "sortValue"> & {
  readonly cell: (row: Row) => ReactNode;
  readonly sortValue?: ((row: Row) => string | number | Date | null | undefined) | undefined;
};

// Of `rows={[]}` nothing is known, so nothing is asked for.
type RowId<Row> = [Row] extends [{ readonly id: string }]
  ? { readonly rowId?: ((row: Row) => string) | undefined }
  : { readonly rowId: (row: Row) => string };

type Written =
  | "rows"
  | "rowId"
  | "columns"
  | "sort"
  | "defaultSort"
  | "onSortChange"
  | "rowHref"
  | "onRowPress"
  | "rowActions"
  | "rowGroup"
  | "groupSummary"
  | "rowDetail"
  | "rowParent";

export type TableProps<Row = unknown> = Omit<PropsOf<typeof table>, Written> & {
  readonly rows: readonly Row[];
  readonly columns: readonly TableColumn<Row>[];
  readonly sort?: TableSort | null | undefined;
  readonly defaultSort?: TableSort | null | undefined;
  readonly onSortChange?: ((sort: TableSort | null) => void) | undefined;
  readonly rowHref?: ((row: Row) => string) | undefined;
  readonly onRowPress?: ((row: Row) => void) | undefined;
  readonly rowActions?: ((row: Row) => ReactNode) | undefined;
  readonly rowGroup?: ((row: Row) => string) | undefined;
  readonly groupSummary?: ((rows: readonly Row[]) => ReactNode) | undefined;
  readonly rowDetail?: ((row: Row) => ReactNode) | undefined;
  readonly rowParent?: ((row: Row) => string | null | undefined) | undefined;
} & RowId<Row>;
