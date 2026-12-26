import { conditions, format, hour, now, text, weather, windowOf } from "@openlinkos/livery-example";
import { Callout } from "../components/callout";
import { LineChart } from "../components/charts";
import { Figures } from "../components/number";
import { Plane, Planes } from "../components/plane";
import { Silhouette } from "../components/silhouette";
import { Poster, SinglePage } from "../recipes/single-page";
import { windowWords } from "./flights";
import { windColumns } from "./kinds";

const words = text.weather;
const places = ["Fulmar Station", "Borehole camp", "Cape Ansgar", "Plateau weather station"];

export function Weather() {
  const shared = {
    times: weather.times,
    height: 190,
    write: (value: number) => format.number(value),
    moment: format.dateTime,
    tick: format.time,
    now: { at: now, label: words.forecast },
  };
  return (
    <SinglePage title={words.title} end={`${words.source}, ${format.relative(conditions.at)}`}>
      {conditions.gusts > 35 && <Callout tone="warning" title={words.outingsWhat} />}
      <Planes>
        <Plane span={7} ground="evidence">
          <Poster
            name={words.temperature}
            unit="°C"
            with={`${words.felt} ${format.number(conditions.felt)} °C`}
          >
            {format.number(conditions.temperature, 1)}
          </Poster>
        </Plane>
        <Plane span={5} ground="evidence-2">
          <Poster
            name={words.wind}
            unit="kn"
            with={`${words.gusts} ${conditions.gusts} kn, ${conditions.from}`}
          >
            {`${conditions.wind}`}
          </Poster>
        </Plane>
        <Plane span={6} ground="case">
          <LineChart
            {...shared}
            label={words.course}
            unit="°C"
            series={[{ key: "temperature", label: words.temperature, values: weather.temperature }]}
          />
        </Plane>
        <Plane span={6} ground="waiting">
          <LineChart
            {...shared}
            label={words.windCourse}
            unit="kn"
            limit={{ value: 25, label: text.settings.station.windLimit }}
            series={[{ key: "wind", label: words.wind, values: weather.wind }]}
          />
        </Plane>
      </Planes>
      <Figures
        figures={[
          {
            name: words.visibility,
            value: format.number(conditions.visibility, 1),
            unit: "km",
          },
          {
            name: words.pressure,
            value: `${conditions.pressure}`,
            unit: "hPa",
            with: `+${format.number(conditions.change, 1)} ${words.rise}`,
          },
        ]}
      />
      <Planes>
        {places.map((place, index) => {
          const spans = windowOf(place);
          return (
            <Plane
              key={place}
              span={3}
              ground={index % 2 ? "evidence" : "case"}
              title={place}
              with={text.flights.windows[spans[0]?.window ?? "open"]}
            >
              <Silhouette
                height={72}
                limit={25 / 40}
                columns={windColumns(spans)}
                label={windowWords(place, spans)}
              />
              <p className="station-ends">
                <span>{format.time(now)}</span>
                <span>{format.dateTime(now + 48 * hour)}</span>
              </p>
            </Plane>
          );
        })}
      </Planes>
    </SinglePage>
  );
}
