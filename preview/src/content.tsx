import * as station from "@openlinkos/livery-example";
import type { ReactNode } from "react";
import readme from "../../example/README.md?raw";
import { capabilities } from "../../spec/capabilities.json";
import recipes from "../../spec/recipes.md?raw";
import { codesIn, isAt, questionsOf, rowsIn, under } from "./documents.ts";
import "./content.css";

/**
 * A page of the example application that a style has not drawn yet. It shows what the page is made from: the
 * questions that its recipe answers, the data, the words, and what the tests do there. A style that is finished
 * does not use it, and `pnpm progress` counts the pages that still do.
 */
export function NotDrawn() {
  const { path, address } = station.useAddress();
  const row = rowsIn(under(readme, "Pages")).find(([cell = ""]) =>
    codesIn(cell).some((one) => isAt(one, path)),
  );
  const [, recipeCell = "", data = "", more = "", actions = "", words = ""] = row ?? [];
  const screen = station.screens.find((one) => one.address === address);
  const recipe = screen?.recipe ?? codesIn(recipeCell).at(-1) ?? "empty";
  const page = station.pageAt(path);
  const record = recordAt(path);
  const tried = capabilities.filter((one) => one.at.some((at) => at.split("?")[0] === path));
  return (
    <div className="not-drawn" data-not-drawn={recipe}>
      <p>
        {station.screens.map((one) => (
          <span key={one.id}>
            <To address={one.address}>{one.title}</To>{" "}
          </span>
        ))}
      </p>
      <h1>{row ? (record ?? page?.label ?? screen?.title ?? path) : station.text.missing.title}</h1>
      <p>
        No page is drawn at <code>{address}</code> yet. Its recipe is <code>{recipe}</code>.
      </p>
      <h2>What the page has to answer</h2>
      <ul>
        {questionsOf(recipes, recipe).map((one) => (
          <li key={one}>
            <Marked text={one} />
          </li>
        ))}
      </ul>
      {tried.length > 0 && (
        <>
          <h2>What people do here, and how it is tested</h2>
          <dl>
            {tried.map((one) => (
              <div key={one.id}>
                <dt>
                  <code>{one.id}</code> {one.required ? "" : "(optional) "}
                  {one.what}
                </dt>
                <dd>
                  <Marked text={one.tested} />
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <h2>The data</h2>
      {codesIn(data).map((name) => (
        <Data key={`${path} ${name}`} name={name} />
      ))}
      <More names={codesIn(more)} />
      {codesIn(actions).length > 0 && (
        <>
          <h2>What can be done</h2>
          <p>
            {codesIn(actions).map((name) => (
              <span key={name}>
                <code>{name in station.actions ? `actions.${name}` : name}</code>{" "}
              </span>
            ))}
          </p>
        </>
      )}
      <h2>The words</h2>
      {codesIn(words).map((name) => (
        <section key={name}>
          <h3>
            <code>{name}</code>
          </h3>
          <Shown value={station.text[name.replace("text.", "") as keyof typeof station.text]} />
        </section>
      ))}
    </div>
  );
}

/** What a record is called, so that the frame can be tried before the page of the record is drawn. */
function recordAt(path: string): string | undefined {
  const { experiments, flights, stock, orders, people, parties } = station;
  const id = path.split("/")[2];
  const one = [...experiments, ...flights, ...stock, ...orders, ...people, ...parties].find(
    (each) => each.id === id,
  );
  if (!one) return undefined;
  return "name" in one ? one.name : "what" in one ? one.what : one.id;
}

function To({ address, children }: { address: string; children: ReactNode }) {
  return (
    <a
      href={station.href(address)}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        station.go(address);
      }}
    >
      {children}
    </a>
  );
}

const Marked = ({ text }: { text: string }) =>
  text.split("`").map((part, at) => (at % 2 ? <code key={`${at}${part}`}>{part}</code> : part));

/** What a name in the column "The data" stands for. A hook is called in a component of its own. */
function Data({ name }: { name: string }) {
  const { path } = station.useAddress();
  const id = path.split("/")[2];
  const held = (station as unknown as Record<string, unknown>)[name];
  const settings = path.endsWith("/notices") ? "notices" : "station";
  const [said, value] =
    name === "useSettings"
      ? [`useSettings("${settings}")`, station.useSettings(settings)]
      : name === "useFormAt"
        ? [`useFormAt("${path}")`, station.useFormAt(path)]
        : name === "coursesOf"
          ? [
              'coursesOf("24h", text.overview.parts)',
              station.coursesOf("24h", station.text.overview.parts),
            ]
          : name === "windowOf"
            ? ['windowOf("Fulmar Station")', station.windowOf("Fulmar Station")]
            : typeof held === "function"
              ? [`${name}()`, (held as () => unknown)()]
              : [name, held];
  const one = id && Array.isArray(value) ? value.find((each) => each.id === id) : undefined;
  return (
    <section>
      <h3>
        <code>{said}</code>
        {one && ` The one with the id ${id}:`}
      </h3>
      <Shown value={one ?? value} />
    </section>
  );
}

type Experiment = station.Experiment;
/** What each function of the column "More about one of them" is called with, and what it says. */
const told: Record<string, [said: string, (path: string) => unknown]> = {
  hoursOf: ["hoursOf(experiment)", (path) => station.hoursOf(experimentAt(path))],
  daysOf: ["daysOf(experiment)", (path) => station.daysOf(experimentAt(path))],
  completeOf: [
    "completeOf(hoursOf(experiment))",
    (path) => station.completeOf(station.hoursOf(experimentAt(path))),
  ],
  measureOf: ["measureOf(experiment)", (path) => station.measureOf(experimentAt(path))],
  seriesOf: ['seriesOf(experiment, "24h")', (path) => station.seriesOf(experimentAt(path), "24h")],
  instrumentsOf: ["instrumentsOf(experiment)", (path) => station.instrumentsOf(experimentAt(path))],
  notesOf: ["notesOf(experiment)", (path) => station.notesOf(experimentAt(path))],
  personOf: ['personOf("nyberg")', () => station.personOf("nyberg")],
  windowOf: ["windowOf(flight.to)", (path) => station.windowOf(flightAt(path).to)],
  cargoOf: ["cargoOf(flight)", (path) => station.cargoOf(flightAt(path))],
  stockStateOf: ["stockStateOf(item)", (path) => station.stockStateOf(itemAt(path))],
  lastsOf: ["lastsOf(item)", (path) => station.lastsOf(itemAt(path))],
};
const among = <One extends { id: string }>(all: One[], path: string) =>
  all.find((one) => one.id === path.split("/")[2]) ?? (all[0] as One);
const experimentAt = (path: string): Experiment => among(station.experiments, path);
const flightAt = (path: string) => among(station.flights, path);
const itemAt = (path: string) => among(station.stock, path);

function More({ names }: { names: string[] }) {
  const { path } = station.useAddress();
  const shown = names.filter((name) => told[name]);
  if (shown.length === 0) return null;
  return (
    <>
      <h2>More about one of them</h2>
      {shown.map((name) => (
        <section key={name}>
          <h3>
            <code>{told[name]?.[0]}</code>
          </h3>
          <Shown value={told[name]?.[1](path)} />
        </section>
      ))}
    </>
  );
}

const most = 24;
/** Any value: things of one kind as a table, one thing as names and values, and the rest as it is written. */
function Shown({ value }: { value: unknown }): ReactNode {
  if (typeof value === "function") return <i>a function</i>;
  if (typeof value === "number")
    return value > 1e12 ? `${value} (${station.format.dateTime(value)})` : `${value}`;
  if (value === null || typeof value !== "object") return String(value);
  if (Array.isArray(value)) {
    const shown = value.slice(0, most);
    const rest = value.length > most && <p>and {value.length - most} more</p>;
    if (!shown.every((one) => one && typeof one === "object" && !Array.isArray(one)))
      return (
        <>
          {shown.map((one, at) => (
            <span key={`${at}${one}`}>
              {at > 0 && ", "}
              <Shown value={one} />
            </span>
          ))}
          {rest}
        </>
      );
    const names = [...new Set(shown.flatMap((one) => Object.keys(one)))];
    return (
      <div className="not-drawn-wide">
        <table>
          <thead>
            <tr>
              {names.map((name) => (
                <th key={name}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((one, at) => (
              <tr key={one.id ?? at}>
                {names.map((name) => (
                  <td key={name}>{name in one && <Shown value={one[name]} />}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rest}
      </div>
    );
  }
  return (
    <table>
      <tbody>
        {Object.entries(value).map(([name, one]) => (
          <tr key={name}>
            <th>{name}</th>
            <td>
              <Shown value={one} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
