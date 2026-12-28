import {
  actions,
  completeOf,
  conditions,
  coursesOf,
  day,
  type Experiment,
  type Flight,
  format,
  hour,
  hoursOf,
  lastsOf,
  minute,
  now,
  type Party,
  personOf,
  type Range,
  ranges,
  type Stock,
  stockStateOf,
  type ToHandle,
  text,
  useExperiments,
  useFlights,
  useParties,
  usePeople,
  useStock,
  useToHandle,
  windowOf,
} from "@openlinkos/livery-example";
import { useMemo, useState } from "react";
import { Button } from "../components/button";
import { SegmentedControl } from "../components/choice";
import { Lines } from "../components/lines";
import { Person } from "../components/person";
import { Plane, Planes } from "../components/plane";
import { Silhouette } from "../components/silhouette";
import { toast } from "../components/toast";
import { move } from "../lib/move";
import { Courses, DeskPage, type Matter, Ranking } from "../recipes/desk-page";
import {
  checkColumns,
  experimentGroups,
  flightGroups,
  groupOf,
  partyGroups,
  readingColumns,
  stockGroups,
  windColumns,
} from "./kinds";

const words = text.overview;
const everyWords = (every: number) => (every < 60 ? `${every} min` : `${every / 60} h`);

/** A length of time in one unit, for the narrow plane beside a name. */
const short = (time: number) =>
  time < 90 * minute ? `${Math.round(time / minute)} min` : `${Math.round(time / hour)} h`;
const days = (time: number) => `${Math.round(time / day)} d`;

/** A number and what it says, over the shape it comes from. */
const Evidence = ({
  value,
  what,
  children,
}: {
  value: string;
  what: string;
  children?: React.ReactNode;
}) => (
  <>
    <b className="docket-digits">{value}</b>
    <small>{what}</small>
    {children}
  </>
);

interface Known {
  experiments: Experiment[];
  flights: Flight[];
  stock: Stock[];
  parties: Party[];
}
const recordOf = <One extends { id: string }>(all: One[], id: string) =>
  all.find((one) => one.id === id) as One;

/**
 * What a matter of each kind is judged by, and what is answered to it. `answer` gets what is done, which
 * says how it is taken back.
 */
function matterOf(
  one: ToHandle,
  known: Known,
  answer: (done: string, act: () => () => void) => void,
): Matter {
  const base = { id: one.id, name: one.name, what: one.what, to: one.to };
  const show = (to: string) => <Button to={to}>{text.frame.show}</Button>;
  if (one.kind === "party") {
    const party = recordOf(known.parties, one.id);
    const group = groupOf(partyGroups, party.state);
    return {
      ...base,
      ...group,
      state: group.label,
      measure: short(now - (one.since ?? now)),
      facts: [
        {
          name: text.parties.columns.people,
          value: party.members.map((id) => personOf(id).name).join(", "),
        },
        { name: text.experiments.place, value: party.place },
        { name: text.team.facts.call, value: personOf(party.leader).callSign },
        { name: text.parties.columns.back, value: format.date(party.back) },
      ],
      evidence: (
        <Evidence value={short(now - (one.since ?? now))} what={text.parties.columns.checks}>
          <Silhouette
            height={56}
            columns={checkColumns(party)}
            label={text.parties.columns.checks}
          />
        </Evidence>
      ),
      answers: (
        <>
          {show(one.to)}
          <Button
            kind="main"
            onClick={() => answer(text.parties.called, () => actions.callParties([one.id]))}
          >
            {text.parties.call}
          </Button>
        </>
      ),
    };
  }
  if (one.kind === "flight") {
    const flight = recordOf(known.flights, one.id);
    const group = groupOf(flightGroups, "holding");
    return {
      ...base,
      ...group,
      state: group.label,
      measure: format.time(flight.departs),
      facts: [
        { name: text.flights.columns.departs, value: format.moment(flight.departs) },
        {
          name: text.flights.columns.people,
          value: `${flight.people.length} ${text.flights.of} ${flight.seats}`,
        },
        { name: text.flights.columns.cargo, value: `${format.number(flight.cargo)} kg` },
        { name: text.flights.pilot, value: personOf(flight.pilot).name },
      ],
      evidence: (
        <Evidence
          value={`${conditions.wind} kn`}
          what={`${text.weather.wind}, ${text.flights.next48.toLowerCase()}`}
        >
          <Silhouette
            height={56}
            columns={windColumns(windowOf(flight.from))}
            label={text.flights.next48}
          />
        </Evidence>
      ),
      answers: (
        <>
          {show(one.to)}
          <Button
            kind="main"
            onClick={() => answer(text.flights.cleared, () => actions.setFlight(one.id, "ready"))}
          >
            {text.flights.depart}
          </Button>
        </>
      ),
    };
  }
  if (one.kind === "stock") {
    const item = recordOf(known.stock, one.id);
    const group = groupOf(stockGroups, stockStateOf(item));
    return {
      ...base,
      ...group,
      state: group.label,
      measure:
        item.amount === 0
          ? "0"
          : stockStateOf(item) === "expiring" && item.expires
            ? days(item.expires - now)
            : days(lastsOf(item) * day),
      facts: [
        { name: text.stock.columns.place, value: item.place },
        {
          name: text.stock.columns.lasts,
          value: `${format.number(lastsOf(item))} ${text.stock.days}`,
        },
      ],
      evidence: (
        <Evidence
          value={format.number(item.amount)}
          what={`${text.flights.of} ${format.number(item.capacity)} ${item.unit}`}
        />
      ),
      answers: (
        <>
          {show(one.to)}
          <Button
            kind="main"
            onClick={() => answer(text.stock.ordered, () => actions.orderStock([one.id]).undo)}
          >
            {text.stock.order}
          </Button>
        </>
      ),
    };
  }
  const experiment = recordOf(known.experiments, one.id);
  const group = groupOf(experimentGroups, experiment.state);
  const hours = hoursOf(experiment);
  return {
    ...base,
    ...group,
    state: group.label,
    measure: short(now - (one.since ?? now)),
    facts: [
      { name: text.experiments.place, value: experiment.place },
      { name: text.experiments.lead, value: personOf(experiment.lead).name },
      { name: text.experiments.columns.every, value: everyWords(experiment.every) },
    ],
    evidence: (
      <Evidence
        value={`${format.number((completeOf(hours) ?? 0) * 100)}%`}
        what={`${text.experiments.columns.complete}, ${text.experiments.lastHours.toLowerCase()}`}
      >
        <Silhouette
          height={56}
          columns={readingColumns(hours)}
          label={text.experiments.lastHours}
        />
      </Evidence>
    ),
    answers: (
      <>
        {show(one.to)}
        <Button
          kind="main"
          onClick={() =>
            answer(text.experiments.paused, () => actions.setExperiments([one.id], "paused"))
          }
        >
          {text.experiments.pause}
        </Button>
      </>
    ),
  };
}

export function Overview() {
  const known: Known = {
    experiments: useExperiments(),
    flights: useFlights(),
    stock: useStock(),
    parties: useParties(),
  };
  const { experiments, flights, stock, parties } = known;
  const people = usePeople();
  const waiting = useToHandle();
  const [range, setRange] = useState<Range>("24h");
  const [current, setCurrent] = useState<string | null>(null);
  const courses = useMemo(() => coursesOf(range, words.parts), [range]);

  /** An answer takes the matter out, and the next one comes into its place. */
  const answer = (id: string) => (done: string, act: () => () => void) => {
    const next = waiting[waiting.findIndex((one) => one.id === id) + 1] ?? waiting[0];
    let undo = () => {};
    move("next", () => {
      undo = act();
      setCurrent(next?.id === id ? null : (next?.id ?? null));
    });
    toast(done, {
      undo: {
        label: text.undo,
        onUndo: () =>
          move("previous", () => {
            undo();
            setCurrent(id);
          }),
      },
    });
  };

  const sources = experiments
    .map((one) => ({
      one,
      perDay: Math.round((1440 / one.every) * (completeOf(hoursOf(one, 24)) ?? 0)),
    }))
    .sort((first, second) => second.perDay - first.perDay)
    .slice(0, 4);
  const shortest = stock
    .filter((item) => item.amount > 0)
    .sort((first, second) => lastsOf(first) - lastsOf(second))
    .slice(0, 4);
  const next = flights
    .filter((one) => one.departs > now && one.state !== "cancelled")
    .sort((one, other) => one.departs - other.departs)[0];

  return (
    <DeskPage
      title={words.title}
      strip={[
        {
          name: words.strip.temperature,
          value: `${format.number(conditions.temperature, 1)} °C`,
          to: "/weather",
        },
        {
          name: words.strip.wind,
          value: `${conditions.wind} kn`,
          with: `${text.weather.gusts.toLowerCase()} ${conditions.gusts}`,
          to: "/weather",
        },
        {
          name: words.strip.next,
          value: next ? format.time(next.departs) : "–",
          with: next?.to,
          to: next ? `/flights/${next.id}` : "/flights",
        },
        {
          name: words.strip.people,
          value: people.filter((one) => one.whereabouts === "station").length,
          with: `${text.flights.of} ${people.length}`,
          to: "/team",
        },
      ]}
      matters={waiting.map((one) => matterOf(one, known, answer(one.id)))}
      current={current}
      onCurrent={(id) => {
        const order = waiting.map((one) => one.id);
        const from = current ?? order[0] ?? "";
        move(order.indexOf(id) < order.indexOf(from) ? "previous" : "next", () => setCurrent(id));
      }}
      words={{
        waiting: words.handle,
        nothing: words.nothing,
        previous: text.frame.previous,
        next: text.frame.next,
        of: text.flights.of,
      }}
    >
      <Courses
        courses={courses.map((one) => ({
          key: one.key,
          name: words.figures[one.key],
          unit: one.unit,
          total: one.total,
          before: `${format.number(one.before, one.key === "data" ? 1 : 0)} ${words.before}`,
          parts: one.parts,
          bars: one.bars,
        }))}
        write={(value, course) => format.number(value, course.key === "data" ? 1 : 0)}
        moment={range === "30d" ? format.weekday : format.dateTime}
        tick={range === "24h" ? format.time : format.date}
        range={
          <SegmentedControl
            small
            label={text.range}
            value={range}
            onChange={(value) => setRange(value as Range)}
            options={ranges.map((value) => ({ value, label: text.ranges[value] }))}
          />
        }
      />
      <Planes>
        <Plane span={4} ground="waiting" title={words.sources} with={words.perDay.toLowerCase()}>
          <Ranking
            unit={words.perDay}
            rows={sources.map(({ one, perDay }) => ({
              key: one.id,
              name: one.name,
              to: `/experiments/${one.id}`,
              value: perDay,
              words: format.number(perDay),
            }))}
          />
        </Plane>
        <Plane span={4} ground="case" title={words.supplies} with={words.days.toLowerCase()}>
          <Ranking
            unit={words.days}
            rows={shortest.map((item) => ({
              key: item.id,
              name: item.name,
              to: `/stock/${item.id}`,
              value: lastsOf(item),
              words: format.number(lastsOf(item)),
              tone: stockStateOf(item) === "low" ? "warning" : undefined,
            }))}
          />
        </Plane>
        <Plane
          span={4}
          ground="waiting"
          title={words.parties}
          with={parties.reduce((sum, one) => sum + one.members.length, 0)}
        >
          <Lines
            hideColumns
            label={words.parties}
            columns={[text.parties.columns.name, text.parties.columns.back]}
            rows={parties.map((one) => ({
              key: one.id,
              name: one.name,
              to: `/field-parties/${one.id}`,
              lead: <Person short name={personOf(one.leader).name} />,
              cells: [format.date(one.back)],
            }))}
          />
        </Plane>
      </Planes>
    </DeskPage>
  );
}
