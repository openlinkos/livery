import type { ReactNode } from "react";

export interface TurningProps {
  /** The number as it is written. When it changes, the new one comes up from behind the edge of its line. */
  children: string;
}

/** A number that changes while somebody looks at it. */
export function Turning({ children }: TurningProps) {
  return (
    <span className="docket-turning">
      <span key={children}>{children}</span>
    </span>
  );
}

export interface FiguresProps {
  /** Each is a plane with one number. `with` is what it holds for, such as "24 hours". */
  figures: { name: string; value: string; unit?: string; with?: ReactNode }[];
}

/**
 * What a matter is judged by, as large numbers side by side. They say what is, and are not pressed. How many stand in
 * a row follows from the width of their place, so they can stand in a plane that is half as wide as the page.
 */
export function Figures({ figures }: FiguresProps) {
  return (
    <div className="docket-figures-place">
      <dl className="docket-figures">
        {figures.map((figure, index) => (
          // Two numbers may have the same name and hold for different times.
          <div key={`${figure.name}-${index}`}>
            <dt>{figure.name}</dt>
            <dd>
              <b>
                <Turning>{figure.value}</Turning>
                {figure.unit && <small>{figure.unit}</small>}
              </b>
              {figure.with !== undefined && <span>{figure.with}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
