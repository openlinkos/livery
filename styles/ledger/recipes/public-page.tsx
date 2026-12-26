import type { ReactNode } from "react";

export interface PublicPageProps {
  brand: { name: string; mark: ReactNode };
  /** The parts of the page, in the order in which they stand. The bar leads to them. */
  parts: { id: string; label: string }[];
  /** At the end of the bar, for those who work here. */
  action: ReactNode;
  title: string;
  /** What it is, in two or three sentences. */
  lead: string;
  words: { parts: string };
  children: ReactNode;
  foot: ReactNode;
}

/**
 * A page for people who do not use the application. It has the same bar, sheet and lines as the inside, and
 * says what the place is with what it measures.
 */
export function PublicPage({
  brand,
  parts,
  action,
  title,
  lead,
  words,
  children,
  foot,
}: PublicPageProps) {
  return (
    <div className="ledger-public">
      <header className="ledger-public-bar">
        <span className="ledger-public-brand">
          {brand.mark}
          {brand.name}
        </span>
        <nav aria-label={words.parts}>
          {parts.map((part) => (
            <a key={part.id} href={`#${part.id}`} className="ledger-function">
              {part.label}
            </a>
          ))}
        </nav>
        {action}
      </header>
      <main>
        <header className="ledger-public-head">
          <h1>{title}</h1>
          <p>{lead}</p>
        </header>
        {children}
      </main>
      <footer className="ledger-public-foot">{foot}</footer>
    </div>
  );
}

export interface PublicPartProps {
  id: string;
  title: string;
  /** What the reader needs to know to read what is beside it. */
  what?: ReactNode;
  /** The content has the whole width, under the title. */
  wide?: boolean;
  children: ReactNode;
}

/** One part: its name at the left and its content at the right, after a line, as in a ledger. */
export function PublicPart({ id, title, what, wide, children }: PublicPartProps) {
  return (
    <section
      id={id}
      className="ledger-public-part"
      data-wide={wide || undefined}
      aria-labelledby={`${id}-title`}
    >
      <header>
        <h2 id={`${id}-title`}>{title}</h2>
        {what && <p>{what}</p>}
      </header>
      <div>{children}</div>
    </section>
  );
}
