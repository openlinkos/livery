import { Collapsible } from "@base-ui/react/collapsible";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy as CopyIcon,
  Info,
  type LucideIcon,
  TriangleAlert,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { join } from "../lib/join";
import { IconButton } from "./button";
import { Link } from "./link";
import { Person } from "./person";
import type { Tone } from "./state";

export interface Fact {
  label: string;
  value: ReactNode;
}

/** Names and what they are. `line` puts short ones side by side. */
export function Facts({
  facts,
  line,
  wide,
}: {
  facts: Fact[];
  line?: boolean /** Room for sentences. */;
  wide?: boolean;
}) {
  return (
    <dl className="ledger-facts" data-line={line || undefined} data-wide={wide || undefined}>
      {facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface PanelProps {
  title?: string;
  /** Beside the title: when it was read, or what it covers. */
  note?: ReactNode;
  actions?: ReactNode;
  /** The content reaches the edge of the panel, as a table or a strip of figures does. */
  flush?: boolean;
  /** Said in place of the content while there is nothing, such as "No reports yet". */
  none?: string | false;
  className?: string;
  children?: ReactNode;
}

/** A part of a page with a line around it. A page has few of them, and none lies in another. */
export function Panel({ title, note, actions, flush, none, className, children }: PanelProps) {
  return (
    <section className={join("ledger-panel", className)} data-flush={flush || undefined}>
      {(title || actions) && (
        <header>
          {title && <h2>{title}</h2>}
          {note && <small>{note}</small>}
          {actions && <div>{actions}</div>}
        </header>
      )}
      {none ? <p className="ledger-panel-none">{none}</p> : children}
    </section>
  );
}

/** One row of a panel that holds several things about the same object, with a line between them. */
export function PanelRow({
  title,
  note,
  children,
}: {
  title?: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="ledger-panel-row">
      {title && (
        <header>
          <h2>{title}</h2>
          {note && <small>{note}</small>}
        </header>
      )}
      {children}
    </div>
  );
}

export interface TimelineEntry {
  id: string | number;
  time: ReactNode;
  what: string;
  detail?: ReactNode;
  who?: string;
  tone?: Tone;
}

/** What happened to one object, the newest first. Times, people and events each have a column. */
export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="ledger-timeline">
      {entries.map((entry) => (
        <li key={entry.id} data-tone={entry.tone}>
          <time>{entry.time}</time>
          <strong>{entry.what}</strong>
          <span>{entry.detail}</span>
          {entry.who && <Person name={entry.who} />}
        </li>
      ))}
    </ol>
  );
}

/** A part that few people need, closed until it is asked for. */
export function Disclosure({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <Collapsible.Root className="ledger-disclosure">
      <Collapsible.Trigger className="ledger-disclosure-head">
        <ChevronRight className="ledger-icon" aria-hidden />
        <span>{title}</span>
        {note && <small>{note}</small>}
      </Collapsible.Trigger>
      <Collapsible.Panel className="ledger-disclosure-body">
        <div>{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

const calloutIcons = { info: Info, warning: TriangleAlert, danger: CircleAlert };

/** Something to know before going on. It stands where it matters and does not go away by itself. */
export function Callout({
  tone = "info",
  action,
  children,
}: {
  tone?: "info" | "warning" | "danger";
  action?: ReactNode;
  children: ReactNode;
}) {
  const Icon = calloutIcons[tone];
  return (
    <div className="ledger-callout" data-tone={tone} role={tone === "danger" ? "alert" : undefined}>
      <Icon className="ledger-icon" aria-hidden />
      <div>{children}</div>
      {action}
    </div>
  );
}

export interface EmptyProps {
  icon: LucideIcon;
  title: string;
  /** One sentence, when the title does not say enough. */
  what?: string;
  /** What adds the first one, or what brings the others back. */
  action?: ReactNode;
}

export function Empty({ icon: Icon, title, what, action }: EmptyProps) {
  return (
    <div className="ledger-empty">
      <span>
        <Icon className="ledger-icon" aria-hidden />
      </span>
      <strong>{title}</strong>
      {what && <p>{what}</p>}
      {action}
    </div>
  );
}

/** Rows that are on their way: as high as the rows that come, so that nothing moves. */
export function Skeleton({ rows = 8, label }: { rows?: number; label: string }) {
  return (
    <div className="ledger-skeleton" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        // The rows are the same.
        <div key={index} style={{ "--turn": index } as object}>
          <i />
          <span>
            <i style={{ width: `${34 + ((index * 37) % 40)}%` }} />
            <i style={{ width: `${22 + ((index * 23) % 30)}%` }} />
          </span>
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}

/** Back to the list that the object belongs to. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="ledger-back">
      <ChevronLeft className="ledger-icon" aria-hidden />
      {children}
    </Link>
  );
}

/** A code that people take elsewhere, with the button that copies it. */
export function Copy({ value, label, copied }: { value: string; label: string; copied: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), 1600);
    return () => window.clearTimeout(timer);
  }, [done]);
  return (
    <span className="ledger-copy" data-done={done || undefined}>
      <code>{value}</code>
      <IconButton
        label={done ? copied : label}
        icon={done ? Check : CopyIcon}
        onClick={() => navigator.clipboard.writeText(value).then(() => setDone(true))}
      />
    </span>
  );
}
