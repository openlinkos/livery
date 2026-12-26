import {
  actions,
  cargoOf,
  conditions,
  type Flight,
  type FlightState,
  flightOf,
  format,
  hour,
  lastAddress,
  now,
  personOf,
  setQuery,
  text,
  useAddress,
  useFlights,
  useQueryOf,
  type WindowSpan,
  windowOf,
} from "@openlinkos/livery-example";
import { DotsThreeOutlineIcon, FileTextIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button, IconButton } from "../components/button";
import { Empty } from "../components/empty";
import { Search } from "../components/field";
import { Turn } from "../components/foot";
import { Lines } from "../components/lines";
import { type Column, inOrder, Large, List, Queue, RowName } from "../components/list";
import { Menu } from "../components/menu";
import { Meter } from "../components/meter";
import { Figures } from "../components/number";
import { People, Person } from "../components/person";
import { Plane, Planes } from "../components/plane";
import { Silhouette } from "../components/silhouette";
import { Tabs } from "../components/tabs";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { MatterPage } from "../recipes/matter-page";
import { NoMatch } from "../recipes/states";
import { craftSigns, groupOf, flightGroups as groups, windColumns } from "./kinds";

const words = text.flights;
const isOver = (one: Flight) => one.state === "landed" || one.state === "cancelled";
const addressOf = (one: Flight) => `/flights/${one.id}`;
const stateOf = (one: Flight): string => one.state;

/** How many of the hours can be used, in words. */
export const windowWords = (place: string, spans: WindowSpan[]) =>
  `${place}: ${spans.filter((span) => span.window === "closed").length} h ${words.windows.closed.toLowerCase()}, ${spans.filter((span) => span.window === "marginal").length} h ${words.windows.marginal.toLowerCase()}`;

const columns: Column<Flight>[] = [
  {
    key: "flight",
    label: words.columns.flight,
    sort: (one) => one.id,
    cell: (one) => (
      <RowName
        to={addressOf(one)}
        with={words.craft[one.craft]}
        note={one.reason && one.state === "holding" ? one.reason : `${one.from} – ${one.to}`}
      >
        {one.id}
      </RowName>
    ),
  },
  {
    key: "window",
    label: words.columns.window,
    width: "22%",
    from: "medium",
    phone: "no",
    cell: (one) => {
      if (isOver(one)) return null;
      const spans = windowOf(one.from, 36);
      return <Silhouette columns={windColumns(spans)} label={windowWords(one.from, spans)} />;
    },
  },
  {
    key: "people",
    label: words.columns.people,
    width: "150px",
    from: "medium",
    sort: (one) => one.people.length,
    cell: (one) => <People names={one.people.map((id) => personOf(id).name)} most={3} />,
  },
  {
    key: "cargo",
    label: words.columns.cargo,
    width: "210px",
    end: true,
    from: "wide",
    sort: (one) => one.cargo,
    cell: (one) => (
      <span className="station-amount">
        <Meter
          value={one.cargo / one.limit}
          label={words.columns.cargo}
          words={`${format.number(one.cargo)} ${words.of} ${format.number(one.limit)} kg`}
          tone={one.cargo / one.limit > 0.97 ? "warning" : undefined}
        />
        {format.number(one.cargo)} kg
      </span>
    ),
  },
  {
    key: "departs",
    label: words.columns.departs,
    width: "176px",
    end: true,
    phone: "end",
    sort: (one) => one.departs,
    cell: (one) => (
      <span className="station-time">
        <small>{format.date(one.departs)}</small>
        <Large>{format.time(one.departs)}</Large>
      </span>
    ),
  },
];

export function Flights() {
  const flights = useFlights();
  const { path } = useAddress();
  const query = useQueryOf("/flights");
  const inside = path === "/flights" ? "" : path.slice("/flights/".length);
  const typed = query.get("q") ?? "";
  const state = query.get("state") as FlightState | null;
  const found = flights.filter((one) =>
    [one.id, one.from, one.to, words.craft[one.craft]]
      .join(" ")
      .toLowerCase()
      .includes(typed.trim().toLowerCase()),
  );
  const open = inside ? (flights.find((one) => one.id === inside) ?? flightOf(inside)) : undefined;
  return (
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
      answers={<Button kind="main">{words.add}</Button>}
      queue={
        <Queue
          label={words.title}
          rows={found}
          rowId={(one) => one.id}
          groups={groups}
          groupOf={stateOf}
          to={addressOf}
          current={inside}
          name={(one) => one.id}
          brief={(one) => `${one.to}, ${format.moment(one.departs)}`}
        />
      }
      open={
        open && (
          <FlightPage
            key={open.id}
            flight={open}
            order={inOrder(found, groups, stateOf).map(addressOf)}
          />
        )
      }
    >
      {found.length > 0 ? (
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
        />
      ) : (
        <NoMatch
          title={text.palette.empty}
          clear={text.clear}
          onClear={() => setQuery({ q: null, state: null })}
        >
          {words.search}
        </NoMatch>
      )}
    </ListPage>
  );
}

function FlightPage({ flight, order }: { flight: Flight; order: string[] }) {
  const [tab, setTab] = useState("people");
  const group = groupOf(groups, flight.state);
  const here = windowOf(flight.from);
  const there = windowOf(flight.to);
  const cargo = cargoOf(flight);
  const waits = flight.state === "holding" || flight.state === "planned";
  return (
    <MatterPage
      back={{ to: lastAddress("/flights"), label: words.title }}
      tone={group.tone}
      state={group.label}
      since={
        isOver(flight)
          ? format.relative(flight.departs)
          : `${words.columns.departs.toLowerCase()} ${format.relative(flight.departs)}`
      }
      name={`${flight.id} to ${flight.to}`}
      reason={flight.state === "holding" ? flight.reason : undefined}
      facts={[
        { name: words.columns.departs, value: format.moment(flight.departs) },
        {
          name: words.craft[flight.craft],
          value: `${flight.seats} ${words.seats}, ${format.number(flight.limit)} kg`,
        },
        { name: words.pilot, value: personOf(flight.pilot).name },
      ]}
      turn={
        <Turn
          order={order}
          current={addressOf(flight)}
          previousLabel={text.frame.previous}
          nextLabel={text.frame.next}
          of={words.of}
        />
      }
      answers={
        <>
          <Menu
            trigger={<IconButton label={text.more} icon={DotsThreeOutlineIcon} />}
            groups={[
              [
                {
                  label: words.cancel,
                  danger: true,
                  disabled: isOver(flight),
                  onChoose: () => actions.setFlight(flight.id, "cancelled"),
                },
              ],
            ]}
          />
          <Button>{words.edit}</Button>
          {waits && (
            <Button
              kind="main"
              onClick={() => {
                actions.setFlight(flight.id, "ready");
                toast(words.cleared, {
                  undo: {
                    label: text.undo,
                    onUndo: () => actions.setFlight(flight.id, flight.state),
                  },
                });
              }}
            >
              {words.depart}
            </Button>
          )}
          {flight.state === "ready" && (
            <Button
              kind="main"
              onClick={() => {
                actions.setFlight(flight.id, "holding");
                toast(words.held);
              }}
            >
              {words.hold}
            </Button>
          )}
        </>
      }
    >
      <Figures
        figures={[
          {
            name: words.figures.departs,
            value: format.time(flight.departs),
            with: format.weekday(flight.departs),
          },
          { name: words.figures.length, value: format.duration(flight.length) },
          {
            name: words.figures.people,
            value: `${flight.people.length}`,
            with: `${words.of} ${flight.seats}`,
          },
          {
            name: words.figures.cargo,
            value: format.number(flight.cargo),
            unit: "kg",
            with: `${words.of} ${format.number(flight.limit)}`,
          },
          {
            name: words.figures.wind,
            value: `${conditions.wind}`,
            unit: "kn",
            with: `${text.weather.gusts} ${conditions.gusts}`,
          },
          {
            name: words.figures.visibility,
            value: format.number(conditions.visibility, 1),
            unit: "km",
          },
        ]}
      />
      {!isOver(flight) && (
        <Planes>
          {[
            { place: flight.from, spans: here, ground: "case" as const },
            { place: flight.to, spans: there, ground: "waiting" as const },
          ].map(({ place, spans, ground }) => (
            <Plane
              key={place}
              span={6}
              ground={ground}
              title={place}
              with={`${text.weather.wind.toLowerCase()}, ${words.next48.toLowerCase()}`}
            >
              <Silhouette
                height={92}
                limit={25 / 40}
                columns={windColumns(spans)}
                label={windowWords(place, spans)}
              />
              <p className="station-ends">
                <span>{format.time(spans[0]?.from ?? now)}</span>
                <span>{words.windows[spans[0]?.window ?? "open"]}</span>
                <span>{format.dateTime(now + 48 * hour)}</span>
              </p>
            </Plane>
          ))}
        </Planes>
      )}
      <Tabs
        label={flight.id}
        value={tab}
        onChange={setTab}
        tabs={[
          {
            value: "people",
            label: words.tabs.people,
            count: flight.people.length,
            content: (
              <Lines
                label={words.tabs.people}
                columns={[text.team.columns.name, text.team.columns.team, text.team.facts.call]}
                rows={flight.people.map(personOf).map((one) => ({
                  key: one.id,
                  name: one.name,
                  note: one.role,
                  lead: <Person short name={one.name} />,
                  cells: [one.team, one.callSign],
                }))}
              />
            ),
          },
          {
            value: "cargo",
            label: words.tabs.cargo,
            count: cargo.length,
            content:
              cargo.length > 0 ? (
                <Lines
                  label={words.tabs.cargo}
                  columns={[
                    words.cargoColumns.what,
                    words.cargoColumns.owner,
                    words.cargoColumns.weight,
                  ]}
                  rows={cargo.map((one) => ({
                    key: one.id,
                    name: one.what,
                    note: one.id,
                    cells: [personOf(one.owner).name, `${format.number(one.weight)} kg`],
                  }))}
                />
              ) : (
                <Empty icon={craftSigns[flight.craft]} title={words.noCargo} />
              ),
          },
          {
            value: "papers",
            label: words.tabs.papers,
            count: 0,
            content: (
              <Empty
                icon={FileTextIcon}
                title={words.noPapers}
                action={<Button>{words.addPaper}</Button>}
              />
            ),
          },
        ]}
      />
    </MatterPage>
  );
}
