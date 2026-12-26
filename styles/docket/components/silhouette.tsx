import type { Tone } from "../lib/tone";

export interface SilhouetteProps {
  /**
   * One column for each stretch of time, each touching the next. `share` is its height from 0 to 1.
   * `tone` gives the column the plane of a state. `missing` fills what the column lacks with a state.
   */
  columns: { share: number; tone?: Tone; missing?: Tone }[];
  /** What it shows, in words that say what matters in it. */
  label: string;
  /** In pixels. */
  height?: number;
  /** From 0 to 1: a limit that the columns are held against. What is above it is a plane of its own. */
  limit?: number;
}

/** The shape of an amount over time, as one plane. What went wrong is the part that is bitten out of it. */
export function Silhouette({ columns, label, height = 32, limit }: SilhouetteProps) {
  return (
    <svg
      className="docket-silhouette"
      role="img"
      aria-label={label}
      viewBox={`0 0 ${columns.length} 100`}
      preserveAspectRatio="none"
      height={height}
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
    </svg>
  );
}
