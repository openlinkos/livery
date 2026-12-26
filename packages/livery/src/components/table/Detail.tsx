import { partAttributes, table } from "@openlinkos/livery-spec/runtime";
import { createContext, memo, type RefCallback } from "react";
import { InTable, UnderHeading } from "../../foundation/index.ts";
import type { DetailLine } from "./lines.ts";
import { idsOf, type Shared, widthOf } from "./Row.tsx";

/** Whether a table stands under a row of one that is a list for want of room. Then it is one too. */
export const InList = createContext(false);

interface DetailProps<Row> extends Shared<Row> {
  readonly line: DetailLine<Row>;
  readonly index: number;
  readonly measure: RefCallback<HTMLTableRowElement> | undefined;
}

/** The line under an open row. It is drawn again when the row is another, not when one scrolls. */
export const TableDetail = memo(Detail) as typeof Detail;

function Detail<Row>(props: DetailProps<Row>) {
  const { line, index, measure, collapsed, words, rowDetail, isTree } = props;
  const { level, item } = line.of;
  // The row stands right above it.
  const ids = idsOf(words, index - 1);
  const as = (role: string) => (collapsed ? role : undefined);
  return (
    <tr
      {...partAttributes(table, "detail")}
      data-index={index}
      ref={measure}
      role={as("row")}
      aria-rowindex={measure ? index + 2 : undefined}
      aria-level={isTree ? level + 2 : undefined}
    >
      <td
        {...partAttributes(table, "content")}
        colSpan={widthOf(props)}
        role={as("gridcell")}
        tabIndex={-1}
      >
        {/* The cell has its name from here, so that not everything in it is read out for one. */}
        {/* biome-ignore lint/a11y/useSemanticElements: there is no other element for it */}
        <div role="group" id={ids.detail} aria-labelledby={`${ids.toggle} ${ids.name}`}>
          <InTable value={false}>
            <InList value={collapsed}>
              <UnderHeading>{rowDetail?.(item.row)}</UnderHeading>
            </InList>
          </InTable>
        </div>
      </td>
    </tr>
  );
}
