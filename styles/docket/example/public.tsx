import {
  conditions,
  day,
  daylight,
  format,
  hoursOf,
  now,
  text,
  useExperiments,
  useFlights,
  usePeople,
} from "@openlinkos/livery-example";
import { useState } from "react";
import { Button } from "../components/button";
import { Dialog } from "../components/dialog";
import { Facts } from "../components/facts";
import { Lines } from "../components/lines";
import { Mark } from "../components/mark";
import { Silhouette } from "../components/silhouette";
import { OutsideLink, PublicFigures, PublicPage, PublicPart } from "../recipes/public-page";
import { Horizon } from "./brand";
import { fieldSigns, readingColumns } from "./kinds";

const words = text.public;
const today = Math.floor((now - Date.UTC(2026, 0, 1)) / day);
const hours = (value: number) => (value === 24 ? words.allDay : format.number(value, 1));
const withUnit = (value: number) => (value === 24 ? words.allDay : `${format.number(value, 1)} h`);
const months = Array.from({ length: 12 }, (_, month) => Date.UTC(2026, month, 1));

export function Public() {
  const [experiments, flights, people] = [useExperiments(), useFlights(), usePeople()];
  const [reading, setReading] = useState(false);
  const next = flights
    .filter((one) => one.departs > now && one.state !== "cancelled")
    .sort((one, other) => one.departs - other.departs)[0];
  return (
    <PublicPage
      name={words.title}
      picture={<Horizon />}
      lead={words.lead}
      parts={Object.entries(words.parts).map(([id, label]) => ({ id, label }))}
      partsLabel={words.title}
      door={<Button to="/sign-in">{words.signIn}</Button>}
      foot={words.foot}
    >
      <PublicPart
        id="now"
        ground="evidence"
        title={words.now}
        note={`${words.nowAt} ${format.time(conditions.at)}, ${format.longDate(conditions.at)}`}
      >
        <PublicFigures
          figures={[
            {
              name: words.figures.temperature,
              value: format.number(conditions.temperature),
              unit: "°C",
            },
            {
              name: words.figures.wind,
              value: `${conditions.wind}`,
              unit: "kn",
              with: conditions.from,
            },
            { name: words.figures.light, value: hours(daylight[today]?.hours ?? 0) },
            {
              name: words.figures.people,
              value: `${people.filter((one) => one.whereabouts === "station").length}`,
              with: `${text.flights.of} ${people.length}`,
            },
            {
              name: words.figures.flight,
              value: next ? format.time(next.departs) : "–",
              with: next?.to,
            },
          ]}
        />
      </PublicPart>
      <PublicPart id="year" title={words.year} note={words.yearWhat}>
        <div className="station-year">
          <Silhouette
            height={260}
            columns={daylight.map((one) => ({
              share: one.hours / 24,
              words: `${format.date(one.day)}: ${withUnit(one.hours)}`,
            }))}
            label={`${words.year}. ${words.yearWhat}`}
          />
          <p>
            {months.map((month) => (
              <span key={month}>
                {new Date(month).toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}
              </span>
            ))}
          </p>
        </div>
      </PublicPart>
      <PublicPart id="science" ground="evidence" title={words.science} note={words.scienceWhat}>
        <Lines
          label={words.science}
          columns={[
            text.experiments.columns.name,
            text.experiments.columns.hours,
            text.experiments.started,
          ]}
          rows={[...experiments]
            .sort((one, other) => one.started - other.started)
            .slice(0, 9)
            .map((one) => ({
              key: one.id,
              name: one.name,
              note: `${text.experiments.fields[one.field]}, ${one.place}`,
              lead: <Mark icon={fieldSigns[one.field]} />,
              cells: [
                <Silhouette
                  key="hours"
                  height={26}
                  columns={readingColumns(hoursOf(one))}
                  label={text.experiments.lastHours}
                />,
                `${new Date(one.started).getUTCFullYear()}`,
              ],
            }))}
        />
      </PublicPart>
      <PublicPart id="life" title={words.life}>
        <dl className="station-life">
          {words.lifeFacts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </PublicPart>
      <PublicPart id="apply" ground="waiting" title={words.apply} note={words.applyWhat}>
        <div className="station-apply">
          <p>{words.applyBy}</p>
          <Button kind="main" onClick={() => setReading(true)}>
            {words.applyAction}
          </Button>
        </div>
        <Dialog
          open={reading}
          onClose={() => setReading(false)}
          title={words.notice.title}
          closeLabel={text.close}
        >
          <Facts stacked facts={words.notice.facts.map(([name, value]) => ({ name, value }))} />
        </Dialog>
      </PublicPart>
      <PublicPart id="contact" ground="evidence" title={words.contact}>
        <Facts
          facts={words.contactFacts.map(([name, value]) => ({
            name,
            value: value.includes("@") ? (
              <OutsideLink href={`mailto:${value}`}>{value}</OutsideLink>
            ) : (
              value
            ),
          }))}
        />
      </PublicPart>
    </PublicPage>
  );
}
