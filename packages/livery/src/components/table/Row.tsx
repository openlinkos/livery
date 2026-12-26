import {
  partAttributes,
  partSelector,
  partVariables,
  type TableColumn,
  type TableProps,
  table,
} from "@openlinkos/livery-spec/runtime";
import { type MouseEvent, memo, type RefCallback, useRef } from "react";
import {
  AlsoNamedBy,
  HiddenText,
  hasContent,
  Press,
  Rolling,
  Trigger,
  useArrange,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { Checkbox } from "../checkbox/Checkbox.tsx";
import { Icon } from "../icon/Icon.tsx";
import type { GroupLine } from "./lines.ts";
import type { RowLine } from "./standing.ts";

/** What all lines of a table have in common. */
export interface Shared<Row> {
  readonly rowHref: TableProps<Row>["rowHref"] | undefined;
  readonly onRowPress: TableProps<Row>["onRowPress"] | undefined;
  readonly rowActions: TableProps<Row>["rowActions"] | undefined;
  readonly groupSummary: TableProps<Row>["groupSummary"] | undefined;
  readonly rowDetail: TableProps<Row>["rowDetail"] | undefined;
  /** Whether rows can be opened, so that every line has a cell for the button. */
  readonly folds: boolean;
  /** Whether rows can stand under rows. */
  readonly isTree: boolean;
  readonly columns: readonly TableColumn<Row>[];
  readonly selectable: boolean;
  readonly collapsed: boolean;
  readonly hasActions: boolean;
  /** With what the ids of the parts of each row begin. */
  readonly words: string;
  /** Chooses a row or ends that. `range`: with all rows since the last choice. */
  readonly onChoose: (id: string, range: boolean) => void;
  /** Opens a row or closes it. */
  readonly onTurn: (id: string) => void;
}

interface RowProps<Row> extends Shared<Row> {
  readonly line: RowLine<Row> | GroupLine<Row>;
  readonly index: number;
  readonly chosen: boolean;
  /** Rows under it are chosen, and it is not. */
  readonly chosenBelow: boolean;
  readonly current: boolean;
  readonly open: boolean;
  /** Only where not all lines are drawn. Then a line says which one it is, and how high. */
  readonly measure: RefCallback<HTMLTableRowElement> | undefined;
}

/** What a press in a row is meant for, instead of the row. */
const ownPress =
  'a, button, input, select, textarea, label, summary, [contenteditable], [role="switch"], ' +
  '[role="checkbox"], [role="radio"], [role="combobox"], [role="slider"]';

/** How many cells a row has. */
export const widthOf = <Row,>({
  columns,
  selectable,
  folds,
  hasActions,
}: Pick<Shared<Row>, "columns" | "selectable" | "folds" | "hasActions">) =>
  columns.length + [selectable, folds, hasActions].filter(Boolean).length;

/** The ids of what is in a row, for what refers to it from beside and from the line under it. */
export const idsOf = (words: string, index: number) => ({
  name: `${words}-${index}`,
  toggle: `${words}-${index}-toggle`,
  detail: `${words}-${index}-detail`,
});

/**
 * One line of a table: a row, or the heading of a group. A cell can hold anything, so a line is
 * what costs. It is drawn again when something in it is another, and not because a person scrolls or
 * chooses the row beside it.
 */
export const TableRow = memo(Row) as typeof Row;

function Row<Row>(props: RowProps<Row>) {
  const { line, index, chosen, chosenBelow, current, open, measure } = props;
  const { columns, selectable, folds, isTree, collapsed, hasActions, words } = props;
  const { rowHref, onRowPress, rowActions, rowDetail, groupSummary, onChoose, onTurn } = props;
  const message = useMessages(table);
  const arrange = useArrange(table);
  const { locale } = useLivery();
  /** A `Checkbox` does not say that Shift was held, so the cell around it remembers. */
  const withShift = useRef(false);
  const noteShift = (event: MouseEvent) => {
    // The box passes a press on to an input of its own, without the keys that were held.
    if (!(event.target instanceof HTMLInputElement)) withShift.current = event.shiftKey;
  };

  // A browser takes the parts of a table that is laid out as something else for mere boxes.
  const as = (role: string) => (collapsed ? role : undefined);
  const place = {
    "data-index": index,
    // The header is the first row.
    "aria-rowindex": measure ? index + 2 : undefined,
    ref: measure,
  };
  if (line.group) {
    const { title, rows: members } = line.group;
    return (
      <tr {...partAttributes(table, "group")} {...place} role={as("row")}>
        {/* biome-ignore lint/a11y/useSemanticElements: the element is the right one already */}
        <th
          {...partAttributes(table, "title")}
          colSpan={widthOf(props)}
          scope="rowgroup"
          // biome-ignore lint/a11y/noRedundantRoles: some tools take a head of a group for a cell
          role="rowheader"
          tabIndex={-1}
        >
          {arrange("title", {
            name: title,
            count: (
              // The spaces keep the three apart when they are read out.
              <span {...partAttributes(table, "count")}>
                {" "}
                <Rolling
                  value={members.length}
                  text={new Intl.NumberFormat(locale).format(members.length)}
                />
              </span>
            ),
            summary: groupSummary && (
              <span {...partAttributes(table, "summary")}> {groupSummary(members)}</span>
            ),
          })}
        </th>
      </tr>
    );
  }
  const { id, row } = line.item;
  const { level, position, size, below, even } = line;
  const ids = idsOf(words, index);
  const hasDetail = hasContent(rowDetail?.(row));
  const opens = hasDetail || below.length > 0;
  const isOpen = open && opens;
  return (
    <tr
      {...partAttributes(table, "row", {
        selected: chosen,
        current,
        even,
        open: isOpen,
        nested: level > 0,
      })}
      {...place}
      style={level > 0 ? partVariables(table, { level }) : undefined}
      role={as("row")}
      aria-level={isTree ? level + 1 : undefined}
      aria-posinset={isTree ? position : undefined}
      aria-setsize={isTree ? size : undefined}
      aria-expanded={isTree && opens ? isOpen : undefined}
      aria-selected={selectable ? chosen : undefined}
      aria-current={current || undefined}
      onClick={rowHref || onRowPress || opens ? pressRow : undefined}
    >
      {selectable && (
        <td
          {...partAttributes(table, "picker")}
          role={as("gridcell")}
          tabIndex={-1}
          onClickCapture={noteShift}
        >
          <AlsoNamedBy value={ids.name}>
            <Checkbox
              label={message("selectRow")}
              labelHidden
              value={chosen}
              mixed={chosenBelow}
              onValueChange={() => onChoose(id, withShift.current)}
            />
          </AlsoNamedBy>
        </td>
      )}
      {folds && (
        <td {...partAttributes(table, "fold")} role={as("gridcell")} tabIndex={-1}>
          {opens && (
            <Trigger
              id={ids.toggle}
              aria-expanded={isOpen}
              aria-controls={isOpen && hasDetail ? ids.detail : undefined}
              aria-labelledby={`${ids.toggle} ${ids.name}`}
            >
              <Press
                attributes={partAttributes(table, "toggle")}
                label={message(hasDetail ? "details" : "nested")}
                onPress={() => onTurn(id)}
                disabled={false}
                busy={false}
              >
                <Icon name="chevron-end" />
              </Press>
            </Trigger>
          )}
        </td>
      )}
      {columns.map(({ id: column, label: term, cell, kind = "text" }, nth) => {
        const given = cell(row);
        const content = hasContent(given) ? (
          given
        ) : (
          <span {...partAttributes(table, "blank")}>
            <span aria-hidden="true">–</span>
            <HiddenText>{message("none")}</HiddenText>
          </span>
        );
        if (nth > 0) {
          return (
            <td
              key={column}
              {...partAttributes(table, "cell", { kind })}
              role={as("gridcell")}
              tabIndex={-1}
            >
              {arrange("cell", {
                term: collapsed && <span {...partAttributes(table, "term")}>{term}</span>,
                value: <div {...partAttributes(table, "value")}>{content}</div>,
              })}
            </td>
          );
        }
        return (
          <th
            key={column}
            {...partAttributes(table, "name", { kind })}
            id={ids.name}
            scope="row"
            role={as("rowheader")}
            tabIndex={-1}
          >
            {rowHref || onRowPress ? (
              <Press
                attributes={partAttributes(table, "opener")}
                href={rowHref?.(row)}
                onPress={() => onRowPress?.(row)}
                disabled={false}
                busy={false}
              >
                {content}
              </Press>
            ) : (
              content
            )}
          </th>
        );
      })}
      {hasActions && (
        <td {...partAttributes(table, "actions")} role={as("gridcell")} tabIndex={-1}>
          {rowActions?.(row)}
        </td>
      )}
    </tr>
  );
}

/** Where a press on the row goes: to what leads to the thing, or else to what opens the row. */
export const actsOf = (row: Element) =>
  row.querySelector<HTMLElement>(partSelector(table, "opener")) ??
  row.querySelector<HTMLElement>(partSelector(table, "toggle"));

/** A press anywhere in the row counts for its first control, with the keys that were held. */
function pressRow(event: MouseEvent<HTMLTableRowElement>) {
  const { currentTarget: row, target } = event;
  if (!(target instanceof Element) || !row.contains(target)) return;
  const own = target.closest(ownPress);
  if (own && row.contains(own) && own !== row) return;
  // Marking text ends with a click as well.
  if (row.ownerDocument.getSelection()?.isCollapsed === false) return;
  const { ctrlKey, metaKey, shiftKey, altKey } = event;
  actsOf(row)?.dispatchEvent(
    new globalThis.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey,
      metaKey,
      shiftKey,
      altKey,
    }),
  );
}
