import { type LucideIcon, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import {
  type CSSProperties,
  type FocusEvent,
  Fragment,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { IconButton } from "../components/button";
import { Glide } from "../components/glide";
import { Kbd } from "../components/kbd";
import { Link } from "../components/link";
import { Popover } from "../components/popover";
import { Tooltip } from "../components/tooltip";
import { keepFocus } from "../lib/focus";
import { hrefOf } from "../lib/navigation";

export interface FramePage {
  path: string;
  label: string;
  icon: LucideIcon;
  /** How many things on it somebody has to see to. */
  count?: number;
  /** The name of the part of the menu that this page begins, in a function with more than about six pages. */
  part?: string;
}

export interface FrameArea {
  key: string;
  label: string;
  pages: FramePage[];
  /** Functions for the running of the application itself stand after a line. */
  upkeep?: boolean;
  /** It does not stand in the bar, because something else leads to it, such as the account. Its menu is as any other. */
  unlisted?: boolean;
}

export interface FrameProps {
  brand: { name: string; mark: ReactNode; to: string };
  areas: FrameArea[];
  /** The page that is shown, also while an object of it is open. */
  page: string | undefined;
  search?: { label: string; hint: string; onOpen: () => void };
  /** A short fact that everybody works by, such as the time at the place. */
  fact?: ReactNode;
  account?: { name: string; label: string; content: ReactNode };
  words: { skip: string; functions: string; fold: string; unfold: string };
  children: ReactNode;
  /** The page of an object. It lies over its list, and the list keeps its place under it. */
  object?: ReactNode;
  /** The address of the object. When another takes its place, that one begins at its top. */
  objectAt?: string;
}

const foldKey = "ledger-menu";

/** A name that gets the focus from the keyboard comes out of the end that fades. A browser leaves it there when it sees a part. */
const bringIn = ({ target }: FocusEvent<HTMLElement>) => {
  if (target.matches(":focus-visible"))
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
};

/**
 * The frame of an application: the functions in words in the bar, the pages of the function in use at the
 * left, and one sheet that holds the page.
 */
export function Frame({
  brand,
  areas,
  page,
  search,
  fact,
  account,
  words,
  children,
  object,
  objectAt,
}: FrameProps) {
  const area = areas.find((one) => one.pages.some((other) => other.path === page));
  const [folded, setFolded] = useState(() => window.localStorage.getItem(foldKey) === "folded");
  const firstArea = useRef(area?.key);
  const sheet = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLElement | null>(null);
  const hasObject = Boolean(object);

  // The focus goes with the person: into the object that opened, and back to the row of the one that was
  // open last.
  const last = useRef(objectAt);
  useLayoutEffect(() => {
    if (!hasObject) return undefined;
    before.current = document.activeElement as HTMLElement | null;
    over.current?.focus({ preventScroll: true });
    return () => {
      const row = last.current
        ? sheet.current?.querySelector<HTMLElement>(
            `[data-ledger-step][href="${CSS.escape(hrefOf(last.current))}"]`,
          )
        : undefined;
      (row ?? before.current)?.focus({ preventScroll: !row });
    };
  }, [hasObject]);
  // An object takes the place of another. What was pressed can still be there, and then keeps the focus.
  useLayoutEffect(() => {
    if (!objectAt) return;
    last.current = objectAt;
    over.current?.scrollTo({ top: 0 });
    if (!over.current?.contains(document.activeElement))
      over.current?.focus({ preventScroll: true });
  }, [objectAt]);
  useEffect(() => keepFocus(() => over.current ?? sheet.current?.parentElement ?? null), []);
  // Another page begins at its top.
  useEffect(() => {
    sheet.current?.scrollTo({ top: 0 });
  }, [page]);

  const fold = () => {
    window.localStorage.setItem(foldKey, folded ? "open" : "folded");
    setFolded(!folded);
  };
  const listed = areas.filter((one) => !one.unlisted);
  const upkeep = listed.findIndex((one) => one.upkeep);
  return (
    <div className="ledger-frame">
      <a className="ledger-skip" href="#ledger-page">
        {words.skip}
      </a>
      <header className="ledger-bar">
        <Link to={brand.to} className="ledger-brand" aria-label={brand.name}>
          {brand.mark}
        </Link>
        <nav className="ledger-functions" aria-label={words.functions} onFocus={bringIn}>
          <Glide className="ledger-functions-row">
            {listed.map((one, index) => {
              const count = one.pages.reduce((sum, other) => sum + (other.count ?? 0), 0);
              return (
                <span key={one.key} className="ledger-function-place">
                  {index === upkeep && <i className="ledger-bar-line" aria-hidden="true" />}
                  <Link
                    to={one.pages[0]?.path ?? "/"}
                    className="ledger-function"
                    aria-current={one === area ? "page" : undefined}
                  >
                    {one.label}
                    {count > 0 && <small className="ledger-bar-count">{count}</small>}
                  </Link>
                </span>
              );
            })}
          </Glide>
        </nav>
        {search && (
          <button type="button" className="ledger-bar-search" onClick={search.onOpen}>
            <Search className="ledger-icon" aria-hidden />
            <span>{search.label}</span>
            <Kbd>{search.hint}</Kbd>
          </button>
        )}
        {fact && <span className="ledger-bar-fact">{fact}</span>}
        {account && (
          <Popover
            label={account.label}
            className="ledger-account-panel"
            trigger={
              <button type="button" className="ledger-account" aria-label={account.label}>
                {[...account.name][0]}
              </button>
            }
          >
            {account.content}
          </Popover>
        )}
      </header>
      <div className="ledger-body">
        {area && area.pages.length > 1 && (
          <nav
            key={area.key}
            className="ledger-pages"
            aria-label={area.label}
            onFocus={bringIn}
            data-folded={folded || undefined}
            data-comes={area.key === firstArea.current ? undefined : ""}
          >
            <h2>{area.label}</h2>
            <Glide className="ledger-pages-list">
              {area.pages.map((one, index) => {
                const link = (
                  <Link
                    to={one.path}
                    className="ledger-page-link"
                    aria-current={one.path === page ? "page" : undefined}
                    style={{ "--turn": index } as CSSProperties}
                  >
                    <one.icon className="ledger-icon" aria-hidden />
                    <span>{one.label}</span>
                    {one.count ? <small className="ledger-page-count">{one.count}</small> : null}
                  </Link>
                );
                return (
                  <Fragment key={one.path}>
                    {one.part && <h3 className="ledger-pages-part">{one.part}</h3>}
                    {folded ? (
                      <Tooltip words={one.label} side="right">
                        {link}
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </Fragment>
                );
              })}
            </Glide>
            <IconButton
              className="ledger-fold"
              label={folded ? words.unfold : words.fold}
              icon={folded ? PanelLeftOpen : PanelLeftClose}
              aria-expanded={!folded}
              onClick={fold}
            />
          </nav>
        )}
        <main
          id="ledger-page"
          tabIndex={-1}
          className="ledger-sheets"
          data-alone={!area || area.pages.length < 2 || undefined}
        >
          <div ref={sheet} className="ledger-sheet" data-under={hasObject || undefined}>
            {children}
          </div>
          {object && (
            <div ref={over} tabIndex={-1} className="ledger-sheet" data-ledger-object>
              {object}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export interface AccountPanelProps {
  name: string;
  role: string;
  mode: { label: string; control: ReactNode };
  /** The way out, and other places that belong to the account: a `Link` or a `Button` for each. */
  children?: ReactNode;
}

/** What opens from the disc in the bar: who is signed in, light or dark, and the way out. */
export function AccountPanel({ name, role, mode, children }: AccountPanelProps) {
  return (
    <>
      <p className="ledger-account-who">
        <strong>{name}</strong>
        <small>{role}</small>
      </p>
      <div className="ledger-account-mode">
        <span>{mode.label}</span>
        {mode.control}
      </div>
      {children}
    </>
  );
}
