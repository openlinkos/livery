import { type ReactNode, useState } from "react";
import { BarChart } from "../components/charts";
import { Facts, type FactsProps } from "../components/facts";
import { Foot, Turn } from "../components/foot";
import { Link } from "../components/link";
import { Turning } from "../components/number";
import { Slab } from "../components/slab";
import { lettersOf } from "../lib/language";
import type { Tone } from "../lib/tone";
import { PageHead } from "./frame";

/** One thing that waits for a decision. */
export interface Matter {
  id: string;
  tone: Tone;
  /** The state in a word. */
  state: string;
  name: string;
  /** The address of the whole of it. The name leads there. */
  to?: string;
  /** What is the matter, in one sentence. */
  what: string;
  /** One number that says how pressing it is, such as "4 h" or "12 days". It stands beside the name in the column. */
  measure?: string;
  facts?: FactsProps["facts"];
  /** What the decision is based on: a Silhouette or a large number. It is drawn in the ink of the plane. */
  evidence?: ReactNode;
  /** What can be decided here, the main action last. */
  answers: ReactNode;
}

export interface DeskPageProps {
  title: string;
  /** Three to five facts that hold for everything, beside the title. With `to` a fact leads to where it comes from. */
  strip?: { name: string; value: ReactNode; with?: ReactNode; to?: string }[];
  /** What waits, the most pressing first. */
  matters: Matter[];
  /** The one that is open, and how another is opened. */
  current: string | null;
  onCurrent: (id: string) => void;
  words: {
    /** Over the column of what waits. */
    waiting: string;
    /** Said when nothing waits. */
    nothing: string;
    previous: string;
    next: string;
    /** The open one among all that wait, such as "1 of 7". */
    place: (place: number, all: number) => string;
  };
  /** How things go besides: Courses, and Planes with a Ranking or a list. */
  children?: ReactNode;
}

/** The first page: the most pressing matter is open already, the others wait beside it. */
export function DeskPage({
  title,
  strip,
  matters,
  current,
  onCurrent,
  words,
  children,
}: DeskPageProps) {
  const open = matters.find((matter) => matter.id === current) ?? matters[0];
  // It is asked of all of them, so that what is below stays in its place from one to the next.
  const short = matters.every((matter) => !matter.facts && !matter.evidence);
  return (
    <main id="docket-page" className="docket-page" data-docket-page tabIndex={-1}>
      <PageHead title={title} end={strip && <Strip facts={strip} />} />
      <div className="docket-desk" data-short={short || undefined}>
        {open ? (
          <Slab key={open.id} tone={open.tone} word={open.state} className="docket-desk-matter">
            <div>
              <h2 className="docket-desk-name">
                <span>
                  {open.to ? (
                    <Link to={open.to} plain>
                      {open.name}
                    </Link>
                  ) : (
                    open.name
                  )}
                </span>
              </h2>
              <p className="docket-case-reason">{open.what}</p>
            </div>
            {open.facts && <Facts facts={open.facts} />}
            {open.evidence && <div className="docket-desk-evidence">{open.evidence}</div>}
          </Slab>
        ) : (
          <Slab tone="success" word={words.nothing} className="docket-desk-matter">
            {null}
          </Slab>
        )}
        <section className="docket-desk-waiting" aria-label={words.waiting}>
          <h2>
            {words.waiting} <b>{matters.length}</b>
          </h2>
          <ol>
            {matters.map((matter) => (
              <li key={matter.id}>
                <button
                  type="button"
                  aria-current={matter === open ? "true" : undefined}
                  onClick={() => onCurrent(matter.id)}
                >
                  <i data-plane="state" data-tone={matter.tone}>
                    {matter.measure ?? matter.state}
                  </i>
                  <span>
                    <b>{matter.name}</b>
                    {matter.what}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
        <div className="docket-desk-rest">{children}</div>
      </div>
      {open && (
        <Foot answers={open.answers}>
          <Turn
            order={matters.map((matter) => matter.id)}
            current={open.id}
            previousLabel={words.previous}
            nextLabel={words.next}
            words={words.place}
            onTurn={onCurrent}
          />
        </Foot>
      )}
    </main>
  );
}

function Strip({ facts }: { facts: NonNullable<DeskPageProps["strip"]> }) {
  return (
    <dl className="docket-strip">
      {facts.map((fact) => (
        <div key={fact.name}>
          <dt>{fact.name}</dt>
          <dd>
            {fact.to ? (
              <Link to={fact.to} plain>
                {fact.value}
              </Link>
            ) : (
              fact.value
            )}
            {fact.with && <small>{fact.with}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface Course {
  key: string;
  name: string;
  unit: string;
  /** The whole amount over the range. */
  total: number;
  /** What the amount was before, such as "8 last week". */
  before?: string;
  /** What the chart shows, when the name does not say it. */
  label?: string;
  /** The names of the two or more parts of each bar. */
  parts: string[];
  bars: { from: number; values: number[] }[];
}

export interface CoursesProps {
  courses: Course[];
  /** Writes an amount of a course without its unit. */
  write: (value: number, course: Course) => string;
  /** Writes the moment that is pointed at. */
  moment: (at: number) => string;
  /** Writes a moment under the chart. */
  tick: (at: number) => string;
  /** The choice of the range. It stands in the open plane. */
  range?: ReactNode;
}

/**
 * Three to five amounts side by side, one of them drawn out. A press on another one stretches its plane
 * and draws the first together.
 */
export function Courses({ courses, write, moment, tick, range }: CoursesProps) {
  const [chosen, setChosen] = useState(courses[0]?.key);
  const [at, setAt] = useState<number | null>(null);
  return (
    <div
      className="docket-courses"
      data-long={courses.some((one) => lettersOf(one.name) > 14) || undefined}
    >
      {courses.map((course) => {
        const open = course.key === chosen;
        const bar = open && at !== null ? course.bars[at] : undefined;
        const amount = bar ? bar.values.reduce((sum, value) => sum + value, 0) : course.total;
        const chart = (
          <BarChart
            label={course.label ?? course.name}
            bars={course.bars}
            parts={course.parts}
            height={open ? 132 : 60}
            bare={!open}
            write={(value) => write(value, course)}
            moment={moment}
            tick={tick}
            onPoint={setAt}
          />
        );
        const number = (
          <b className="docket-digits">
            <Turning>{write(amount, course)}</Turning>
            {course.unit && <small>{course.unit}</small>}
          </b>
        );
        return (
          <section key={course.key} className="docket-course" data-open={open || undefined}>
            {open ? (
              <header>
                <h2>{course.name}</h2>
                {number}
                <p>
                  {bar
                    ? moment(bar.from)
                    : course.parts.map((part, index) => (
                        <span key={part} data-course={index + 1}>
                          {part}
                        </span>
                      ))}
                </p>
                {!bar && course.before && (
                  <small className="docket-course-before">{course.before}</small>
                )}
                {range}
              </header>
            ) : (
              <button type="button" onClick={() => setChosen(course.key)}>
                <span>{course.name}</span>
                {number}
                {course.before && <small>{course.before}</small>}
              </button>
            )}
            {chart}
          </section>
        );
      })}
    </div>
  );
}

export interface RankingProps {
  /** What the numbers are. */
  unit: string;
  rows: { key: string; name: string; to?: string; value: number; words: string; tone?: Tone }[];
}

/** The first few of something. Each row is filled as far as its share of the largest. */
export function Ranking({ unit, rows }: RankingProps) {
  const most = Math.max(...rows.map((row) => row.value));
  return (
    <table className="docket-ranking">
      <thead className="docket-unseen">
        <tr>
          <td />
          <th scope="col">{unit}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row" data-tone={row.tone}>
              <i style={{ width: `${(row.value / most) * 100}%` }} />
              {row.to ? (
                <Link to={row.to} plain>
                  {row.name}
                </Link>
              ) : (
                <span>{row.name}</span>
              )}
            </th>
            <td>{row.words}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
