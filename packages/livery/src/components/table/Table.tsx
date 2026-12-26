"use client";

import {
  partAttributes,
  rootAttributes,
  type TableColumn,
  type TableProps,
  type TableSort,
  table,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useContext, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import {
  HiddenText,
  hasContent,
  Press,
  useArrange,
  useControllable,
  useLivery,
  useMessages,
  useSteady,
} from "../../foundation/index.ts";
import { Failure } from "../../lists/failure.tsx";
import { Nothing } from "../../lists/nothing.tsx";
import { Button } from "../button/Button.tsx";
import { Checkbox } from "../checkbox/Checkbox.tsx";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Menu } from "../menu/Menu.tsx";
import { Skeleton } from "../skeleton/Skeleton.tsx";
import { useCollapsed } from "./collapsed.ts";
import { InList } from "./Detail.tsx";
import { useLines } from "./lines.ts";
import { ScrollBox } from "./ScrollBox.tsx";
import type { Item } from "./standing.ts";

export function Table<Row>(props: TableProps<Row>) {
  const {
    label,
    rows = [],
    rowId,
    columns: allColumns,
    selectable,
    currentRow,
    rowHref,
    onRowPress,
    rowActions,
    rowGroup,
    groupSummary,
    rowDetail,
    rowParent,
    empty,
    busy,
    stale,
    error,
    onRetry,
    ref,
  } = withDefaults(table, props as TableProps<Row> & { rowId?: (row: Row) => string });
  const message = useMessages(table);
  const arrange = useArrange(table);
  const { locale } = useLivery();
  const words = useId();

  const [sort, setSort] = useControllable<TableSort | null>(
    props.sort,
    props.defaultSort ?? null,
    props.onSortChange,
  );
  const [selected, setSelected] = useControllable(
    props.selected,
    props.defaultSelected ?? [],
    props.onSelectedChange,
  );
  const [hidden, setHidden] = useControllable(
    props.hiddenColumns,
    props.defaultHiddenColumns ?? [],
    props.onHiddenColumnsChange,
  );
  const [open, setOpen] = useControllable(
    props.openRows,
    props.defaultOpenRows ?? [],
    props.onOpenRowsChange,
  );
  const turn = useSteady((id: string) =>
    setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id]),
  );

  // `rowId` is left out on purpose: a project writes it in place, and an ID never changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  const items = useMemo(
    () => rows.map((row): Item<Row> => ({ id: rowId?.(row) ?? (row as { id: string }).id, row })),
    [rows],
  );
  const first = allColumns[0]?.id;
  const {
    lines,
    rows: allRows,
    byId,
    count,
    opened,
    columns,
  } = useLines({
    items,
    columns: allColumns,
    sort,
    hidden: hidden.filter((id) => id !== first),
    group: rowGroup,
    parent: rowParent,
    hasDetail: (row) => hasContent(rowDetail?.(row)),
    open,
    locale,
  });

  // Choosing rows.
  const chosen = useMemo(() => new Set(selected), [selected]);
  // All of them, also those under a closed row: “all” does not mean less for what nobody opened.
  const ids = useMemo(() => allRows.map(({ item }) => item.id), [allRows]);
  const chosenHere = useMemo(() => ids.filter((id) => chosen.has(id)).length, [ids, chosen]);
  const all = ids.length > 0 && chosenHere === ids.length;
  // A row that hides chosen ones says so. Otherwise somebody would act on what they do not see.
  const chosenBelow = useMemo(() => {
    const found = new Set<string>();
    for (const { above, item } of allRows) {
      if (!above || !chosen.has(item.id)) continue;
      for (let one: typeof above | undefined = above; one; one = one.above) found.add(one.item.id);
    }
    return found;
  }, [allRows, chosen]);
  const lastChosen = useRef<string>(undefined);
  const chooseAll = () => {
    const here = new Set(ids);
    const others = selected.filter((id) => !here.has(id));
    setSelected(all ? others : [...others, ...ids]);
  };
  const choose = useSteady((id: string, range: boolean) => {
    // A range is what stands between two rows on the screen.
    const shown = range ? lines.flatMap(({ item }) => item?.id ?? []) : [];
    const from = shown.indexOf(lastChosen.current ?? id);
    const to = shown.indexOf(id);
    const span = new Set(from < 0 ? [id] : shown.slice(Math.min(from, to), Math.max(from, to) + 1));
    lastChosen.current = id;
    setSelected(
      chosen.has(id)
        ? selected.filter((other) => !span.has(other))
        : [...selected, ...[...span].filter((other) => !chosen.has(other))],
    );
  });

  const scroll = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLTableElement>(null);
  useImperativeHandle(ref, () => grid.current as HTMLTableElement);
  const hasActions = rowActions !== undefined || allColumns.some(({ optional }) => optional);
  const folds = rowDetail !== undefined || rowParent !== undefined;
  const shape = [selectable, folds, hasActions, ...columns.map(({ id }) => id)].join(" ");
  const inList = useContext(InList);
  const collapsed = useCollapsed(scroll, shape) || inList;
  const isOpen = useMemo(() => new Set(opened), [opened]);
  const waiting = busy && rows.length === 0;
  const [waited, setWaited] = useState(false);
  if (waiting && !waited) setWaited(true);

  // A browser takes the parts of a table that is laid out as something else for mere boxes.
  const as = (role: string) => (collapsed ? role : undefined);
  const heads = collapsed ? columns.slice(0, 1) : columns;
  const canSort = columns.some(sorts);

  const head = (
    <>
      {selectable && (
        <td {...partAttributes(table, "picker")} role={as("gridcell")} tabIndex={-1}>
          <Checkbox
            label={message("selectAll")}
            labelHidden
            value={all}
            mixed={chosenHere > 0 && !all}
            onValueChange={chooseAll}
          />
        </td>
      )}
      {folds && (
        <th {...partAttributes(table, "fold")} scope="col" role={as("columnheader")} tabIndex={-1}>
          <HiddenText>{message("fold")}</HiddenText>
        </th>
      )}
      {collapsed && canSort ? (
        <Order columns={columns} sort={sort} onSortChange={setSort} />
      ) : (
        heads.map((column, index) => (
          <Head
            key={column.id}
            column={column}
            sort={sort}
            onSortChange={setSort}
            // The way in for the Tab key when nothing in the table takes the focus.
            entrance={index === 0 && !selectable && !sorts(column)}
            role={as("columnheader")}
          />
        ))
      )}
      {hasActions && (
        <th
          {...partAttributes(table, "actions")}
          scope="col"
          role={as("columnheader")}
          tabIndex={-1}
        >
          <HiddenText>{message("actions")}</HiddenText>
          {allColumns.some(({ optional }) => optional) && (
            <Chooser columns={allColumns} hidden={hidden} onHiddenChange={setHidden} />
          )}
        </th>
      )}
    </>
  );

  return (
    <div {...rootAttributes(table, { busy, stale, collapsed })}>
      <div role="status">
        <HiddenText>
          {waiting && message("loading")}
          {waited && !busy && !error && message("loaded", { count: rows.length })}
        </HiddenText>
      </div>
      {arrange("root", {
        problem: error && (
          <div {...partAttributes(table, "problem")}>
            <Failure whole={rows.length === 0} busy={busy} onRetry={onRetry}>
              {error}
            </Failure>
          </div>
        ),
        notice: stale && <div {...partAttributes(table, "notice")}>{message("stale")}</div>,
        scroll: (
          <ScrollBox
            label={label}
            busy={busy}
            head={head}
            lines={lines}
            byId={byId}
            count={count}
            shared={{
              columns,
              selectable,
              folds,
              isTree: rowParent !== undefined,
              collapsed,
              hasActions,
              words,
              onChoose: choose,
              onTurn: turn,
              rowHref,
              onRowPress,
              rowActions,
              rowDetail,
              groupSummary,
            }}
            chosen={chosen}
            chosenBelow={chosenBelow}
            open={isOpen}
            currentRow={currentRow}
            onChooseAll={chooseAll}
            scroll={scroll}
            grid={grid}
            shape={shape}
          />
        ),
        loading: waiting && !error && (
          // The table says it, and says when they are there.
          <div {...partAttributes(table, "loading")} aria-hidden="true">
            <Skeleton shape="rows" />
          </div>
        ),
        empty: rows.length === 0 && !busy && !error && (
          <Nothing words={message("nothing")}>{empty}</Nothing>
        ),
      })}
    </div>
  );
}

const sorts = <Row,>({ sortValue, sortable }: TableColumn<Row>) =>
  sortValue !== undefined || sortable === true;

/** The sort after one more press on a column: one direction, the other, and none. */
function nextSort<Row>({ id, kind }: TableColumn<Row>, sort: TableSort | null): TableSort | null {
  // Of an amount, the largest is asked for first. Of a word, the first in the alphabet.
  const [start, other] =
    kind === "number"
      ? (["descending", "ascending"] as const)
      : (["ascending", "descending"] as const);
  if (sort?.column !== id) return { column: id, direction: start };
  return sort.direction === start ? { column: id, direction: other } : null;
}

interface HeadProps<Row> {
  readonly column: TableColumn<Row>;
  readonly sort: TableSort | null;
  readonly onSortChange: (sort: TableSort | null) => void;
  readonly entrance: boolean;
  readonly role: string | undefined;
}

function Head<Row>({ column, sort, onSortChange, entrance, role }: HeadProps<Row>) {
  const arrange = useArrange(table);
  const { id, label, kind = "text" } = column;
  const direction = sort?.column === id ? sort.direction : undefined;
  const marks = { ascending: "up", descending: "down" } as const;
  return (
    <th
      {...partAttributes(table, "head", {
        kind,
        ascending: direction === "ascending",
        descending: direction === "descending",
      })}
      scope="col"
      role={role}
      aria-sort={sorts(column) ? (direction ?? "none") : undefined}
      tabIndex={entrance ? 0 : -1}
    >
      {sorts(column) ? (
        <Press
          attributes={partAttributes(table, "sorter")}
          onPress={() => onSortChange(nextSort(column, sort))}
          disabled={false}
          busy={false}
        >
          {arrange("sorter", {
            label,
            mark: (
              <span {...partAttributes(table, "mark")}>
                <Icon name={direction ? marks[direction] : "sort"} />
              </span>
            ),
          })}
        </Press>
      ) : (
        label
      )}
    </th>
  );
}

interface OrderProps<Row> {
  readonly columns: readonly TableColumn<Row>[];
  readonly sort: TableSort | null;
  readonly onSortChange: (sort: TableSort | null) => void;
}

/** Does what the heads do, where there is no room for them. */
function Order<Row>({ columns, sort, onSortChange }: OrderProps<Row>) {
  const message = useMessages(table);
  const written = ({ id, label }: TableColumn<Row>) =>
    sort?.column === id ? message(sort.direction, { column: label }) : label;
  const current = columns.find(({ id }) => id === sort?.column);
  return (
    <th {...partAttributes(table, "order")} scope="col" tabIndex={-1}>
      <Menu
        trigger={
          <Button emphasis="quiet" icon="sort">
            {current ? message("sorted", { by: written(current) }) : message("sort")}
          </Button>
        }
        items={columns.filter(sorts).map((column) => ({
          id: column.id,
          label: written(column),
          toggle: sort?.column === column.id ? "on" : "off",
          onPress: () => onSortChange(nextSort(column, sort)),
        }))}
      />
    </th>
  );
}

interface ChooserProps<Row> {
  readonly columns: readonly TableColumn<Row>[];
  readonly hidden: readonly string[];
  readonly onHiddenChange: (hidden: readonly string[]) => void;
}

/** Hides columns and shows them again. */
function Chooser<Row>({ columns, hidden, onHiddenChange }: ChooserProps<Row>) {
  const message = useMessages(table);
  const items = columns.map(({ id, label, optional }, index) => {
    const fixed = !optional || index === 0;
    const isHidden = !fixed && hidden.includes(id);
    return {
      id,
      label,
      disabled: fixed,
      toggle: isHidden ? "off" : "on",
      onPress: () =>
        onHiddenChange(isHidden ? hidden.filter((other) => other !== id) : [...hidden, id]),
    } as const;
  });
  return <Menu trigger={<IconButton icon="settings" label={message("columns")} />} items={items} />;
}
