import { conditions, format, now, text, weather, windowOf } from "@openlinkos/livery-example";
import { LineChart } from "../components/charts";
import { Heartbeat } from "../components/heartbeat";
import { Figures } from "../components/numbers";
import { Callout, Panel, PanelRow } from "../components/record";
import { State } from "../components/state";
import { SinglePage } from "../recipes/single-page";
import { windowBeatsOf, windowSummary } from "./flights";

const words = text.weather;
const places = ["Fulmar Station", "Borehole camp", "Cape Ansgar", "Plateau weather station"];

export function Weather() {
  const write = (value: number) => format.number(value);
  const shared = {
    times: weather.times,
    expectedFrom: now,
    height: 210,
    writeTime: format.dateTime,
    writeTick: format.time,
  };
  return (
    <SinglePage
      title={words.title}
      state={
        <State tone="success" live label={`${words.source}, ${format.relative(conditions.at)}`} />
      }
    >
      {conditions.gusts > 35 && <Callout tone="warning">{words.outingsWhat}</Callout>}
      <Panel flush>
        <Figures
          figures={[
            {
              label: words.temperature,
              value: format.number(conditions.temperature, 1),
              unit: "°C",
              note: `${words.felt} ${format.number(conditions.felt)} °C`,
            },
            { label: words.wind, value: conditions.wind, unit: "kn", note: conditions.from },
            {
              label: words.gusts,
              value: conditions.gusts,
              unit: "kn",
              tone: conditions.gusts > 35 ? "warning" : undefined,
            },
            { label: words.visibility, value: format.number(conditions.visibility, 1), unit: "km" },
            {
              label: words.pressure,
              value: conditions.pressure,
              unit: "hPa",
              note: `+${format.number(conditions.change, 1)} ${words.rise}`,
            },
          ]}
        />
      </Panel>
      <div className="ledger-split">
        <Panel title={words.course} note="°C">
          <LineChart
            {...shared}
            label={words.course}
            series={[{ key: "temperature", label: words.temperature, values: weather.temperature }]}
            write={write}
          />
        </Panel>
        <Panel title={words.windCourse} note="kn">
          <LineChart
            {...shared}
            label={words.windCourse}
            series={[{ key: "wind", label: words.wind, values: weather.wind }]}
            write={write}
          />
        </Panel>
      </div>
      <Panel title={text.flights.windowTitle} note={text.flights.next48} flush>
        {places.map((place) => {
          const spans = windowOf(place);
          return (
            <PanelRow
              key={place}
              title={place}
              note={text.flights.windows[spans[0]?.window ?? "open"]}
            >
              <Heartbeat large beats={windowBeatsOf(spans)} label={windowSummary(place, spans)} />
            </PanelRow>
          );
        })}
      </Panel>
    </SinglePage>
  );
}
