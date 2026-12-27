import { useRef, useState } from "react";
import { partAt, useElsewhere } from "../lib/elsewhere";
import type { Tone } from "../lib/tone";
import { TooltipOver } from "./tooltip";

export interface SilhouetteProps {
  /**
   * One column for each stretch of time, each touching the next. `share` is its height from 0 to 1.
   * `tone` gives the column the plane of a state. `missing` fills what the column lacks with a state.
   * `words` are said when it is pointed at or tapped, such as its hour and its amount.
   */
  columns: { share: number; tone?: Tone; missing?: Tone; words?: string }[];
  /** What it shows, in words that say what matters in it. */
  label: string;
  /** In pixels. */
  height?: number;
  /** From 0 to 1: a limit that the columns are held against. What is above it is a plane of its own. */
  limit?: number;
}

/** The shape of an amount over time, as one plane. What went wrong is the part that is bitten out of it. */
export function Silhouette({ columns, label, height = 32, limit }: SilhouetteProps) {
  const [at, setAt] = useState<number | null>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const words = at === null ? undefined : columns[at]?.words;
  const read = columns.some((column) => column.words)
    ? (event: { currentTarget: Element; clientX: number }) => setAt(partAt(event, columns.length))
    : undefined;
  useElsewhere(drawing, at !== null, () => setAt(null));
  const place = () => {
    const { left, top, width, height } = drawing.current?.getBoundingClientRect() ?? new DOMRect();
    const column = width / columns.length;
    return new DOMRect(left + (at ?? 0) * column, top, column, height);
  };
  return (
    <>
      <svg
        ref={drawing}
        className="docket-silhouette"
        role="img"
        aria-label={label}
        viewBox={`0 0 ${columns.length} 100`}
        preserveAspectRatio="none"
        height={height}
        {...(read && {
          onPointerMove: read,
          onClick: read,
          onPointerLeave: (event) => {
            if (event.pointerType === "mouse") setAt(null);
          },
          // The finger scrolls the page.
          onPointerCancel: () => setAt(null),
        })}
      >
        {limit !== undefined && (
          <rect
            className="docket-silhouette-over"
            width={columns.length}
            height={100 - limit * 100}
          />
        )}
        {columns.map((column, index) => {
          const top = 100 - Math.max(0, Math.min(1, column.share)) * 100;
          return (
            // A stretch of time has nothing but its place.
            <g key={index}>
              {column.missing && column.share < 1 && (
                <rect data-tone={column.missing} x={index} width={1.03} height={top + 0.5} />
              )}
              <rect data-tone={column.tone} x={index} y={top} width={1.03} height={100 - top} />
            </g>
          );
        })}
        {words && <rect className="docket-silhouette-at" x={at ?? 0} width={1} height={100} />}
      </svg>
      {words && <TooltipOver words={words} place={place} onClose={() => setAt(null)} />}
    </>
  );
}
