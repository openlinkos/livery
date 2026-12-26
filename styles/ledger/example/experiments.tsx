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
  useExperiments,
  useQueryOf,
} from "@openlinkos/livery-example";
import {
  Download,
  Ellipsis,
  FlaskConicalOff,
  Pause,
  Pencil,
  Play,
  Plus,
  SearchX,
  Trash2,
  Upload,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button, ButtonLink, IconButton } from "../components/button";
import { LineChart } from "../components/charts";
import { SegmentedControl } from "../components/choice";
import { Confirm } from "../components/dialog";
import { Field } from "../components/field";
import { type Beat, Heartbeat } from "../components/heartbeat";
import { Mark } from "../components/mark";
import { Menu } from "../components/menu";
import { Figures } from "../components/numbers";
import { Person } from "../components/person";
import { Callout, Copy, Panel, PanelRow, Timeline } from "../components/record";
import { Combobox, Select } from "../components/select";
import { State } from "../components/state";
import { BulkBar, type Column, Name, Table } from "../components/table";
import { toast } from "../components/toast";
import { navigate } from "../lib/navigation";
import { ListPage } from "../recipes/list-page";
import { ObjectPage } from "../recipes/object-page";
import { Failed, Loading, NoMatch } from "../recipes/states";
import { experimentTones, fieldKinds, readingBeats } from "./kinds";

const words = text.experiments;
const states = Object.keys(words.states) as ExperimentState[];
const percent = (share: number | null, digits = 1) =>
  share === null ? "–" : `${format.number(share * 100, share === 1 ? 0 : digits)}%`;

const beatsOf = (spans: Span[], write: (span: Span) => string): Beat[] =>
  spans.map((span) => ({
    id: span.from,
    tone: readingBeats[span.reading],
    words: `${write(span)} · ${words.readings[span.reading]}${span.reading === "partial" ? `, ${format.number((1 - span.share) * 100)}%` : ""}`,
  }));
const hourWords = (span: Span) => `${format.dateTime(span.from)}–${format.time(span.to)}`;
const summary = (title: string, spans: Span[]) =>
  `${title}: ${spans.filter((span) => span.reading === "missing").length} ${words.without}`;

export const everyWords = (every: number) =>
  every < 60 ? `${every} min` : every < 1440 ? `${every / 60} h` : `${every / 1440} d`;

function ExperimentState_({ experiment, dot }: { experiment: Experiment; dot?: boolean }) {
  return (
    <State
      tone={experimentTones[experiment.state]}
      label={words.states[experiment.state]}
      dot={dot && experiment.state === "recording"}
    />
  );
}

const columns: Column<Experiment>[] = [
  {
    key: "name",
    label: words.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <Name
        to={`/experiments/${one.id}`}
        name={one.name}
        mark={<Mark {...fieldKinds[one.field]} label={words.fields[one.field]} />}
        state={<ExperimentState_ experiment={one} dot />}
        note={`${one.code} · ${one.place}`}
      />
    ),
  },
  {
    key: "hours",
    label: words.columns.hours,
    width: "30%",
    cell: (one) => {
      const spans = hoursOf(one);
      return (
        <Heartbeat beats={beatsOf(spans, hourWords)} label={summary(words.lastHours, spans)} />
      );
    },
  },
  {
    key: "lead",
    label: words.columns.lead,
    from: "medium",
    phone: "hide",
    sort: (one) => personOf(one.lead).name,
    cell: (one) => <Person name={personOf(one.lead).name} />,
  },
  {
    key: "every",
    label: words.columns.every,
    from: "wide",
    phone: "hide",
    align: "end",
    sort: (one) => one.every,
    cell: (one) => everyWords(one.every),
  },
  {
    key: "complete",
    label: words.columns.complete,
    align: "end",
    phone: "beside",
    sort: (one) => completeOf(hoursOf(one)),
    cell: (one) => {
      const share = completeOf(hoursOf(one));
      if (share === null) return <span className="ledger-none">–</span>;
      return <span className={share < 0.95 ? "ledger-low" : undefined}>{percent(share)}</span>;
    },
  },
];

const leads = people.filter((one) => one.team === "Science" || one.id === "bakke");
const leadOptions = leads.map((one) => ({
  value: one.id,
  label: one.name,
  lead: <Person name={one.name} short />,
}));

export function Experiments() {
  const experiments = useExperiments();
  const query = useQueryOf("/experiments");
  const [chosen, setChosen] = useState<string[]>([]);
  const [removing, setRemoving] = useState(false);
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
  const rows = state ? found.filter((one) => one.state === state) : found;
  const clear = () => setQuery({ q: null, field: null, lead: null, state: null });

  return (
    <>
      <ListPage
        title={words.title}
        action={
          <ButtonLink kind="main" icon={Plus} to="/experiments/new">
            {words.add}
          </ButtonLink>
        }
        more={
          <Menu
            align="start"
            trigger={<IconButton edged label={text.more} icon={Ellipsis} />}
            entries={[
              {
                label: words.import,
                icon: Upload,
                onChoose: () => toast(words.import, { tone: "info" }),
              },
              {
                label: words.export,
                icon: Download,
                onChoose: () => toast(words.export, { tone: "info" }),
              },
            ]}
          />
        }
        search={{ label: words.search, value: typed, onChange: (value) => setQuery({ q: value }) }}
        filters={{
          label: text.filters,
          on: (field ? 1 : 0) + (lead ? 1 : 0),
          clear: { label: text.clear, onClear: () => setQuery({ field: null, lead: null }) },
          content: (
            <>
              <Field label={words.field} group>
                <Select
                  value={field ?? ""}
                  onChange={(value) => setQuery({ field: value })}
                  options={[
                    { value: "", label: text.all },
                    ...fields.map((value) => ({
                      value,
                      label: words.fields[value],
                      lead: <Mark bare {...fieldKinds[value]} />,
                    })),
                  ]}
                />
              </Field>
              <Field label={words.lead}>
                <Combobox
                  value={lead}
                  onChange={(value) => setQuery({ lead: value })}
                  options={leadOptions}
                  placeholder={text.form.leadPlaceholder}
                  empty={text.palette.empty}
                  openLabel={text.frame.open}
                />
              </Field>
            </>
          ),
        }}
        counts={
          show === "failed"
            ? undefined
            : {
                label: words.title,
                chosen: state,
                onChoose: (key) => setQuery({ state: key }),
                counts: states.map((key) => ({
                  key,
                  label: words.states[key],
                  tone: experimentTones[key],
                  value: show ? null : found.filter((one) => one.state === key).length,
                })),
              }
        }
      >
        {show === "failed" && (
          <Failed
            title={words.failed}
            what={words.failedWhat}
            retry={{ label: text.retry, onRetry: () => setQuery({ show: null }) }}
          />
        )}
        {show === "loading" && <Loading label={words.title} rows={12} />}
        {!show && rows.length === 0 && (
          <NoMatch
            icon={SearchX}
            title={words.noMatch}
            what={words.noMatchWhat}
            clear={{ label: text.clear, onClear: clear }}
          />
        )}
        {!show && rows.length > 0 && (
          <Table
            label={words.title}
            rows={rows}
            rowId={(one) => one.id}
            columns={columns}
            open={(one) => `/experiments/${one.id}`}
            chosen={{
              ids: chosen,
              onChange: setChosen,
              allLabel: text.all,
              label: (one) => one.name,
            }}
          />
        )}
        <BulkBar
          count={chosen.length}
          words={words.selected}
          clearLabel={text.clear}
          onClear={() => setChosen([])}
        >
          <Button
            kind="quiet"
            icon={Pause}
            onClick={() => {
              for (const id of chosen) actions.setExperiment(id, "paused");
              setChosen([]);
              toast(words.paused);
            }}
          >
            {words.pause}
          </Button>
          <Button kind="quiet" icon={Trash2} onClick={() => setRemoving(true)}>
            {words.remove}
          </Button>
        </BulkBar>
      </ListPage>
      <Confirm
        open={removing}
        onClose={() => setRemoving(false)}
        title={words.removeTitle}
        what={words.removeWhat}
        confirm={words.remove}
        cancel={text.cancel}
        onConfirm={() => {
          const undo = actions.removeExperiments(chosen);
          setChosen([]);
          toast(words.removed, { undo: { label: text.undo, onUndo: undo } });
        }}
      />
    </>
  );
}

export function ExperimentPage({ id }: { id: string }) {
  const experiment = experimentOf(id, useExperiments());
  const [range, setRange] = useState<Range>("24h");
  const [removing, setRemoving] = useState(false);
  if (!experiment) return null;
  const kind = fieldKinds[experiment.field];
  const hours = hoursOf(experiment, 96, 30 * minute);
  const days = daysOf(experiment);
  const measure = measureOf(experiment);
  const day = seriesOf(experiment, "24h");
  const shown = seriesOf(experiment, range);
  const first = (day.series[0]?.values ?? []).filter((value): value is number => value !== null);
  const instruments = instrumentsOf(experiment);
  const latest = first[first.length - 1];
  const weakest = Math.min(...instruments.map((one) => one.battery ?? 100));
  const isPaused = experiment.state === "paused";
  const write = (value: number) => format.number(value, measure.digits);
  const firstLabel = measure.courses[0]?.label;
  const lastReading =
    experiment.state === "recording" || experiment.state === "gaps"
      ? now - 4 * minute
      : experiment.since;

  return (
    <>
      <ObjectPage
        back={{ to: lastAddress("/experiments"), label: words.title }}
        mark={<Mark {...kind} size="large" />}
        name={experiment.name}
        state={<ExperimentState_ experiment={experiment} />}
        code={<Copy value={experiment.code} label={text.frame.copy} copied={text.frame.copied} />}
        actions={
          <>
            <Button
              icon={isPaused ? Play : Pause}
              onClick={() => {
                actions.setExperiment(id, isPaused ? "recording" : "paused");
                toast(isPaused ? words.resumed : words.paused);
              }}
            >
              {isPaused ? words.resume : words.pause}
            </Button>
            <Button icon={Pencil}>{words.edit}</Button>
            <Menu
              trigger={<IconButton edged label={text.more} icon={Ellipsis} />}
              entries={[
                {
                  label: words.export,
                  icon: Download,
                  onChoose: () => toast(words.export, { tone: "info" }),
                },
                "line",
                {
                  label: words.remove,
                  icon: Trash2,
                  danger: true,
                  onChoose: () => setRemoving(true),
                },
              ]}
            />
          </>
        }
        facts={[
          { label: words.field, value: words.fields[experiment.field] },
          { label: words.place, value: experiment.place },
          { label: words.lead, value: <Person name={personOf(experiment.lead).name} /> },
          { label: words.columns.every, value: everyWords(experiment.every) },
          { label: words.started, value: format.longDate(experiment.started) },
        ]}
      >
        {experiment.reason && (
          <Callout
            tone={
              experiment.state === "stopped"
                ? "danger"
                : experiment.state === "gaps"
                  ? "warning"
                  : "info"
            }
          >
            {experiment.reason}
          </Callout>
        )}
        <Panel flush>
          <PanelRow
            title={words.lastHours}
            note={
              experiment.started >= now
                ? words.noReadings
                : `${words.lastReading} ${format.relative(lastReading)}`
            }
          >
            <Heartbeat
              large
              beats={beatsOf(hours, hourWords)}
              label={summary(words.lastHours, hours)}
              ends={[format.dateTime(now - 48 * hour), format.time(now)]}
            />
          </PanelRow>
          <PanelRow title={words.lastDays} note={percent(completeOf(days))}>
            <Heartbeat
              large
              beats={beatsOf(days, (span) => format.weekday(span.from))}
              label={summary(words.lastDays, days)}
              ends={[format.longDate(days[0]?.from ?? now), format.longDate(now)]}
            />
          </PanelRow>
          <Figures
            figures={[
              {
                label: words.figures.latest,
                value: latest === undefined || experiment.state === "stopped" ? "–" : write(latest),
                unit: measure.unit,
                note: firstLabel,
              },
              {
                label: words.figures.low,
                value: first.length ? write(Math.min(...first)) : "–",
                unit: measure.unit,
                note: text.ranges["24h"],
              },
              {
                label: words.figures.high,
                value: first.length ? write(Math.max(...first)) : "–",
                unit: measure.unit,
                note: text.ranges["24h"],
              },
              {
                label: words.figures.complete,
                value: percent(completeOf(hours.slice(-48))),
                note: text.ranges["24h"],
              },
              {
                label: words.figures.complete,
                value: percent(completeOf(days.slice(-30))),
                note: text.ranges["30d"],
              },
              {
                label: words.figures.battery,
                value: `${weakest}%`,
                note: instruments.find((one) => one.battery === weakest)?.name,
                tone: weakest < 20 ? "danger" : undefined,
              },
            ]}
          />
        </Panel>
        <Panel
          title={measure.title}
          note={measure.unit}
          actions={
            <SegmentedControl
              small
              label={text.range}
              value={range}
              onChange={(value) => setRange(value as Range)}
              options={ranges.map((value) => ({ value, label: text.ranges[value] }))}
            />
          }
        >
          <LineChart
            key={range}
            label={`${measure.title}, ${text.ranges[range]}`}
            times={shown.times}
            series={shown.series}
            gaps={shown.gaps}
            gapLabel={words.gap}
            none={words.noReadings}
            height={248}
            write={write}
            writeTime={format.dateTime}
            writeTick={(time) => (range === "24h" ? format.time(time) : format.date(time))}
          />
        </Panel>
        <div className="ledger-split">
          <Panel title={words.instruments} flush>
            <Table
              label={words.instruments}
              rows={instruments}
              rowId={(one) => one.name}
              columns={[
                {
                  key: "name",
                  label: words.instrument,
                  cell: (one) => (
                    <Name
                      name={one.name}
                      state={
                        one.state === "recording" ? undefined : (
                          <State
                            tone={experimentTones[one.state]}
                            label={words.states[one.state]}
                          />
                        )
                      }
                    />
                  ),
                },
                {
                  key: "value",
                  label: words.value,
                  align: "end",
                  phone: "beside",
                  cell: (one) => one.value,
                },
                {
                  key: "battery",
                  label: words.battery,
                  align: "end",
                  phone: "beside",
                  cell: (one) => (
                    <span className={(one.battery ?? 100) < 20 ? "ledger-low" : undefined}>
                      {one.battery}%
                    </span>
                  ),
                },
              ]}
            />
          </Panel>
          <Panel title={words.history}>
            <Timeline
              entries={notesOf(experiment).map((note) => ({
                id: note.at,
                time: format.moment(note.at),
                what: note.what,
                detail: note.detail,
                who: note.who ? personOf(note.who).name : undefined,
                tone: note.state && experimentTones[note.state],
              }))}
            />
          </Panel>
        </div>
      </ObjectPage>
      <Confirm
        open={removing}
        onClose={() => setRemoving(false)}
        title={words.removeTitle}
        what={words.removeWhat}
        confirm={words.remove}
        cancel={text.cancel}
        onConfirm={() => {
          const undo = actions.removeExperiments([id]);
          navigate("/experiments");
          toast(words.removed, {
            undo: {
              label: text.undo,
              onUndo: () => {
                undo();
                go(`/experiments/${id}`);
              },
            },
          });
        }}
      />
    </>
  );
}

/** The mark for a page whose object is gone. */
export const GoneIcon = FlaskConicalOff;
