import { FunnelIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { IconButton } from "../components/button";
import { Foot } from "../components/foot";
import { Popover } from "../components/popover";
import { useNarrow } from "../lib/media";
import { PageHead } from "./frame";

export interface ListPageProps {
  title: string;
  /** The list, or what stands in its place while it is loading, empty or could not be loaded. */
  children: ReactNode;
  /** The search. It stands at the beginning of the foot. */
  find?: ReactNode;
  /** The filters beside it, as Selects with `before`. On a phone they lie behind one button. */
  filters?: { label: string; content: ReactNode };
  /** What can be done, the main action last. */
  answers?: ReactNode;
  /** In place of the search and the answers while rows are ticked: a BulkBar. */
  bulk?: ReactNode;
  /** The open matter: a MatterPage or a FormPage. The list has then the form of `queue`. */
  open?: ReactNode;
  /** The list as a column, for as long as a matter is open. */
  queue?: ReactNode;
}

/** Many things of one kind. When one of them is opened the list draws together and stays beside it. */
export function ListPage({
  title,
  children,
  find,
  filters,
  answers,
  bulk,
  open,
  queue,
}: ListPageProps) {
  const narrow = useNarrow();
  if (open)
    return (
      <main id="docket-page" className="docket-page" data-open data-docket-page tabIndex={-1}>
        {queue}
        {open}
      </main>
    );
  return (
    <main id="docket-page" className="docket-page" data-docket-page tabIndex={-1}>
      <PageHead title={title} />
      <div className="docket-list-place">{children}</div>
      {bulk ? (
        <Foot>{bulk}</Foot>
      ) : (
        <Foot answers={answers}>
          {find}
          {filters &&
            (narrow ? (
              <Popover
                label={filters.label}
                align="start"
                trigger={<IconButton label={filters.label} icon={FunnelIcon} />}
              >
                <div className="docket-filters">{filters.content}</div>
              </Popover>
            ) : (
              filters.content
            ))}
        </Foot>
      )}
    </main>
  );
}
