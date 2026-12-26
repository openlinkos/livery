import type { Icon } from "@phosphor-icons/react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { createContext, type ReactElement, type ReactNode, use } from "react";
import { Button, IconButton } from "../components/button";
import { Link } from "../components/link";
import { Popover } from "../components/popover";

/** One function of the application. It is one place in the column, whatever number of pages it has. */
export interface FrameArea {
  key: string;
  label: string;
  /** A solid sign. It stands over the word and never without it. */
  icon: Icon;
  /** How many matters of this function need somebody now. */
  count?: number;
  /** The pages. The first one is where the function leads. */
  pages: { key: string; label: string; to: string }[];
}

export interface FrameProps {
  /** The mark of the application, about 32 pixels wide, and where it leads. */
  brand: { name: string; mark: ReactNode; to: string };
  areas: FrameArea[];
  /** The key of the page that is shown. */
  page?: string;
  /** Opens the command palette. */
  search: { label: string; onOpen: () => void };
  /** One fact that is always worth knowing, such as the time at the place of work. */
  fact?: ReactNode;
  /** The person who is signed in: the initials, and what opens at them. */
  account: { name: string; initials: string; content: ReactNode };
  words: { skip: string; functions: string };
  /** The page: one of the recipes. */
  children: ReactNode;
}

const Beside = createContext<{ label: string; to: string }[]>([]);

/**
 * The column of functions at the left edge, and the page in the rest of the window. On a phone the
 * functions lie along the lower edge.
 */
export function Frame({ brand, areas, page, search, fact, account, words, children }: FrameProps) {
  const here = areas.find((area) => area.pages.some((one) => one.key === page));
  const beside = here?.pages.filter((one) => one.key !== page) ?? [];
  return (
    <Beside value={beside}>
      <div className="docket-frame">
        <a className="docket-skip" href="#docket-page">
          {words.skip}
        </a>
        <header className="docket-rail" data-plane="frame">
          <Link to={brand.to} className="docket-rail-brand" aria-label={brand.name}>
            {brand.mark}
          </Link>
          <nav aria-label={words.functions}>
            {areas.map((area) => (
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
            <IconButton
              icon={MagnifyingGlassIcon}
              label={search.label}
              side="right"
              onClick={search.onOpen}
            />
            {fact && <p className="docket-digits">{fact}</p>}
            <Popover
              label={account.name}
              align="end"
              trigger={
                <button type="button" className="docket-rail-person" aria-label={account.name}>
                  {account.initials}
                </button>
              }
            >
              {account.content}
            </Popover>
          </div>
        </header>
        {children}
      </div>
    </Beside>
  );
}

export interface PageHeadProps {
  /** The name of the page. */
  title: string;
  /** At the other end of the line: facts or a choice for the whole page. */
  end?: ReactNode;
}

/** The title of a page. The other pages of the same function stand beside it as large as itself. */
export function PageHead({ title, end }: PageHeadProps) {
  const beside = use(Beside);
  return (
    <header className="docket-head">
      <h1>
        <span>{title}</span>
      </h1>
      {beside.length > 0 && (
        <nav aria-label={title}>
          {beside.map((page) => (
            <Link key={page.to} to={page.to} plain>
              {page.label}
            </Link>
          ))}
        </nav>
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
  links: { label: string; to?: string; onChoose?: () => void }[];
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
      <div>
        {links.map((link) => (
          <Button key={link.label} small to={link.to} onClick={link.onChoose}>
            {link.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
