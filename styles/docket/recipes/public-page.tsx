import type { CSSProperties, ReactNode } from "react";
import { Link } from "../components/link";
import { useFit } from "../lib/fit";

export interface PublicPageProps {
  /** The name of the place. It fills the width of the window. */
  name: string;
  /** Its mark, drawn as a picture of flat planes behind the name. */
  picture: ReactNode;
  /** What it is, in two or three sentences. */
  lead: string;
  /** The parts of the page, in their order. */
  parts: { id: string; label: string }[];
  partsLabel: string;
  /** The way to the inside: a button. */
  door: ReactNode;
  /** PublicParts. */
  children: ReactNode;
  /** The last lines. */
  foot: ReactNode;
}

/** A page for people who do not use the application: its name as large as the window, then what is true of it. */
export function PublicPage({
  name,
  picture,
  lead,
  parts,
  partsLabel,
  door,
  children,
  foot,
}: PublicPageProps) {
  const line = useFit<HTMLSpanElement>();
  return (
    <div className="docket-public">
      <header data-plane="frame">
        {picture}
        <div>
          <nav aria-label={partsLabel}>
            {parts.map((part) => (
              <a key={part.id} href={`#${part.id}`}>
                {part.label}
              </a>
            ))}
          </nav>
          {door}
        </div>
        <h1>
          <span ref={line}>{name}</span>
        </h1>
      </header>
      <main>
        <p className="docket-public-lead">{lead}</p>
        {children}
      </main>
      <footer data-plane="frame">{foot}</footer>
    </div>
  );
}

export interface PublicPartProps {
  id: string;
  title: string;
  note?: ReactNode;
  /** The tone. Two parts that touch have different ones. */
  ground?: "case" | "evidence" | "evidence-2" | "waiting";
  children?: ReactNode;
}

export function PublicPart({ id, title, note, ground = "case", children }: PublicPartProps) {
  return (
    <section id={id} className="docket-public-part docket-plane" data-ground={ground}>
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </section>
  );
}

export interface PublicFiguresProps {
  /** Each number has a plane. They replace what other pages promise. */
  figures: { name: string; value: string; unit?: string; with?: string }[];
}

export function PublicFigures({ figures }: PublicFiguresProps) {
  return (
    <dl className="docket-public-figures">
      {figures.map((figure) => (
        <div key={figure.name} style={{ "--signs": figure.value.length } as CSSProperties}>
          <dt>{figure.name}</dt>
          <dd>
            <b>
              <i>{figure.value}</i>
              {figure.unit && <small>{figure.unit}</small>}
            </b>
            {figure.with && <span>{figure.with}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface OutsideLinkProps {
  /** An address of a mail or of another place. */
  href: string;
  children: ReactNode;
}

export function OutsideLink({ href, children }: OutsideLinkProps) {
  return <Link to={href}>{children}</Link>;
}
