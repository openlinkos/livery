import type { ReactNode } from "react";

export interface PlanesProps {
  /** Planes that fill the width together. Their spans add up to twelve in a row. */
  children: ReactNode;
}

/** Planes that touch each other. On a phone they lie under one another. */
export function Planes({ children }: PlanesProps) {
  return <div className="docket-planes">{children}</div>;
}

export interface PlaneProps {
  /** Which question it answers. */
  title?: string;
  /** Beside the title in a quieter tone, such as a unit or a count. */
  with?: ReactNode;
  /** At the end of the line of the title: a choice or a button. */
  end?: ReactNode;
  /** The tone. Two planes that touch have different ones. */
  ground?: "case" | "evidence" | "evidence-2" | "waiting";
  /** How many of the twelve columns it takes. */
  span?: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 12;
  /** Said in place of the content while there is nothing, such as "No reports yet". */
  none?: string | false;
  children?: ReactNode;
}

/** A part of a page about one question. It has a tone of its own and no edge. */
export function Plane({
  title,
  with: beside,
  end,
  ground = "evidence",
  span = 12,
  none,
  children,
}: PlaneProps) {
  return (
    <section className="docket-plane" data-ground={ground} data-span={span}>
      {(title || end) && (
        <header>
          {title && (
            <h2>
              {title}
              {beside !== undefined && <small>{beside}</small>}
            </h2>
          )}
          {end}
        </header>
      )}
      {none ? <p className="docket-plane-none">{none}</p> : children}
    </section>
  );
}

export interface BandProps {
  /** What the band is about. It stands on the plane at its head. */
  title: string;
  /** A sentence under it. */
  note?: ReactNode;
  children: ReactNode;
}

/** A plane at the head that says what comes, and the content beside it. Settings and forms are made of these. */
export function Band({ title, note, children }: BandProps) {
  return (
    <section className="docket-band">
      <header>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </header>
      <div>{children}</div>
    </section>
  );
}
