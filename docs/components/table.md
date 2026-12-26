# Table

Compares many things of one kind: one row for each thing, one column for each fact.

## When to use

- People look for one thing among many, or compare a fact across all of them: machines, keys, deployments, sign-ins.
- People do something with several things at once.
- The list can grow to thousands. The table draws only the rows in view.

## When not to use

| Instead of a table for | Use |
| --- | --- |
| The facts of one object | `FactList` |
| What happened, in order of time | `Timeline` |
| Things that contain things that contain things | `Tree`. One level, such as monitors in a group, is `rowParent` |
| A few objects with a picture or a summary each | `Card` in a `Grid` |
| Lines that a machine writes | `LogViewer` |
| Two texts and what differs | `Diff` |

## Examples

The usual list. The first column names the row and leads to it.

```tsx
import { IconButton, Table, type TableColumn } from "@openlinkos/livery";

interface Machine {
  id: string;
  name: string;
  region: string;
  owner: string | null;
  cpu: number;
}

const columns: readonly TableColumn<Machine>[] = [
  { id: "name", label: "Name", cell: ({ name }) => name, sortValue: ({ name }) => name },
  { id: "region", label: "Region", cell: ({ region }) => region, optional: true },
  { id: "owner", label: "Owner", cell: ({ owner }) => owner, optional: true },
  {
    id: "cpu",
    label: "CPU, %",
    kind: "number",
    cell: ({ cpu }) => cpu,
    sortValue: ({ cpu }) => cpu,
  },
];

export function Machines({ machines }: { machines: readonly Machine[] }) {
  return (
    <Table
      label="Machines"
      rows={machines}
      columns={columns}
      defaultSort={{ column: "name", direction: "ascending" }}
      rowHref={({ id }) => `/machines/${id}`}
      rowActions={({ name }) => (
        <IconButton icon="terminal" label={`Open a terminal on ${name}`} />
      )}
      empty="No machines yet."
    />
  );
}
```

Rows that can be chosen. The project keeps the IDs, because it shows them in a `BulkBar` and empties the list when the work is done.

```tsx
import { Table } from "@openlinkos/livery";
import { useState } from "react";

export function Keys({ keys }: { keys: readonly { id: string; label: string; created: string }[] }) {
  const [selected, setSelected] = useState<readonly string[]>([]);
  return (
    <Table
      label="API keys"
      rows={keys}
      columns={[
        { id: "label", label: "Key", cell: ({ label }) => label },
        { id: "created", label: "Created", cell: ({ created }) => created },
      ]}
      selectable
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}
```

One page at a time from a server. The server sorts, so the columns are `sortable` and have no `sortValue`. The rows of the last page stay until the next ones are there.

```tsx
import { Table, type TableSort } from "@openlinkos/livery";

interface SignIn {
  id: string;
  person: string;
  moment: string;
}

interface SignInsProps {
  signIns: readonly SignIn[];
  sort: TableSort | null;
  fetching: boolean;
  failure?: string;
  onSortChange: (sort: TableSort | null) => void;
  reload: () => void;
}

export function SignIns({ signIns, sort, fetching, failure, onSortChange, reload }: SignInsProps) {
  return (
    <Table
      label="Sign-ins"
      rows={signIns}
      columns={[
        { id: "person", label: "Person", cell: ({ person }) => person, sortable: true },
        { id: "moment", label: "When", cell: ({ moment }) => moment, sortable: true },
      ]}
      sort={sort}
      onSortChange={onSortChange}
      busy={fetching}
      error={failure}
      onRetry={reload}
    />
  );
}
```

Groups, with what is worth knowing about each.

```tsx
interface ChecksProps {
  checks: readonly { id: string; name: string; service: string; up: boolean }[];
}

function Checks({ checks }: ChecksProps) {
  return (
    <Table
      label="Checks by service"
      rows={checks}
      columns={[
        { id: "name", label: "Check", cell: ({ name }) => name },
        { id: "up", label: "Now", cell: ({ up }) => (up ? "Up" : "Down") },
      ]}
      rowGroup={({ service }) => service}
      groupSummary={(rows) => `${rows.filter(({ up }) => !up).length} down`}
    />
  );
}
```

Rows that open. What a person wants to know next stands under the row, and the list stays where it is.

```tsx
import { LogViewer, Table } from "@openlinkos/livery";

interface Run {
  id: string;
  version: string;
  machines: number;
  lines: readonly { id: string; text: string }[];
}

export function Runs({ runs }: { runs: readonly Run[] }) {
  return (
    <Table
      label="Runs"
      rows={runs}
      columns={[
        { id: "version", label: "Version", cell: ({ version }) => version },
        { id: "machines", label: "Machines", kind: "number", cell: ({ machines }) => machines },
      ]}
      rowDetail={({ version, lines }) =>
        lines.length > 0 && <LogViewer label={`Output of ${version}`} lines={lines} />
      }
    />
  );
}
```

Rows under rows, sorted within the one that they belong to. The groups are rows like all others, with values of their own. The project keeps which are open, because it opens those with something wrong in them.

```tsx
import { StatusBadge, Table } from "@openlinkos/livery";
import { useState } from "react";

interface Monitor {
  id: string;
  name: string;
  up: boolean;
  group: string | null;
}

export function Monitors({ monitors }: { monitors: readonly Monitor[] }) {
  const [open, setOpen] = useState(() =>
    monitors.flatMap(({ group, up }) => (group && !up ? group : [])),
  );
  return (
    <Table
      label="Monitors"
      rows={monitors}
      columns={[
        { id: "name", label: "Name", cell: ({ name }) => name, sortValue: ({ name }) => name },
        {
          id: "up",
          label: "Now",
          cell: ({ up }) => (
            <StatusBadge status={up ? "success" : "danger"} label={up ? "Up" : "Down"} />
          ),
        },
      ]}
      rowParent={({ group }) => group}
      openRows={open}
      onOpenRowsChange={setOpen}
    />
  );
}
```

## Props

<!-- generated: props Table -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What is listed: “Machines”. It is spoken, not shown: a title says it on screen. |
| `rows` | `readonly Row[]` | **required** | The things, one for each row, in the order in which they stand without a sort. A new list means new rows, which are sorted anew, so do not make one at every render. |
| `rowId` | `(row: Row) => string` |  | What tells a row from all others, for ever. Can be left out when every row has an `id`. |
| `columns` | list of entries, see below | **required** | The facts, in the order in which they are read. The first one names the thing: it stays in view, and a screen reader says it with every other cell. |
| `sort` | `{ column: string; direction: "ascending" \| "descending" } \| null` |  | The column that the rows are sorted by, when the project keeps it. `null` is the order in which they were given. |
| `defaultSort` | `{ column: string; direction: "ascending" \| "descending" } \| null` |  | The sort at the start, when the table keeps it itself. |
| `onSortChange` | `(value: { column: string; direction: "ascending" \| "descending" } \| null) => void` |  | Called when a person presses a head. The first press sorts, the second turns the order around, the third takes the sort away. |
| `selectable` | boolean | `false` | Rows can be chosen, to do something with several at once. Goes with a `BulkBar`. |
| `selected` | list of strings |  | The IDs of the chosen rows, when the project keeps them. Those that are not among `rows`, such as rows on another page, stay chosen. |
| `defaultSelected` | list of strings |  | The IDs of the rows chosen at the start, when the table keeps them itself. |
| `onSelectedChange` | `(value: readonly string[]) => void` |  | Called with the IDs of all chosen rows. |
| `hiddenColumns` | list of strings |  | The IDs of the hidden columns, when the project keeps them. Keep them for the person: nobody wants to hide a column twice. |
| `defaultHiddenColumns` | list of strings |  | The IDs of the columns hidden at the start, when the table keeps them itself. |
| `onHiddenColumnsChange` | `(value: readonly string[]) => void` |  | Called with the IDs of all hidden columns. |
| `rowHref` | `(row: Row) => string` |  | The address of the thing. The first cell becomes a link to it, and a press anywhere in the row follows it. |
| `onRowPress` | `(value: Row) => void` |  | Called when a person opens a row, for example to show it in a `Drawer`. The first cell becomes a button. With `rowHref` it is called as well. |
| `currentRow` | string |  | The ID of the row that is open beside the table. |
| `rowActions` | `(row: Row) => ReactNode` |  | What can be done with one row: up to two `IconButton`, or one with a `Menu`. They stand at the end of the row and name it: “Delete web-1”. |
| `rowGroup` | `(row: Row) => string` |  | Puts rows under headings: the name of the group a row belongs to. Groups stand in the order in which their first rows were given; a sort holds within each group. |
| `groupSummary` | `(rows: readonly Row[]) => ReactNode` |  | What to say about a group in its heading, beside the number of its rows. |
| `rowDetail` | `(row: Row) => ReactNode` |  | What a person reads under a row without leaving the list: more facts, a `Diff`, the output of a run. `null` for a row that has no more to say. It is there only while the row is open, so it can load what it shows. |
| `rowParent` | `(row: Row) => string \| null \| undefined` |  | Puts rows under other rows of the list: the ID of the one that a row belongs to. They are shown while that one is open, and a sort holds among them. A row stands at the top without an ID, or when the ID is not among `rows`. Made for one level; what goes deeper is a `Tree`. |
| `openRows` | list of strings |  | The IDs of the open rows, when the project keeps them. An open row shows its detail and the rows under it. |
| `defaultOpenRows` | list of strings |  | The IDs of the rows open at the start, when the table keeps them itself. |
| `onOpenRowsChange` | `(value: readonly string[]) => void` |  | Called with the IDs of all open rows. The one that was opened last is the last. |
| `empty` | content |  | What stands in place of the rows when there are none: why, and what to do about it. Left out, it says that there is nothing. |
| `busy` | boolean | `false` | Rows are being loaded. Without rows their place is held, with rows they stay and are marked. |
| `stale` | boolean | `false` | The rows may be out of date, because the connection was lost for example. |
| `error` | text |  | That the rows could not be loaded, and why. Rows that are there stay, with the error above them. |
| `onRetry` | `() => void` |  | Called when a person asks to load again. The button is there with `error`. |

Each entry of `columns`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Tells it from the other columns. |
| `label` | text | **required** | The head: one or two words. |
| `cell` | `(row: Row) => ReactNode` | **required** | What stands in it for a row: text, a number, or components such as `Link` and `IconButton`. `null` and an empty text show that there is no value. |
| `kind` | `"text"` \| `"number"` | `"text"` | What is compared in it.<br>`text`: Words, marks, moments. They start at one line.<br>`number`: Amounts to compare. Their digits stand under each other. |
| `sortValue` | `(row: Row) => string \| number \| Date \| null \| undefined` |  | What the table sorts the column by. Rows without a value come last. Only when all rows are there. |
| `sortable` | boolean | `false` | The project sorts by it, usually on the server, when `onSortChange` says so. Not needed with `sortValue`. |
| `optional` | boolean | `false` | A person can hide it. The first column cannot be hidden. |

`ref` gives the part `grid`, an `HTMLTableElement`.

<!-- /generated -->

## Content

- The first column holds the name by which people know the thing. Not an ID that nobody knows, not a mark, not a date.
- Heads are one or two words without a verb: “Last seen”, not “The time at which it was last seen”. A unit that holds for the whole column stands in the head: “CPU, %”.
- `kind="number"` is for amounts. A port, a version and a phone number are text: nobody asks which is larger.
- Give `null` where there is no value. Do not write “n/a”, “none” or a dash.
- Cells hold one line. What does not fit is cut off and shown when a person points at it or moves to it. Put long texts on the page of the thing.
- Four to seven columns are read, more are searched. Make those that not everyone needs `optional`, and start with them in `defaultHiddenColumns`.
- `empty` says why there is nothing and what to do: “No machines yet. Add the first one with its address.” When filters are set, it says so: “No machine matches these filters.”

### What a row opens

- Under a row stands what answers the next question about it: why it failed, what was changed, its last lines. What a person works on for a while has [a page of its own](../spec/patterns.md#from-a-list-to-one-thing), and the detail a link to it.
- Give `null` for a row that has nothing more to say. It has no button then, and nobody opens it for nothing.
- A detail is as wide as what is seen of the table and as high as it needs. It can hold anything but a `Page`: facts, a `Diff`, a chart, another `Table`. A `Section` in it is one level below the titles around the table.
- Its fields and buttons are as large as those in rows.
- A row is one of three things to a press: it leads somewhere (`rowHref`), it does something (`onRowPress`), or it opens. When it leads somewhere, only the button before its name opens it.
- One row can have a detail and rows under it. Both open together, and the detail stands first.
- A group that is a row has values to compare, a condition, a menu. When it is only a title over rows that are always there, it is a `rowGroup`. With both, a row stands in the group of its parent.
- One level is what a table is read with. What stands deeper is shown, with its place to a screen reader, and from the fifth level on it stands no further in.

## States

| State | What the project does |
| --- | --- |
| Loading for the first time | `rows={[]}` and `busy`. The table keeps the place of the rows. |
| Loading again, sorting, turning the page | `busy`, with the last rows still in `rows`. Do not empty the list first. |
| Failed | `error` with one sentence about what went wrong, and `onRetry`. With rows, the error stands above them. |
| Out of date | `stale`, when the connection that keeps the rows up to date is gone. |
| Empty | `rows={[]}` without `busy`, and `empty`. |
| Chosen | `selectable`. IDs that are not among `rows` stay in `selected`, so a choice lasts over several pages. |
| Changed by itself | Give the new `rows`, with the same `id` for the same thing. Rows go to their new places, new ones are pointed out, and those that are gone leave. |
| Current | `currentRow`, while a `Drawer` shows that row. |
| Open | Nothing, the table keeps it. Or `openRows` and `onOpenRowsChange`: to open what needs somebody, to keep it for the person, or for one row at a time with `onOpenRowsChange={(ids) => setOpen(ids.slice(-1))}`. |
| Loading what a row shows | A `Skeleton` in the detail. It is there from the moment the row is opened, so a component in it can fetch when it appears. What stands above or in view does not move when it gets higher. |
| Nothing in what a row shows, or it failed | An `EmptyState` in the detail, with `onRetry`. |
| Filtered, with rows under rows | The project keeps the parents of what it found among `rows` and opens them. Otherwise what was found stands under a closed row, or without its parent at the top. |

### In little room

On a phone, or in a narrow part of a page, the table makes a list of itself. It does so when its columns do not fit and it has less than 40rem. A small table that fits stays one. With 40rem and more, columns that do not fit scroll under the first one, which stays.

- Each row has its name and its actions on one line. Below it stand its other values, each beside the label of its column.
- One button takes the place of the heads. Its menu sorts by the same columns, in the same order of presses.
- What a row opens stands under its entry, as wide as the list. Rows under it are entries that begin further in.
- A `Table` in what a row opens is a list too.
- Nothing is left out, so a list with many columns is long. Make columns `optional` that few people need, so that they can be hidden.

The project does nothing for it, but its labels and values have to be good enough to stand alone: “Last 30 days” over a `StatusStrip`, and not “History”.

## Keyboard

The table is one stop of the Tab key, however many controls stand in it.

| Key | What it does |
| --- | --- |
| Tab, Shift and Tab | Moves into the table, to where one was the last time, and out of it. |
| Arrows | Move to the next cell. In a cell with several controls, left and right go through them. |
| Home, End | Move to the first and the last cell of the row. With Ctrl or ⌘ to the first and the last of the table. |
| Page up, Page down | Move by as many rows as are in view. |
| Enter | Opens the row, or presses the control that has the focus. On what is open under a row it goes to the first control in it. |
| Space | Chooses the row. With Shift it chooses all rows since the last one that was chosen. |
| Ctrl or ⌘ and A | Chooses all rows, or none when all are chosen. |
| Escape | Leaves a field in a cell, or what is in an open row, so that the arrow keys move again. |

What is open under a row is one stop of the arrow keys, however much is in it. When it is higher than the table, they scroll through it before they go on. In it all keys belong to what stands there. Tab leads from an open row into it, from control to control, and after the last one out of the table.

As a list the keys are the same: left and right go through the values of one row, up and down to the same value of another.

## Accessibility

- It is a grid with real rows and heads. The first cell of a row is its head, and a screen reader says it with every other cell.
- Loading, what came of it and errors are announced. Loading again while rows are there is not, so that a table that polls does not talk all the time.
- The button of a row says whether it is open, and names what it opens: “Details of web-01”, “Rows under web-01”. What is open has the same name.
- With `rowParent` it is a tree grid: every row says how deep it stands, which one it is and of how many.
- The focus stays where it is when rows above open. When what has the focus is closed, the row that was closed over it gets it.
- A box of a row that hides chosen rows is half ticked. A choice is always that of the row alone: whoever chooses a group has not chosen what is in it, and sees that.
- “All rows” are all that the table has, also those under closed rows. With Shift it is what stands between two rows on the screen.
- When only the rows in view are drawn, a screen reader still knows how many there are and which one it is at. The search of the browser finds only those that are drawn: give long lists a `FilterBar`.
- Left to the project: the buttons in `rowActions` name the row, “Delete web-01”. In the first column no link or button when the table has `rowHref` or `onRowPress`, because that cell is one already.

## Do and do not

- Do give the same `rows` while nothing changed: from a state or from `useMemo`, not `machines.filter(…)` in place. A new list is sorted anew. `columns` can be written in place: the table looks at what they give and not at whether the list is a new one.
- Do give the same `rowHref`, `rowActions`, `cell` functions and the like where the page around a long table is drawn often, for example at every letter in a search field: from outside the component, or from `useCallback`. A row is drawn again when one of them is another function. While a person scrolls, only the rows that come are drawn either way.
- Do keep what a person enters in a detail outside of it, when the list is long. Of more than 100 rows only those in view are there, and with the row its detail goes and comes back as it was at first.
- Do not open more than what needs somebody at the start. Five open rows are a page and no list.
- Do not put into a detail what the columns say already.
- Do use a stable ID. The position in the list is none: after a sort another row would be chosen.
- Do not mix who sorts. With pages from a server, a `sortValue` would sort only the page that is there.
- Do not put more than two buttons into a row. Put the others into a menu.
- Do not make cells clickable with handlers of their own. A row opens as a whole, everything else is a button.
- Do not use a table to place things on a page.

```tsx wrong
<Table
  label="Table"
  rows={machines}
  columns={[
    { id: "index", label: "#", cell: (machine) => machines.indexOf(machine) },
    { id: "owner", label: "Owner", cell: ({ owner }) => owner ?? "n/a" },
  ]}
  rowId={(machine) => String(machines.indexOf(machine))}
/>
```

```tsx
<Table
  label="Machines"
  rows={[{ id: "web-01", name: "web-01", owner: null }]}
  columns={[
    { id: "name", label: "Name", cell: ({ name }) => name },
    { id: "owner", label: "Owner", cell: ({ owner }) => owner },
  ]}
/>
```

## For styles

<!-- generated: for-styles Table -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="table"]` |  | always | The frame around everything. Family `panel`. |
| `problem` | `[data-livery="table.problem"]` | `root` | `error` | Says that loading failed: a `Callout` above the rows, or an `EmptyState` in their place. |
| `notice` | `[data-livery="table.notice"]` | `root` | `stale` | Says that the rows may be out of date. |
| `scroll` | `[data-livery="table.scroll"]` | `root` | always | Holds the table, which scrolls in it: down, and sideways where there is room for that. |
| `grid` | `[data-livery="table.grid"]` | `scroll` | always | The table itself. |
| `header` | `[data-livery="table.header"]` | `grid` | always | The line of heads. Stays at the top while rows scroll. |
| `head` | `[data-livery="table.head"]` | `header` | the table is not `collapsed`, or no column can be sorted by, one for each entry | The head of a column. When the table is `collapsed` there is only that of the first one, or `order` in its place. |
| `order` | `[data-livery="table.order"]` | `header` | the table is `collapsed` and a column can be sorted by | Holds the button with the `Menu` that sorts, in place of the heads, when the table is `collapsed`. |
| `sorter` | `[data-livery="table.sorter"]` | `head` | a column has a `sortValue` or is `sortable`, one for each entry | Holds the words of a head and sorts by its column. Acts by keyboard and pointer. |
| `mark` | `[data-livery="table.mark"]` | `sorter` | a column has a `sortValue` or is `sortable`, one for each entry | Shows the direction of the sort, or that there can be one. Not seen when the column is not sorted, and neither the pointer nor the focus is on it. |
| `picker` | `[data-livery="table.picker"]` | `grid` | `selectable`, one for each entry | The cell at the start, in the header and in rows, with a `Checkbox`. |
| `group` | `[data-livery="table.group"]` | `grid` | `rowGroup` and `rows`, one for each entry | The line above the rows of a group. |
| `title` | `[data-livery="table.title"]` | `group` | `rowGroup` and `rows`, one for each entry | The name of a group, held at the start while columns scroll. |
| `count` | `[data-livery="table.count"]` | `title` | `rowGroup` and `rows`, one for each entry | The number of rows in a group. |
| `summary` | `[data-livery="table.summary"]` | `title` | `rowGroup` and `groupSummary` and `rows`, one for each entry | What the project says about a group. |
| `row` | `[data-livery="table.row"]` | `grid` | `rows`, one for each entry | One thing. |
| `fold` | `[data-livery="table.fold"]` | `grid` | `rowDetail`, or `rowParent`, one for each entry | The cell before the name, in the header and in rows, for the button that opens the row. |
| `toggle` | `[data-livery="table.toggle"]` | `fold` | a row has a detail, or rows under it, one for each entry | Opens the row and closes it. Acts by keyboard and pointer. |
| `detail` | `[data-livery="table.detail"]` | `grid` | a row with a `rowDetail` is open, one for each entry | The line under an open row. |
| `content` | `[data-livery="table.content"]` | `detail` | a row with a `rowDetail` is open, one for each entry | Holds what the project shows in that line, no wider than what is seen of the table. |
| `name` | `[data-livery="table.name"]` | `row` | `rows`, one for each entry | The first cell of a row. Stays at the start while columns scroll. |
| `opener` | `[data-livery="table.opener"]` | `name` | `rowHref` and `rows`, or `onRowPress` and `rows`, one for each entry | The first cell's content, when it leads to the thing. Acts by keyboard and pointer. |
| `cell` | `[data-livery="table.cell"]` | `row` | there are rows and a second column, one for each entry | Every other fact of a row. |
| `term` | `[data-livery="table.term"]` | `cell` | the table is `collapsed` and has a second column, one for each entry | The label of the column beside its value, when the table is `collapsed`. |
| `value` | `[data-livery="table.value"]` | `cell` | there are rows and a second column, one for each entry | Holds what the project puts into a cell. Without a box of its own (`display: contents`) as long as the table is not `collapsed`. |
| `blank` | `[data-livery="table.blank"]` | `row` | a cell is `null` or empty, one for each entry | Stands where a row has no value. |
| `actions` | `[data-livery="table.actions"]` | `grid` | there are `rowActions` or an `optional` column, one for each entry | The cell at the end, in the header and in rows. In the header it holds the button with the `Menu` of the columns. |
| `loading` | `[data-livery="table.loading"]` | `root` | `busy` and no `rows` and no `error` | Holds the `Skeleton` while the first rows are loaded. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="table"][data-busy]     > [data-livery="table.scroll"]     > *     > [data-livery="table.header"]::after` | The bar that runs under the header while rows are being loaded: this one, and not that of a table under one of its rows. |
| `[data-livery="table"][data-busy]     > [data-livery="table.scroll"]     > *     > [data-livery="table.header"]:dir(rtl)::after` | The same bar, which runs the other way. |

| On | Choice |
| --- | --- |
| `head` | `[data-kind="text"]` `[data-kind="number"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | Rows are being loaded. | visible |
| `root` | `[data-stale]` | `stale` | The rows may be out of date. | by `notice` |
| `root` | `[data-collapsed]` | its columns need more room than there is, and there is less than 40rem | It is a list. Each row has its name and actions on one line and its other values below, each beside the label of its column. | free |
| `scroll` | `[data-overflowing]` | the columns need more room than there is, and there is 40rem or more | Not all columns fit, so they scroll under the first one. | free |
| `header` | `[data-stuck]` | a person scrolls down in a long table | Rows have scrolled under it. | free |
| `head` | `[data-ascending]` | `sort` names the column with `ascending` | The rows are sorted by it, the lowest first. | visible |
| `head` | `[data-descending]` | `sort` names the column with `descending` | The rows are sorted by it, the highest first. | visible |
| `row` | `[data-selected]` | `selected` has its ID | It is chosen. | by `picker` |
| `row` | `[data-current]` | `currentRow` | It is open beside the table. | clear |
| `row` | `[data-even]` | there are two rows | Every second row, counted from the header, from the heading of its group or from the row that it stands under. | free |
| `row` | `[data-open]` | `openRows` has its ID, and it has something to show | Its detail and the rows under it are shown. | by `toggle` |
| `row` | `[data-nested]` | `rowParent` gives the ID of a row that is open | It stands under another row. | visible |

| On | Value | What it says |
| --- | --- | --- |
| `row` | `--livery-level` | Under how many rows a `nested` one stands, one under the other: 1 or more. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `row`, `group`, `detail`, `problem`, `notice`, `loading` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `row`, `group`, `detail` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `row`, `group`, `detail`, `problem`, `notice`, `loading` | `data-ending-style` |
| [arrive](../spec/motion.md#moments) | `row` | `data-arriving` beside `data-entering` |
| [reorder](../spec/motion.md#moments) | `row`, `group`, `detail` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [select](../spec/motion.md#moments) | `row` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [change](../spec/motion.md#moments) | `cell` | `data-changing` |
| [count](../spec/motion.md#moments) | `count` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `row`, `sorter`, `toggle` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `row`, `sorter`, `toggle` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `cell`, `name`, `head` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |
| [stale](../spec/motion.md#moments) | `root` | `data-stale` |

Movement: In a long table only the rows in view move. Scrolling is no movement. What opens under a row does not grow: it stands there at once, and the rows below, which are drawn over it, slide off it. The toggle turns with `data-open`.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Table.selectAll` | Select all rows | 选择所有行 | Name of the box in the header. |
| `Table.selectRow` | Select | 选择 | Stands before the first cell in the name of a row's box: “Select web-1”. |
| `Table.fold` | Open and close | 展开和收起 | Spoken as the head of the column with the buttons that open rows. |
| `Table.details` | Details of | 详情 | Stands before the first cell in the name of the button that opens a row, and of what it opens: “Details of web-1”. |
| `Table.nested` | Rows under | 下级行 | Stands there instead when a row has no detail and others under it: “Rows under web-1”. |
| `Table.actions` | Actions | 操作 | Spoken as the head of the column of actions. |
| `Table.sort` | Sort | 排序 | On the button that sorts, when the rows stand as they were given. |
| `Table.sorted` | Sort: {by} | 排序：{by} | On the button that sorts, with the column and the direction. |
| `Table.ascending` | {column}, ascending | {column}，升序 | The column that the rows are sorted by, the lowest first. |
| `Table.descending` | {column}, descending | {column}，降序 | The column that the rows are sorted by, the highest first. |
| `Table.columns` | Choose columns | 选择要显示的列 | Name of the button and the list for the columns. |
| `Table.none` | None | 无 | Spoken where a cell is empty. |
| `Table.nothing` | There is nothing here. | 这里没有内容。 | Shown when there are no rows and the project says nothing. |
| `Table.loading` | Loading | 正在加载 | Spoken when loading starts. |
| `Table.loaded` | Loaded. Rows: {count} | 已加载，共 {count} 行 | Spoken when loading ends. |
| `Table.stale` | These rows may be out of date. | 这些内容可能已过时。 | Shown above rows that may be out of date. |

<!-- /generated -->

- `data-kind` stands on `name` and `cell` as well as on `head`, so that a column has one side.
- Inside `grid` the density is `compact`, for the buttons in rows. The base reads the height of a row and the room in a cell at the root, where the density of the page holds. Do the same: take `--lv-size-row` on the root into a private property.
- For stripes select `[data-even]` on `row`. Counting with `:nth-child` does not do: a long table draws only the rows in view, so the same row is now the second and now the third.
- `header`, `name` and the first `head` are held at the edges. They need a ground that nothing shows through, also when the row has a tint.
- A line is not `overflow: visible`, because it cuts long words. An outline of a cell has to lie inside it.
- `detail` is a line of the table with one cell, `content`, and in it a box as wide as what is seen of the table. That box has the padding, scrolls sideways when something does not fit, and says nothing about its width to the columns: without that they would change when a row is opened.
- What is opened does not grow. It stands there at once, and the rows below it, which come later and so are drawn over it, slide away with `data-moving`. That is why every cell and `content` need a ground that nothing shows through, and why a transition of a height is wrong here. What is closed stays until the rows have covered it, so let it fade no sooner.
- `--livery-level` on a `nested` row says how deep it stands. Limit it: `min(var(--livery-level), 4)`.
- A `Table` can stand in `content`. A rule that goes from the root of a table down to its parts reaches that one as well, so what belongs to one table alone, such as the bar for `busy`, goes from child to child.
- With `data-collapsed` on the root the same elements are laid out as a list: the row is a grid of picker, button to open, name and actions, and each cell a grid of `term` and `value`. A rule for cells of a table should not reach there, so select it with `[data-livery="table"]:not([data-collapsed])`. The component writes the roles that a browser forgets when rows are no table rows.
- The limit of 40rem is part of the component. A style cannot move it.
- Rows that go to another place have `data-moving`, and new ones `data-arriving`. A cell has its own ground, so light the cells and not the row. When only the rows in view are drawn, only they move.
- When only the rows in view are drawn, heights are measured. They may differ from row to row, and a transition of the height would be seen as a jump.
