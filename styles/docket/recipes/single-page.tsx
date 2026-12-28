import type { CSSProperties, ReactNode } from "react";
import { Foot } from "../components/foot";
import { lettersOf } from "../lib/language";
import { PageHead } from "./frame";

export interface SinglePageProps {
  title: string;
  /** Facts or a choice at the end of the line of the title. */
  end?: ReactNode;
  /** Planes, the one with the largest number first. */
  children: ReactNode;
  /** What can be done. Without it there is no foot. */
  answers?: ReactNode;
}

/** A page about the only thing of its kind. It has the head of a list and the planes of a matter. */
export function SinglePage({ title, end, children, answers }: SinglePageProps) {
  return (
    <main id="docket-page" className="docket-page" data-docket-page tabIndex={-1}>
      <PageHead title={title} end={end} />
      <div className="docket-single">{children}</div>
      {answers && <Foot answers={answers} />}
    </main>
  );
}

export interface PosterProps {
  /** What the number is. */
  name: string;
  /** One number or one word, as large as the plane. */
  children: ReactNode;
  unit?: string;
  /** Under it. */
  with?: ReactNode;
}

/** One number that fills a plane. A longer one is drawn smaller, so that all of it is seen. */
export function Poster({ name, children, unit, with: beside }: PosterProps) {
  const signs = ["string", "number"].includes(typeof children) ? lettersOf(String(children)) : 1;
  return (
    <div className="docket-poster" style={{ "--signs": signs } as CSSProperties}>
      <p>{name}</p>
      <b>
        <span>{children}</span>
        {unit && <small>{unit}</small>}
      </b>
      {beside && <div>{beside}</div>}
    </div>
  );
}
