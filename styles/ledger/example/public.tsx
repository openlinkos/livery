import {
  conditions,
  day,
  daylight,
  type Experiment,
  format,
  hoursOf,
  now,
  text,
  useExperiments,
  useFlights,
  usePeople,
} from "@openlinkos/livery-example";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Band } from "../components/band";
import { Button, ButtonLink } from "../components/button";
import { Dialog } from "../components/dialog";
import { Heartbeat } from "../components/heartbeat";
import { Mark } from "../components/mark";
import { Figures } from "../components/numbers";
import { Facts } from "../components/record";
import { State } from "../components/state";
import { type Column, Name, Table } from "../components/table";
import { PublicPage, PublicPart } from "../recipes/public-page";
import { StationMark } from "./brand";
import { experimentTones, fieldKinds, readingBeats } from "./kinds";

const words = text.public;
const today = Math.floor((now - Date.UTC(2026, 0, 1)) / day);
const hours = (value: number) => (value === 24 ? words.allDay : `${format.number(value, 1)} h`);

const columns: Column<Experiment>[] = [
  {
    key: "name",
    label: text.experiments.columns.name,
    cell: (one) => (
      <Name
        name={one.name}
        mark={<Mark {...fieldKinds[one.field]} />}
        state={
          <State
            tone={experimentTones[one.state]}
            label={text.experiments.states[one.state]}
            dot={one.state === "recording"}
          />
        }
        note={`${text.experiments.fields[one.field]} · ${one.place}`}
      />
    ),
  },
  {
    key: "hours",
    label: text.experiments.columns.hours,
    width: "44%",
    from: "narrow",
    cell: (one) => (
      <Heartbeat
        label={`${one.name}, ${text.experiments.lastHours}`}
        beats={hoursOf(one).map((span) => ({
          id: span.from,
          tone: readingBeats[span.reading],
          words: `${format.dateTime(span.from)} · ${text.experiments.readings[span.reading]}`,
        }))}
      />
    ),
  },
  {
    key: "since",
    label: text.experiments.started,
    align: "end",
    phone: "beside",
    cell: (one) => new Date(one.started).getUTCFullYear(),
  },
];

export function Public() {
  const [experiments, people] = [useExperiments(), usePeople()];
  const [reading, setReading] = useState(false);
  const next = useFlights()
    .filter((one) => one.departs > now && one.state !== "cancelled")
    .sort((one, other) => one.departs - other.departs)[0];
  return (
    <PublicPage
      brand={{ name: words.title, mark: <StationMark /> }}
      parts={Object.entries(words.parts).map(([id, label]) => ({ id, label }))}
      action={<ButtonLink to="/sign-in">{words.signIn}</ButtonLink>}
      title={words.title}
      lead={words.lead}
      words={{ parts: words.title }}
      foot={words.foot}
    >
      <PublicPart
        id="now"
        wide
        title={words.now}
        what={`${words.nowAt} ${format.time(conditions.at)}, ${format.longDate(conditions.at)}`}
      >
        <Figures
          figures={[
            {
              label: words.figures.temperature,
              value: format.number(conditions.temperature, 1),
              unit: "°C",
            },
            {
              label: words.figures.wind,
              value: conditions.wind,
              unit: "kn",
              note: conditions.from,
            },
            { label: words.figures.light, value: hours(daylight[today]?.hours ?? 0) },
            {
              label: words.figures.people,
              value: people.filter((one) => one.whereabouts === "station").length,
              note: `${text.flights.of} ${people.length}`,
            },
            {
              label: words.figures.flight,
              value: next ? format.time(next.departs) : "–",
              note: next?.to,
            },
          ]}
        />
      </PublicPart>
      <PublicPart id="year" wide title={words.year} what={words.yearWhat}>
        <ul className="ledger-public-key">
          {(
            [
              ["day", 100],
              ["part", 50],
              ["night", 0],
            ] as const
          ).map(([key, share]) => (
            <li key={key} style={{ "--share": `${share}%` } as object}>
              {words.light[key]}
            </li>
          ))}
        </ul>
        <Band
          label={`${words.year}. ${words.yearWhat}`}
          bars={daylight.map((one) => ({
            id: one.day,
            share: one.hours / 24,
            words: `${format.date(one.day)} · ${hours(one.hours)}`,
          }))}
          ticks={Array.from({ length: 12 }, (_, month) => ({
            at: Math.round((Date.UTC(2026, month, 1) - Date.UTC(2026, 0, 1)) / day),
            label: new Date(Date.UTC(2026, month, 1)).toLocaleString("en-GB", {
              month: "short",
              timeZone: "UTC",
            }),
          }))}
          now={{ at: today, label: format.date(now) }}
        />
      </PublicPart>
      <PublicPart id="science" title={words.science} what={words.scienceWhat}>
        <Table
          label={words.science}
          rows={[...experiments].sort((one, other) => one.started - other.started).slice(0, 9)}
          rowId={(one) => one.id}
          columns={columns}
        />
      </PublicPart>
      <PublicPart id="life" title={words.life}>
        <Facts wide facts={words.lifeFacts.map(([label, value]) => ({ label, value }))} />
      </PublicPart>
      <PublicPart id="apply" title={words.apply}>
        <div className="ledger-public-text">
          <p>{words.applyWhat}</p>
          <p>{words.applyBy}</p>
          <Button kind="main" icon={ArrowRight} onClick={() => setReading(true)}>
            {words.applyAction}
          </Button>
          <Dialog
            wide
            open={reading}
            onClose={() => setReading(false)}
            title={words.notice.title}
            closeLabel={text.close}
          >
            <Facts wide facts={words.notice.facts.map(([label, value]) => ({ label, value }))} />
          </Dialog>
        </div>
      </PublicPart>
      <PublicPart id="contact" title={words.contact}>
        <Facts
          wide
          facts={words.contactFacts.map(([label, value]) => ({
            label,
            value: value.includes("@") ? <a href={`mailto:${value}`}>{value}</a> : value,
          }))}
        />
      </PublicPart>
    </PublicPage>
  );
}
