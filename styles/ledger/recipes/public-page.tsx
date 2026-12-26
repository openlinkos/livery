import type { ReactNode } from "react";

/** A part of this page, or another page. */
export type PublicPlace = { label: string } & ({ id: string } | { to: string; here?: boolean });

export interface PublicBarProps {
  brand: {
    name: string;
    mark: ReactNode;
    /** The first page, when this is not the only one. */
    to?: string;
  };
  /** The parts of the page in the order in which they stand, or the pages of the site. The bar leads to them. */
  parts: PublicPlace[];
  /** At the end of the bar, such as the way in for those who work here. */
  action?: ReactNode;
  words: { parts: string; skip?: string };
}

/** The bar of every public page. On a phone parts of the page are left out, and pages get a row of their own. */
export function PublicBar({ brand, parts, action, words }: PublicBarProps) {
  const name = (
    <>
      {brand.mark}
      {brand.name}
    </>
  );
  return (
    <header
      className="ledger-public-bar"
      data-pages={parts.some((one) => "to" in one) || undefined}
    >
      {words.skip && (
        <a className="ledger-skip" href="#content">
          {words.skip}
        </a>
      )}
      {brand.to ? (
        <a className="ledger-public-brand" href={brand.to}>
          {name}
        </a>
      ) : (
        <span className="ledger-public-brand">{name}</span>
      )}
      <nav aria-label={words.parts}>
        {parts.map((part) =>
          "to" in part ? (
            <a
              key={part.to}
              href={part.to}
              className="ledger-function"
              aria-current={part.here ? "page" : undefined}
            >
              {part.label}
            </a>
          ) : (
            <a key={part.id} href={`#${part.id}`} className="ledger-function">
              {part.label}
            </a>
          ),
        )}
      </nav>
      {action}
    </header>
  );
}

export interface PublicPageProps extends PublicBarProps {
  /** Above the title: what kind of thing it is, in two or three words. */
  kind?: string;
  /** Large, and never broken inside a word. In a language without spaces, `<wbr>` says where it may break. */
  title: ReactNode;
  /** What it is, in two or three sentences. */
  lead: ReactNode;
  /** The one thing to do first. It takes the place beside the title, and the lead stands under the title. */
  first?: ReactNode;
  children: ReactNode;
  foot: ReactNode;
}

/**
 * A page for people who do not use the application. It has the same bar, sheet and lines as the inside, and
 * says what the place is with what it measures.
 */
export function PublicPage({ kind, title, lead, first, children, foot, ...bar }: PublicPageProps) {
  return (
    <div className="ledger-public">
      <PublicBar {...bar} />
      <main id="content">
        <header className="ledger-public-head">
          <div>
            {kind && <p className="ledger-public-kind">{kind}</p>}
            <h1>{title}</h1>
            {first && <p>{lead}</p>}
          </div>
          <div>{first ?? <p>{lead}</p>}</div>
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
