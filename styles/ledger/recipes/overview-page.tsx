import type { LucideIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useId } from "react";
import { Link } from "../components/link";
import { Rolling } from "../components/numbers";
import { lettersOf } from "../lib/language";

export interface OverviewPageProps {
  title: string;
  /** What the page covers, such as the last day or week. */
  range?: ReactNode;
  /** What was done, and by what. */
  main: ReactNode;
  /** What is so now, and what somebody has to see to. It stands first on a phone. */
  now: ReactNode;
  /** A line of numbers from other functions, each a link to where it comes from. */
  foot?: { label: string; value: ReactNode; note?: ReactNode; to: string }[];
}

/** The first page: how things went at the left, what needs somebody at the right, behind a line. */
export function OverviewPage({ title, range, main, now, foot }: OverviewPageProps) {
  return (
    <div className="ledger-overview">
      <header className="ledger-page-head">
        <h1>{title}</h1>
        {range && <div className="ledger-page-tools">{range}</div>}
      </header>
      <div className="ledger-overview-body">
        {/* What needs somebody comes first for the keyboard and for a screen reader, as it does on a phone. */}
        <aside>{now}</aside>
        <div>{main}</div>
      </div>
      {foot && (
        <footer>
          {foot.map((part) => (
            <Link key={part.label} to={part.to}>
              <span>{part.label}</span>
              <strong className="ledger-digits">{part.value}</strong>
              {part.note && <small>{part.note}</small>}
            </Link>
          ))}
        </footer>
      )}
    </div>
  );
}

export interface Course {
  key: string;
  label: string;
  value: number;
  /** How the number is written, such as a sum of money. */
  format?: ComponentProps<typeof Rolling>["format"];
  unit?: string;
  /** The same stretch of time before this one. */
  before?: string;
}

export interface CoursesProps {
  courses: Course[];
  chosen: string;
  onChoose: (key: string) => void;
  label: string;
  /** The chart of the chosen one. */
  children: ReactNode;
}

/** A few numbers over one chart. A press on a number draws how it came about. */
export function Courses({ courses, chosen, onChoose, label, children }: CoursesProps) {
  return (
    <section className="ledger-courses">
      {/* biome-ignore lint/a11y/useSemanticElements: these are choices of what the chart below shows. */}
      <div role="group" aria-label={label}>
        {courses.map((course) => (
          <button
            key={course.key}
            type="button"
            aria-current={course.key === chosen ? "true" : undefined}
            onClick={() => onChoose(course.key)}
          >
            <span>{course.label}</span>
            <strong>
              <Rolling value={course.value} format={course.format} />
              {course.unit && (
                <small data-long={lettersOf(course.unit) > 8 || undefined}>{course.unit}</small>
              )}
              {course.before && <em>{course.before}</em>}
            </strong>
          </button>
        ))}
      </div>
      <div className="ledger-courses-chart">{children}</div>
    </section>
  );
}

export interface ShortListProps {
  title: string;
  count?: number;
  /** Shown when the list has nothing. */
  none?: string;
  items: {
    id: string;
    to: string;
    /** What kind of thing it is, or a person at the head of it. */
    icon?: LucideIcon;
    lead?: ReactNode;
    name: string;
    what: ReactNode;
    tone?: "danger" | "warning";
    end?: ReactNode;
    /** What can be done about it from here, as one icon button. */
    action?: ReactNode;
  }[];
  /** The way to the rest: a `ButtonLink` to the whole list, or a `Button` that shows it here. Both `quiet` and `small`. */
  rest?: ReactNode;
}

/** A few lines that lead somewhere: what it is, what is the matter, and since when. */
export function ShortList({ title, count, none, items, rest }: ShortListProps) {
  const id = useId();
  return (
    <section className="ledger-short" aria-labelledby={id}>
      <h2 id={id}>
        {title}
        {count !== undefined && <small className="ledger-digits">{count}</small>}
      </h2>
      {items.length === 0 && none && <p>{none}</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <Link to={item.to}>
              {item.icon ? (
                <item.icon className="ledger-icon" data-tone={item.tone} aria-hidden />
              ) : (
                item.lead
              )}
              <span>
                <strong data-ledger-name>{item.name}</strong>
                <small data-tone={item.tone}>{item.what}</small>
              </span>
              {item.end && <time>{item.end}</time>}
            </Link>
            {item.action}
          </li>
        ))}
      </ul>
      {rest}
    </section>
  );
}

export interface RankingProps {
  title: string;
  /** What the numbers are. */
  unit: string;
  items: {
    id: string;
    to: string;
    name: ReactNode;
    amount: number;
    /** The amount as it is written. */
    value: string;
    tone?: "danger" | "warning";
  }[];
  /** The way to the rest, as in a `ShortList`. */
  rest?: ReactNode;
}

/** The largest or the smallest few. Their bars are as long as their amounts, measured from zero. */
export function Ranking({ title, unit, items, rest }: RankingProps) {
  const most = Math.max(...items.map((item) => item.amount), Number.EPSILON);
  return (
    <section className="ledger-ranking">
      <h2>
        {title}
        <small>{unit}</small>
      </h2>
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <Link to={item.to} data-tone={item.tone}>
              <span>{item.name}</span>
              <i>
                <i style={{ width: `${(item.amount / most) * 100}%` }} />
              </i>
              <b className="ledger-digits">{item.value}</b>
            </Link>
          </li>
        ))}
      </ol>
      {rest}
    </section>
  );
}
