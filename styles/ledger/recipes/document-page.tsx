import type { ReactNode } from "react";
import { PublicBar, type PublicBarProps } from "./public-page";

export interface DocumentPlace {
  to: string;
  label: string;
  here?: boolean;
}

export interface DocumentPageProps extends PublicBarProps {
  /** The pages that belong together, in groups. A page that has no neighbours has no menu. */
  menu?: { title: string; groups: { title?: string; places: DocumentPlace[] }[] };
  /** The headings of this page, for a page that is longer than a window. */
  contents?: { title: string; places: { id: string; label: string }[] };
  title: string;
  /** What the page helps with, in one or two sentences. */
  lead?: ReactNode;
  children: ReactNode;
  /** The page before this one and the page after it. */
  previous?: { to: string; label: string; word: string };
  next?: { to: string; label: string; word: string };
  foot: ReactNode;
}

/**
 * A page that is read and looked up: the pages beside it at the left, the text in one column, and its
 * headings at the right. It has the bar and the sheet of the public page.
 */
export function DocumentPage({
  menu,
  contents,
  title,
  lead,
  children,
  previous,
  next,
  foot,
  ...bar
}: DocumentPageProps) {
  return (
    <div className="ledger-public ledger-document">
      <PublicBar {...bar} />
      <div
        className="ledger-document-sheet"
        data-menu={menu !== undefined || undefined}
        data-contents={(contents && contents.places.length > 0) || undefined}
      >
        {menu && (
          <details className="ledger-document-menu">
            <summary>{menu.title}</summary>
            <nav aria-label={menu.title}>
              {menu.groups.map((group, index) => (
                <div key={group.title ?? index}>
                  {group.title && <p>{group.title}</p>}
                  <ul aria-label={group.title}>
                    {group.places.map((place) => (
                      <li key={place.to}>
                        <a href={place.to} aria-current={place.here ? "page" : undefined}>
                          {place.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </details>
        )}
        <main id="content" className="ledger-document-main">
          <header className="ledger-document-head">
            <h1>{title}</h1>
            {lead && <p>{lead}</p>}
          </header>
          {children}
          {(previous || next) && (
            <nav
              className="ledger-document-turn"
              aria-label={[previous?.word, next?.word].join(" / ")}
            >
              {previous && (
                <a href={previous.to} rel="prev">
                  <small>{previous.word}</small>
                  {previous.label}
                </a>
              )}
              {next && (
                <a href={next.to} rel="next">
                  <small>{next.word}</small>
                  {next.label}
                </a>
              )}
            </nav>
          )}
        </main>
        {contents && contents.places.length > 0 && (
          <nav className="ledger-document-contents" aria-label={contents.title}>
            <p>{contents.title}</p>
            <ul>
              {contents.places.map((place) => (
                <li key={place.id}>
                  <a href={`#${place.id}`}>{place.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <footer className="ledger-public-foot">{foot}</footer>
    </div>
  );
}
