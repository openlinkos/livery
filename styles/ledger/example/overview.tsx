import {
  actions,
  completeOf,
  conditions,
  coursesOf,
  format,
  hoursOf,
  lastsOf,
  now,
  personOf,
  type Range,
  ranges,
  stockStateOf,
  type ToHandle,
  text,
  useExperiments,
  useFlights,
  useParties,
  usePeople,
  useStock,
  useToHandle,
} from "@openlinkos/livery-example";
import { PlaneTakeoff, Radio, ShoppingCart } from "lucide-react";
import { useMemo, useState } from "react";
import { IconButton } from "../components/button";
import { BarChart } from "../components/charts";
import { SegmentedControl } from "../components/choice";
import { Person } from "../components/person";
import { toast } from "../components/toast";
import { Courses, OverviewPage, Ranking, ShortList } from "../recipes/overview-page";
import { handleIcons } from "./kinds";
import { callParty } from "./people";
import { orderMore } from "./supplies";

const words = text.overview;
type Key = keyof typeof words.figures;

/** What can be done at once, without the page of the object. An experiment has to be looked at first. */
function AtOnce({ one }: { one: ToHandle }) {
  if (one.kind === "party")
    return (
      <IconButton
        label={`${text.parties.call} ${one.name}`}
        icon={Radio}
        onClick={() => callParty(one.id)}
      />
    );
  if (one.kind === "stock")
    return (
      <IconButton
        label={`${text.stock.order}, ${one.name}`}
        icon={ShoppingCart}
        onClick={() => orderMore([one.id])}
      />
    );
  if (one.kind === "flight")
    return (
      <IconButton
        label={`${text.flights.depart}, ${one.id}`}
        icon={PlaneTakeoff}
        onClick={() => {
          const undo = actions.setFlight(one.id, "ready");
          toast(text.flights.cleared, { undo: { label: text.undo, onUndo: undo } });
        }}
      />
    );
  return null;
}

export function Overview() {
  const [experiments, flights, stock, parties, people, toHandle] = [
    useExperiments(),
    useFlights(),
    useStock(),
    useParties(),
    usePeople(),
    useToHandle(),
  ];
  const [range, setRange] = useState<Range>("24h");
  const [chosen, setChosen] = useState<Key>("readings");
  const courses = useMemo(() => coursesOf(range, words.parts), [range]);
  const course = courses.find((one) => one.key === chosen) ?? courses[0];
  const digits = chosen === "data" ? 1 : 0;

  const sources = experiments
    .map((one) => ({
      one,
      perDay: Math.round((1440 / one.every) * (completeOf(hoursOf(one, 24)) ?? 0)),
    }))
    .sort((first, second) => second.perDay - first.perDay)
    .slice(0, 5);
  const short = stock
    .filter((item) => item.amount > 0)
    .sort((first, second) => lastsOf(first) - lastsOf(second))
    .slice(0, 5);
  const next = flights
    .filter((one) => one.departs > now && one.state !== "cancelled")
    .sort((one, other) => one.departs - other.departs)[0];

  return (
    <OverviewPage
      title={words.title}
      range={
        <SegmentedControl
          label={text.range}
          value={range}
          onChange={(value) => setRange(value as Range)}
          options={ranges.map((value) => ({ value, label: text.ranges[value] }))}
        />
      }
      main={
        <>
          <Courses
            label={words.title}
            chosen={chosen}
            onChoose={(key) => setChosen(key as Key)}
            courses={courses.map((one) => ({
              key: one.key,
              label: words.figures[one.key],
              value: one.total,
              unit: one.unit,
              before: `${format.number(one.before, one.key === "data" ? 1 : 0)} ${words.before}`,
            }))}
          >
            {course && (
              <BarChart
                key={`${chosen}-${range}`}
                label={`${words.figures[chosen]}, ${text.ranges[range]}`}
                parts={course.parts}
                bars={course.bars}
                write={(value) => format.number(value, digits)}
                writeTime={range === "30d" ? format.weekday : format.dateTime}
                writeTick={range === "24h" ? format.time : format.date}
              />
            )}
          </Courses>
          <div className="ledger-overview-pair">
            <Ranking
              title={words.sources}
              unit={words.perDay}
              items={sources.map(({ one, perDay }) => ({
                id: one.id,
                to: `/experiments/${one.id}`,
                name: one.name,
                amount: perDay,
                value: format.number(perDay),
              }))}
            />
            <Ranking
              title={words.supplies}
              unit={words.days}
              items={short.map((item) => ({
                id: item.id,
                to: `/stock/${item.id}`,
                name: item.name,
                amount: lastsOf(item),
                value: format.number(lastsOf(item)),
                tone: stockStateOf(item) === "low" ? ("warning" as const) : undefined,
              }))}
            />
          </div>
        </>
      }
      now={
        <>
          <ShortList
            title={words.handle}
            count={toHandle.length}
            none={words.nothing}
            items={toHandle.map((one) => ({
              id: one.id,
              to: one.to,
              icon: handleIcons[one.kind],
              name: one.name,
              what: one.what,
              tone: one.urgent ? ("danger" as const) : ("warning" as const),
              end: one.since && format.duration(now - one.since),
              action: one.kind !== "experiment" && <AtOnce one={one} />,
            }))}
          />
          <ShortList
            title={words.parties}
            count={parties.reduce((sum, one) => sum + one.members.length, 0)}
            items={parties.map((one) => ({
              id: one.id,
              to: `/field-parties/${one.id}`,
              lead: <Person name={personOf(one.leader).name} short />,
              name: one.name,
              what: one.purpose,
              end: format.date(one.back),
            }))}
          />
        </>
      }
      foot={[
        {
          label: words.strip.temperature,
          value: `${format.number(conditions.temperature, 1)} °C`,
          to: "/weather",
        },
        {
          label: words.strip.wind,
          value: `${conditions.wind} kn`,
          note: `${text.weather.gusts.toLowerCase()} ${conditions.gusts}`,
          to: "/weather",
        },
        {
          label: words.strip.next,
          value: next ? format.time(next.departs) : "–",
          note: next?.to,
          to: next ? `/flights/${next.id}` : "/flights",
        },
        {
          label: words.strip.people,
          value: people.filter((one) => one.whereabouts === "station").length,
          note: `${text.flights.of} ${people.length}`,
          to: "/team",
        },
      ]}
    />
  );
}
