import { partAttributes, partSelector, table } from "@openlinkos/livery-spec/runtime";
import {
  defaultRangeExtractor,
  useVirtualizer,
  type VirtualItem,
  type Virtualizer,
} from "@tanstack/react-virtual";
import {
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  InTable,
  KeepsOrder,
  toPixels,
  useBothRefs,
  useOverflowing,
  useTokens,
} from "../../foundation/index.ts";
import { useColumnWidths } from "./column-widths.ts";
import { TableDetail } from "./Detail.tsx";
import { useGridKeys } from "./grid-keys.ts";
import { type Heights, kindOf, likelyHeights } from "./likely-heights.ts";
import type { Line } from "./lines.ts";
import { type Shared, TableRow } from "./Row.tsx";
import type { RowLine } from "./standing.ts";

/** With more lines than this, only those in view are drawn. */
const manyLines = 100;
/** How high a detail is taken to be before anybody has seen one: so many rows. */
const likelyDetail = 5;
const tokens = ["size.row"] as const;

interface ScrollBoxProps<Row> {
  readonly label: string;
  readonly busy: boolean;
  /** The row of heads. */
  readonly head: ReactNode;
  readonly lines: readonly Line<Row>[];
  /** Every row, also those that a closed one hides. */
  readonly byId: ReadonlyMap<string, RowLine<Row>>;
  /** How many lines there are with those that closed rows hide. */
  readonly count: number;
  readonly shared: Shared<Row>;
  readonly chosen: ReadonlySet<string>;
  /** Rows with rows under them that are chosen. */
  readonly chosenBelow: ReadonlySet<string>;
  readonly open: ReadonlySet<string>;
  readonly currentRow: string | undefined;
  readonly onChooseAll: () => void;
  readonly scroll: RefObject<HTMLDivElement | null>;
  readonly grid: RefObject<HTMLTableElement | null>;
  /** Another word when the columns are others. */
  readonly shape: string;
}

/**
 * The box that scrolls, with the lines in it. All that changes while a person scrolls is kept here,
 * so that nothing else is drawn again: not the heads, and not the lines that stay in view.
 */
export function ScrollBox<Row>({
  label,
  busy,
  head,
  lines,
  byId,
  count,
  shared,
  chosen,
  chosenBelow,
  open,
  currentRow,
  onChooseAll,
  scroll,
  grid,
  shape,
}: ScrollBoxProps<Row>) {
  const { collapsed, columns, selectable, folds, isTree, onChoose } = shared;
  // Those that nobody sees count as well, or a table would change its ways when a row is opened.
  const many = count > manyLines;
  const rowHeight = useTokens(scroll, tokens)?.["size.row"];
  const [kept, setKept] = useState<string>();
  const keptIndex = useMemo(
    () => (many ? lines.findIndex(({ key }) => key === kept) : -1),
    [many, lines, kept],
  );
  // The same function as long as the lines are the same, or every place is worked out at each step.
  const getItemKey = useCallback((index: number) => lines[index]?.key ?? index, [lines]);
  const likely = useRef<Heights>({});
  const seen = useRef<Seen<Row>>({ drawn: [], first: undefined });
  // When rows come or go above, what a person reads stays where it is. When they stand in another
  // order, the place in the table stays and not the row, which can be anywhere.
  const holds = useMemo(
    () => many && (scroll.current?.scrollTop ?? 0) > 0 && standAsBefore(seen.current.drawn, lines),
    [many, scroll, lines],
  );
  const virtual = useVirtualizer({
    enabled: many,
    count: lines.length,
    getScrollElement: () => scroll.current,
    estimateSize: (index) => {
      const line = lines[index];
      const kind = line ? kindOf(line) : "row";
      const row = rowHeight ? toPixels(rowHeight) : 40;
      const guess = kind === "detail" ? likelyDetail : collapsed ? columns.length / 1.5 : 1;
      return likely.current[kind] ?? row * guess;
    },
    getItemKey,
    anchorTo: holds ? "end" : "start",
    // Holding the first line in view is all that is wanted of it, and not to follow the last one.
    scrollEndThreshold: Number.NEGATIVE_INFINITY,
    // On a server, where nothing has a height, the first rows are drawn and not none.
    initialRect: { width: 0, height: 720 },
    overscan: 8,
    rangeExtractor: (range) => {
      const drawn = defaultRangeExtractor(range);
      // The line with the focus stays, however far a person scrolls, and so does the row whose name
      // is that of a detail.
      const also = [drawn[0] ?? -1, keptIndex]
        .flatMap((index) => (lines[index]?.of ? [index - 1, index] : [index]))
        .filter((index) => index >= 0 && !drawn.includes(index));
      return also.length === 0 ? drawn : [...new Set([...also, ...drawn])].sort((a, b) => a - b);
    },
  });
  virtual.shouldAdjustScrollPositionOnItemSizeChange = isAbove;
  const inView = many ? virtual.getVirtualItems() : undefined;
  const drawn = inView ?? lines.map((_, index) => ({ index, start: 0, end: 0 }));
  const widths = useColumnWidths(grid, many && !collapsed, `${rowHeight} ${shape}`);
  // biome-ignore lint/correctness/useExhaustiveDependencies: every line has another height then
  useLayoutEffect(() => {
    likely.current = {};
    virtual.measure();
  }, [virtual, collapsed]);
  useLayoutEffect(() => {
    if (!inView) return;
    const next = likelyHeights(lines, inView, virtual.itemSizeCache, likely.current);
    const { row, group, detail } = likely.current;
    if (next.row === row && next.group === group && next.detail === detail) return;
    likely.current = next;
    virtual.measure({ keepMeasured: true });
  }, [virtual, inView, lines]);

  // The browser would hold the place as well, for one that is held already.
  useLayoutEffect(() => {
    const box = scroll.current;
    if (many) box?.style.setProperty("overflow-anchor", "none");
    else box?.style.removeProperty("overflow-anchor");
  }, [many, scroll]);
  useLayoutEffect(() => {
    const { first } = seen.current;
    if (!many || !first || !holds) return;
    // What stood at the top is hidden now. A person finds the row that was closed over it there.
    const place = placeOf(first, lines, byId);
    if (place >= 0 && lines[place]?.key !== first.key) {
      virtual.scrollToIndex(place, { align: "start" });
    }
  }, [virtual, many, holds, lines, byId]);
  useLayoutEffect(() => {
    if (!inView) return;
    const offset = virtual.scrollOffset ?? 0;
    const items = inView.filter(({ index }) => index !== keptIndex);
    seen.current = {
      drawn: items.flatMap(({ index }) => lines[index] ?? []),
      first: lines[items.find(({ end }) => end > offset)?.index ?? -1],
    };
  }, [virtual, inView, lines, keptIndex]);

  const last = useRef<Line<Row>>(undefined);
  const keys = useGridKeys({
    grid,
    lines: lines.length,
    draw: (line) => {
      last.current = lines[line - 1];
      if (many) setKept(last.current?.key);
    },
    instead: () => (last.current ? placeOf(last.current, lines, byId) + 1 : 0),
    choose: selectable
      ? (line, range) => {
          const id = lines[line - 1]?.item?.id;
          if (id !== undefined) onChoose(id, range);
        }
      : undefined,
    chooseAll: selectable ? onChooseAll : undefined,
    // The cell before the names only holds the buttons that open rows. Nothing begins there.
    start: folds && !selectable ? 1 : 0,
  });

  const tbody = useRef<HTMLTableSectionElement>(null);
  const [watchWidth, overflowing] = useOverflowing("inline");
  const scrollRef = useBothRefs(scroll, watchWidth);
  const [stuck, setStuck] = useState(false);

  const body: ReactNode[] = [];
  let reached = 0;
  for (const { index, start, end } of drawn) {
    const line = lines[index];
    if (!line) continue;
    if (start > reached) body.push(<Gap key={`gap ${index}`} height={start - reached} />);
    const measure = many ? virtual.measureElement : undefined;
    const id = line.item?.id;
    body.push(
      line.of ? (
        <TableDetail key={line.key} {...shared} line={line} index={index} measure={measure} />
      ) : (
        <TableRow
          key={line.key}
          {...shared}
          line={line}
          index={index}
          chosen={selectable && id !== undefined && chosen.has(id)}
          chosenBelow={selectable && id !== undefined && !chosen.has(id) && chosenBelow.has(id)}
          current={id !== undefined && id === currentRow}
          open={id !== undefined && open.has(id)}
          measure={measure}
        />
      ),
    );
    reached = end;
  }
  if (many && virtual.getTotalSize() > reached) {
    body.push(<Gap key="gap" height={virtual.getTotalSize() - reached} />);
  }

  const as = (role: string) => (collapsed ? role : undefined);
  return (
    <div
      {...partAttributes(table, "scroll", { overflowing })}
      ref={scrollRef}
      onScroll={({ currentTarget }) => {
        const now = currentTarget.scrollTop > 0;
        // To say what is so already would have everything drawn a second time, in every frame.
        if (now !== stuck) setStuck(now);
      }}
    >
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: a grid is what tables with controls are for */}
      <table
        {...partAttributes(table, "grid")}
        {...keys}
        ref={grid}
        role={isTree ? "treegrid" : "grid"}
        style={widths && { tableLayout: "fixed" }}
        data-density="compact"
        aria-label={label}
        aria-busy={busy || undefined}
        aria-multiselectable={selectable || undefined}
        aria-rowcount={many ? lines.length + 1 : undefined}
        onPointerOver={nameCutText}
      >
        {widths && (
          <colgroup>
            {widths.map((inlineSize, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a column is its position here
              <col key={index} style={{ inlineSize }} />
            ))}
          </colgroup>
        )}
        <thead {...partAttributes(table, "header", { stuck })} role={as("rowgroup")}>
          <tr aria-rowindex={many ? 1 : undefined} role={as("row")}>
            {head}
          </tr>
        </thead>
        <tbody role={as("rowgroup")} ref={tbody}>
          <InTable value={true}>{body}</InTable>
          <KeepsOrder list={tbody} of={lines} scrolls within={scroll} opens={open} />
        </tbody>
      </table>
    </div>
  );
}

/** Holds the room of the lines that are not drawn. */
const Gap = ({ height }: { readonly height: number }) => (
  // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a row takes no focus
  <tr aria-hidden="true" style={{ blockSize: height }} />
);

/** What a person saw when the lines were drawn the last time. */
interface Seen<Row> {
  readonly drawn: readonly Line<Row>[];
  /** The first one below the header. */
  readonly first: Line<Row> | undefined;
}

/** Whether the lines that were there and still are stand in the same order. */
function standAsBefore<Row>(before: readonly Line<Row>[], now: readonly Line<Row>[]): boolean {
  const places = new Map(before.map(({ key }, index) => [key, index]));
  let last = -1;
  for (const { key } of now) {
    const place = places.get(key);
    if (place === undefined) continue;
    if (place < last) return false;
    last = place;
  }
  return last >= 0;
}

/** Where a line stands now, or the row that hides it, or -1 when it is gone. */
function placeOf<Row>(
  { group, item, of }: Line<Row>,
  lines: readonly Line<Row>[],
  byId: ReadonlyMap<string, RowLine<Row>>,
): number {
  if (group) return -1;
  const id = (item ?? of?.item)?.id;
  let line = id === undefined ? undefined : byId.get(id);
  const detail = of && line ? lines.indexOf(line.detail) : -1;
  if (detail >= 0) return detail;
  while (line) {
    const place = lines.indexOf(line);
    if (place >= 0) return place;
    line = line.above;
  }
  return -1;
}

/** Whether a line that has another height now stands above all that is in view. */
function isAbove(
  { key, start, end }: VirtualItem,
  _: number,
  { itemSizeCache, scrollOffset }: Virtualizer<HTMLDivElement, Element>,
): boolean {
  const offset = scrollOffset ?? 0;
  // How high one is that nobody has seen yet was only a guess.
  return itemSizeCache.has(key) ? end <= offset : start < offset;
}

/** Cells hold one line. One that is cut off shows all of it when a person points at it. */
function nameCutText({ currentTarget: grid, target }: PointerEvent<HTMLTableElement>) {
  const cell = target instanceof Element && target.closest<HTMLElement>("td, th");
  // What stands under a row has as many lines as it needs, and may hold cells of its own.
  if (!cell || cell.closest("table") !== grid || cell.matches(partSelector(table, "content")))
    return;
  const parts = [cell, ...cell.querySelectorAll<HTMLElement>("*")];
  if (parts.some((part) => part.scrollWidth > part.clientWidth + 1 && isCut(part)))
    cell.title = cell.textContent;
  else cell.removeAttribute("title");
}

const isCut = (part: HTMLElement) =>
  part.clientWidth > 1 && getComputedStyle(part).overflowX !== "visible";
