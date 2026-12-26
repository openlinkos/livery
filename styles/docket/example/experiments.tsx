import {
  actions,
  completeOf,
  daysOf,
  type Experiment,
  type Field as ExperimentField,
  type ExperimentState,
  experimentOf,
  fields,
  format,
  go,
  hour,
  hoursOf,
  instrumentsOf,
  lastAddress,
  measureOf,
  minute,
  notesOf,
  now,
  people,
  personOf,
  type Range,
  ranges,
  type Span,
  seriesOf,
  setQuery,
  text,
  useAddress,
  useExperiments,
  useQueryOf,
} from "@openlinkos/livery-example";
import { DotsThreeOutlineIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Button, IconButton } from "../components/button";
import { LineChart } from "../components/charts";
import { SegmentedControl } from "../components/choice";
import { Copy } from "../components/copy";
import { Confirm } from "../components/dialog";
import { Search } from "../components/field";
import { Turn } from "../components/foot";
import { Lines } from "../components/lines";
import { BulkBar, type Column, inOrder, Large, List, Queue, RowName } from "../components/list";
import { Menu } from "../components/menu";
import { Figures } from "../components/number";
import { Person } from "../components/person";
import { Plane, Planes } from "../components/plane";
import { Select } from "../components/select";
import { Silhouette } from "../components/silhouette";
import { State } from "../components/state";
import { Timeline } from "../components/timeline";
import { toast } from "../components/toast";
import { navigate } from "../lib/route";
import { ListPage } from "../recipes/list-page";
import { MatterPage } from "../recipes/matter-page";
import { Failed, Loading, NoMatch } from "../recipes/states";
import { ExperimentForm } from "./experiment-form";
import { groupOf, experimentGroups as groups, readingColumns } from "./kinds";

const words = text.experiments;
const percent = (share: number | null, digits = 1) =>
  share === null ? "–" : `${format.number(share * 100, share === 1 ? 0 : digits)}%`;
const without = (title: string, spans: Span[]) =>
  `${title}: ${spans.filter((span) => span.reading === "missing").length} ${words.without}`;
export const everyWords = (every: number) =>
  every < 60 ? `${every} min` : every < 1440 ? `${every / 60} h` : `${every / 1440} d`;

const addressOf = (one: Experiment) => `/experiments/${one.id}`;
const stateOf = (one: Experiment): string => one.state;

const columns: Column<Experiment>[] = [
  {
    key: "name",
    label: words.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName to={addressOf(one)} with={one.code} note={one.reason ?? one.place}>
        {one.name}
      </RowName>
    ),
  },
  {
    key: "hours",
    label: words.columns.hours,
    width: "26%",
    phone: "under",
    cell: (one) => {
      const spans = hoursOf(one);
      return <Silhouette columns={readingColumns(spans)} label={without(words.lastHours, spans)} />;
    },
  },
  {
    key: "lead",
    label: words.columns.lead,
    width: "178px",
    from: "medium",
    sort: (one) => personOf(one.lead).name,
    cell: (one) => <Person name={personOf(one.lead).name} />,
  },
  {
    key: "every",
    label: words.columns.every,
    width: "92px",
    from: "wide",
    end: true,
    sort: (one) => one.every,
    cell: (one) => everyWords(one.every),
  },
  {
    key: "complete",
    label: words.columns.complete,
    width: "134px",
    end: true,
    phone: "end",
    sort: (one) => completeOf(hoursOf(one)),
    cell: (one) => {
      const share = completeOf(hoursOf(one));
      return <Large>{percent(share, 0)}</Large>;
    },
  },
];

const leads = people.filter((one) => one.team === "Science" || one.id === "bakke");

export function Experiments() {
  const experiments = useExperiments();
  const { path } = useAddress();
  const query = useQueryOf("/experiments");
  const [ticked, setTicked] = useState<string[]>([]);
  const [removing, setRemoving] = useState<string[]>([]);
  const inside = path === "/experiments" ? "" : path.slice("/experiments/".length);
  const typed = query.get("q") ?? "";
  const field = query.get("field") as ExperimentField | null;
  const lead = query.get("lead");
  const state = query.get("state") as ExperimentState | null;
  const show = query.get("show");

  const found = useMemo(() => {
    const wanted = typed.trim().toLowerCase();
    return experiments.filter(
      (one) =>
        (!field || one.field === field) &&
        (!lead || one.lead === lead) &&
        [one.name, one.code, one.place, personOf(one.lead).name]
          .join(" ")
          .toLowerCase()
          .includes(wanted),
    );
  }, [experiments, typed, field, lead]);
  const clear = () => setQuery({ q: null, field: null, lead: null, state: null });
  const open = experimentOf(inside, experiments);

  const list =
    show === "failed" ? (
      <Failed title={words.failed} retry={text.retry} onRetry={() => setQuery({ show: null })}>
        {words.failedWhat}
      </Failed>
    ) : show === "loading" ? (
      <Loading label={words.title} />
    ) : found.length === 0 ? (
      <NoMatch title={words.noMatch} clear={text.clear} onClear={clear}>
        {words.noMatchWhat}
      </NoMatch>
    ) : (
      <List
        label={words.title}
        rows={found}
        rowId={(one) => one.id}
        groups={groups}
        groupOf={stateOf}
        columns={columns}
        to={addressOf}
        only={state}
        onOnly={(key) => setQuery({ state: key })}
        ticked={{
          ids: ticked,
          onChange: setTicked,
          label: (one) => one.name,
          all: `${text.all} ${text.experiments.title.toLowerCase()}`,
        }}
      />
    );

  return (
    <>
      <ListPage
        title={words.title}
        find={
          <Search
            hint="/"
            label={words.search}
            value={typed}
            onChange={(value) => setQuery({ q: value })}
          />
        }
        filters={{
          label: text.filters,
          content: (
            <>
              <Select
                before={words.field}
                value={field ?? ""}
                onChange={(value) => setQuery({ field: value })}
                options={[
                  { value: "", label: text.all },
                  ...fields.map((value) => ({ value, label: words.fields[value] })),
                ]}
              />
              <Select
                before={words.lead}
                value={lead ?? ""}
                onChange={(value) => setQuery({ lead: value })}
                options={[
                  { value: "", label: text.all },
                  ...leads.map((one) => ({ value: one.id, label: one.name })),
                ]}
              />
            </>
          ),
        }}
        answers={
          <>
            <Menu
              trigger={<IconButton label={text.more} icon={DotsThreeOutlineIcon} />}
              groups={[
                [
                  { label: words.import, onChoose: () => toast(words.import) },
                  { label: words.export, onChoose: () => toast(words.export) },
                ],
              ]}
            />
            <Button kind="main" to="/experiments/new">
              {words.add}
            </Button>
          </>
        }
        bulk={
          ticked.length > 0 && (
            <BulkBar
              count={ticked.length}
              words={words.selected}
              clear={text.clear}
              onClear={() => setTicked([])}
            >
              <Button kind="danger" onClick={() => setRemoving(ticked)}>
                {words.remove}
              </Button>
              <Button
                kind="main"
                onClick={() => {
                  for (const id of ticked) actions.setExperiment(id, "paused");
                  setTicked([]);
                  toast(words.paused);
                }}
              >
                {words.pause}
              </Button>
            </BulkBar>
          )
        }
        queue={
          <Queue
            label={words.title}
            rows={found}
            rowId={(one) => one.id}
            groups={groups}
            groupOf={stateOf}
            to={addressOf}
            current={inside}
            name={(one) => one.name}
            brief={(one) => one.reason ?? one.place}
          />
        }
        open={
          inside === "new" ? (
            <ExperimentForm />
          ) : open ? (
            <ExperimentPage
              key={inside}
              experiment={open}
              order={inOrder(found, groups, stateOf).map(addressOf)}
              onRemove={() => setRemoving([open.id])}
            />
          ) : undefined
        }
      >
        {list}
      </ListPage>
      <Confirm
        open={removing.length > 0}
        onClose={() => setRemoving([])}
        title={words.removeTitle}
        what={words.removeWhat}
        confirm={words.remove}
        keep={text.cancel}
        onConfirm={() => {
          const undo = actions.removeExperiments(removing);
          const back = inside;
          setRemoving([]);
          setTicked([]);
          if (back) navigate("/experiments");
          toast(words.removed, {
            undo: {
              label: text.undo,
              onUndo: () => {
                undo();
                if (back) go(`/experiments/${back}`);
              },
            },
          });
        }}
      />
    </>
  );
}

function ExperimentPage({
  experiment,
  order,
  onRemove,
}: {
  experiment: Experiment;
  order: string[];
  onRemove: () => void;
}) {
  const [range, setRange] = useState<Range>("24h");
  const group = groupOf(groups, experiment.state);
  const hours = hoursOf(experiment, 96, 30 * minute);
  const days = daysOf(experiment);
  const measure = measureOf(experiment);
  const shown = seriesOf(experiment, range);
  const first = (seriesOf(experiment, "24h").series[0]?.values ?? []).filter(
    (value): value is number => value !== null,
  );
  const instruments = instrumentsOf(experiment);
  const latest = first.at(-1);
  const weakest = Math.min(...instruments.map((one) => one.battery ?? 100));
  const isPaused = experiment.state === "paused";
  const isRunning = experiment.state === "recording" || experiment.state === "gaps";
  const write = (value: number) => format.number(value, measure.digits);

  return (
    <MatterPage
      back={{ to: lastAddress("/experiments"), label: words.title }}
      tone={group.tone}
      state={group.label}
      since={format.relative(experiment.since)}
      name={experiment.name}
      reason={experiment.reason}
      code={<Copy value={experiment.code} label={text.frame.copy} done={text.frame.copied} />}
      facts={[
        { name: words.field, value: words.fields[experiment.field] },
        { name: words.place, value: experiment.place },
        { name: words.lead, value: personOf(experiment.lead).name },
        { name: words.columns.every, value: everyWords(experiment.every) },
        { name: words.started, value: format.longDate(experiment.started) },
      ]}
      turn={
        <Turn
          order={order}
          current={addressOf(experiment)}
          previousLabel={text.frame.previous}
          nextLabel={text.frame.next}
          of={text.flights.of}
        />
      }
      answers={
        <>
          <Menu
            trigger={<IconButton label={text.more} icon={DotsThreeOutlineIcon} />}
            groups={[
              [{ label: words.export, onChoose: () => toast(words.export) }],
              [{ label: words.remove, danger: true, onChoose: onRemove }],
            ]}
          />
          <Button>{words.edit}</Button>
          <Button
            kind="main"
            onClick={() => {
              actions.setExperiment(experiment.id, isPaused ? "recording" : "paused");
              toast(isPaused ? words.resumed : words.paused);
            }}
          >
            {isPaused ? words.resume : words.pause}
          </Button>
        </>
      }
    >
      <Figures
        figures={[
          {
            name: words.figures.latest,
            value: latest === undefined || !isRunning ? "–" : write(latest),
            unit: measure.unit,
            with: measure.courses[0]?.label,
          },
          {
            name: words.figures.low,
            value: first.length ? write(Math.min(...first)) : "–",
            unit: measure.unit,
            with: text.ranges["24h"],
          },
          {
            name: words.figures.high,
            value: first.length ? write(Math.max(...first)) : "–",
            unit: measure.unit,
            with: text.ranges["24h"],
          },
          {
            name: words.figures.complete,
            value: percent(completeOf(hours.slice(-48))),
            with: text.ranges["24h"],
          },
          {
            name: words.figures.complete,
            value: percent(completeOf(days.slice(-30))),
            with: text.ranges["30d"],
          },
          {
            name: words.figures.battery,
            value: `${weakest}%`,
            with: instruments.find((one) => one.battery === weakest)?.name,
          },
        ]}
      />
      <Planes>
        <Plane ground="case">
          <LineChart
            key={range}
            label={`${measure.title}, ${text.ranges[range]}`}
            times={shown.times}
            series={shown.series}
            gaps={shown.gaps.map((gap) => ({ ...gap, label: words.gap }))}
            unit={measure.unit}
            empty={words.noReadings}
            height={226}
            write={write}
            moment={format.dateTime}
            tick={(time) => (range === "24h" ? format.time(time) : format.date(time))}
            end={
              <SegmentedControl
                small
                label={text.range}
                value={range}
                onChange={(value) => setRange(value as Range)}
                options={ranges.map((value) => ({ value, label: text.ranges[value] }))}
              />
            }
          />
        </Plane>
        <Plane
          span={6}
          ground="evidence"
          title={words.lastHours}
          with={
            experiment.started >= now
              ? words.noReadings
              : `${words.lastReading.toLowerCase()} ${format.relative(isRunning ? now - 4 * minute : experiment.since)}`
          }
        >
          <Silhouette
            height={64}
            columns={readingColumns(hours)}
            label={without(words.lastHours, hours)}
          />
          <p className="station-ends">
            <span>{format.dateTime(now - 48 * hour)}</span>
            <span>{format.time(now)}</span>
          </p>
        </Plane>
        <Plane
          span={6}
          ground="evidence-2"
          title={words.lastDays}
          with={`${percent(completeOf(days))} ${words.columns.complete.toLowerCase()}`}
        >
          <Silhouette
            height={64}
            columns={readingColumns(days)}
            label={without(words.lastDays, days)}
          />
          <p className="station-ends">
            <span>{format.longDate(days[0]?.from ?? now)}</span>
            <span>{format.longDate(now)}</span>
          </p>
        </Plane>
        <Plane span={6} ground="case" title={words.instruments}>
          <Lines
            label={words.instruments}
            columns={[words.instrument, words.value, words.battery]}
            rows={instruments.map((one) => {
              const own = groupOf(groups, one.state);
              return {
                key: one.name,
                name: one.name,
                note:
                  one.state === "recording" ? undefined : (
                    <State tone={own.tone}>{own.label}</State>
                  ),
                cells: [
                  one.value,
                  (one.battery ?? 100) < 20 ? (
                    <State tone="warning">{one.battery}%</State>
                  ) : (
                    `${one.battery}%`
                  ),
                ],
              };
            })}
          />
        </Plane>
        <Plane span={6} ground="evidence" title={words.history}>
          <Timeline
            events={notesOf(experiment).map((note) => ({
              key: `${note.at}`,
              at: format.moment(note.at),
              what: note.what,
              with: [note.detail, note.who && personOf(note.who).name].filter(Boolean).join(" · "),
              tone: note.state && groupOf(groups, note.state).tone,
            }))}
          />
        </Plane>
      </Planes>
    </MatterPage>
  );
}
