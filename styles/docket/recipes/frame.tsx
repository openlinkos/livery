import type { Icon } from "@phosphor-icons/react";
import { createContext, type ReactElement, type ReactNode, use, useEffect } from "react";
import { Button, IconButton } from "../components/button";
import { Link } from "../components/link";
import { Popover } from "../components/popover";
import { keepFocus } from "../lib/focus";
import { inRow } from "../lib/language";
import { SearchSign } from "../lib/sign";

/** One function of the application. It is one place in the column, whatever number of pages it has. */
export interface FrameArea {
  key: string;
  label: string;
  /** A solid sign. It stands over the word and never without it. */
  icon: Icon;
  /** How many matters of this function need somebody now. */
  count?: number;
  /** The pages. The first one is where the function leads. `count` says on which of them those matters are. */
  pages: { key: string; label: string; to: string; count?: number }[];
  /** It does not stand in the column, because something else leads to it, such as the account. Its pages have their head. */
  unlisted?: boolean;
}

export interface FrameProps {
  /** The mark of the application, about 32 pixels wide, and where it leads. */
  brand: { name: string; mark: ReactNode; to: string };
  areas: FrameArea[];
  /** The key of the page that is shown. */
  page?: string;
  /** Opens the command palette, when there is one. */
  search?: { label: string; onOpen: () => void };
  /** One fact that is always worth knowing, such as the time at the place of work. */
  fact?: ReactNode;
  /**
   * The person who is signed in: the initials, and what opens at them. `label` names the button, when it is
   * more than the name and the initials. An application without persons has none.
   */
  account?: { name: string; initials: string; label?: string; content: ReactNode };
  words: { skip: string; functions: string };
  /** The page: one of the recipes. */
  children: ReactNode;
}

const Pages = createContext<{ pages: FrameArea["pages"]; page?: string }>({ pages: [] });

/**
 * The column of functions at the left edge, and the page in the rest of the window. On a phone the
 * functions lie along the lower edge.
 */
export function Frame({ brand, areas, page, search, fact, account, words, children }: FrameProps) {
  const here = areas.find((area) => area.pages.some((one) => one.key === page));
  const listed = areas.filter((area) => !area.unlisted);
  useEffect(
    () =>
      keepFocus(
        () =>
          document.querySelector<HTMLElement>("[data-docket-case] h1[tabindex]") ??
          document.querySelector<HTMLElement>("main"),
      ),
    [],
  );
  return (
    <Pages value={{ pages: here?.pages ?? [], page }}>
      <div className="docket-frame">
        <a className="docket-skip" href="#docket-page" data-plane="over">
          {words.skip}
        </a>
        <header className="docket-rail" data-plane="frame">
          <Link to={brand.to} className="docket-rail-brand" aria-label={brand.name}>
            {brand.mark}
          </Link>
          <nav aria-label={words.functions}>
            {listed.map((area) => (
              <Link
                key={area.key}
                to={area.pages[0]?.to ?? "/"}
                className="docket-rail-area"
                aria-current={area === here ? "page" : undefined}
              >
                <area.icon weight="fill" className="docket-icon" aria-hidden />
                <span>{area.label}</span>
                {area.count ? <b>{area.count}</b> : null}
              </Link>
            ))}
          </nav>
          <div className="docket-rail-end">
            {search && (
              <IconButton
                icon={SearchSign}
                label={search.label}
                side="right"
                onClick={search.onOpen}
              />
            )}
            {fact && <p className="docket-digits">{fact}</p>}
            {account && (
              <Popover
                label={account.name}
                align="end"
                trigger={
                  <button
                    type="button"
                    className="docket-rail-person"
                    aria-label={account.label ?? inRow([account.name, account.initials])}
                  >
                    {account.initials}
                  </button>
                }
              >
                {account.content}
              </Popover>
            )}
          </div>
        </header>
        {children}
      </div>
    </Pages>
  );
}

export interface PageHeadProps {
  /** The name of the page. */
  title: string;
  /** At the other end of the line: facts or a choice for the whole page. */
  end?: ReactNode;
}

/**
 * The title of a page. The other pages of the same function stand beside it as large as itself, and every
 * one of them keeps its place.
 */
export function PageHead({ title, end }: PageHeadProps) {
  const { pages, page } = use(Pages);
  const heading = (
    <h1 key="title">
      <span>{title}</span>
    </h1>
  );
  return (
    <header className="docket-head">
      {pages.length > 1 ? (
        <nav aria-label={title}>
          {pages.map((one) =>
            one.key === page ? (
              heading
            ) : (
              <Link key={one.key} to={one.to} plain>
                {one.label}
                {one.count ? <b>{one.count}</b> : null}
              </Link>
            ),
          )}
        </nav>
      ) : (
        heading
      )}
      {end && <div>{end}</div>}
    </header>
  );
}

export interface AccountPanelProps {
  name: string;
  /** What the person does here. */
  role: string;
  /** Such as the choice of light and dark. */
  children?: ReactElement;
  /** The last lines: other addresses and the way out. */
  links?: { label: string; to?: string; onChoose?: () => void }[];
}

/** What opens at the initials of the person. */
export function AccountPanel({ name, role, children, links }: AccountPanelProps) {
  return (
    <div className="docket-account">
      <p>
        <b>{name}</b>
        <span>{role}</span>
      </p>
      {children}
      {links && (
        <div>
          {links.map((link) => (
            <Button key={link.label} small to={link.to} onClick={link.onChoose}>
              {link.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
