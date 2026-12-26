import { SlidersHorizontal } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { Button } from "../components/button";
import { Search } from "../components/field";
import { Counts, type CountsProps } from "../components/numbers";
import { Popover } from "../components/popover";

export interface ListPageProps {
  title: string;
  /** The main action: it adds one more of what the list holds. It stands right after the title. */
  action?: ReactNode;
  /** Actions for the whole list that are needed seldom, in a menu after the main one. */
  more?: ReactNode;
  search?: { label: string; value: string; onChange: (value: string) => void };
  /** How many filters are on, and the filters. They open from one button. */
  filters?: {
    label: string;
    on: number;
    clear: { label: string; onClear: () => void };
    content: ReactNode;
  };
  counts?: CountsProps;
  /** The table, or what stands in its place while there is none. */
  children: ReactNode;
}

/** A list: its name, its main action and its search on one row, the counts that filter it, and the rows. */
export function ListPage({
  title,
  action,
  more,
  search,
  filters,
  counts,
  children,
}: ListPageProps) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const typing = (event.target as Element).closest?.(
        "input, textarea, select, [contenteditable], [role='dialog']",
      );
      if (event.key !== "/" || typing || event.metaKey || event.ctrlKey) return;
      if (!input.current?.checkVisibility({ visibilityProperty: true })) return;
      event.preventDefault();
      input.current.focus();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  return (
    <div className="ledger-list">
      <header className="ledger-page-head">
        <h1>{title}</h1>
        {(action || more) && (
          <div className="ledger-page-actions">
            {action}
            {more}
          </div>
        )}
        {(search || filters) && (
          <div className="ledger-page-tools">
            {search && (
              <Search
                ref={input}
                label={search.label}
                value={search.value}
                onChange={search.onChange}
                hint="/"
              />
            )}
            {filters && (
              <Popover
                label={filters.label}
                trigger={
                  <Button
                    icon={SlidersHorizontal}
                    shrinks
                    className="ledger-filters-button"
                    // The number stays where the words are hidden.
                    data-on={filters.on || undefined}
                  >
                    {filters.label}
                    {filters.on > 0 && <small className="ledger-digits"> {filters.on}</small>}
                  </Button>
                }
              >
                <div className="ledger-fields">
                  {filters.content}
                  {filters.on > 0 && (
                    <Button onClick={filters.clear.onClear}>{filters.clear.label}</Button>
                  )}
                </div>
              </Popover>
            )}
          </div>
        )}
      </header>
      {counts && <Counts {...counts} />}
      {children}
    </div>
  );
}
