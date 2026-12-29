import {
  actions,
  cargoOf,
  conditions,
  type Flight,
  type FlightState,
  format,
  hour,
  now,
  personOf,
  text,
  useFlights,
  useOrders,
  usePapers,
  type WindowSpan,
  windowOf,
} from "@openlinkos/livery-example";
import { DotsThreeOutlineIcon, FileTextIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button, IconButton } from "../components/button";
import { Confirm } from "../components/dialog";
import { Empty } from "../components/empty";
import { Search } from "../components/field";
import { FileField } from "../components/file-field";
import { Turn, type TurnProps } from "../components/foot";
import { Lines } from "../components/lines";
import { type Column, Large, List, Queue, RowName, sortedBy } from "../components/list";
import { Mark } from "../components/mark";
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
import { NoRecord } from "./no-record";
import { RecordForm } from "./record-form";
import { useRows } from "./rows";

const words = text.flights;
const isOver = (one: Flight) => one.state === "landed" || one.state === "cancelled";
const addressOf = (one: Flight) => `/flights/${one.id}`;
const stateOf = (one: Flight): string => one.state;

/** How many of the hours can be used, in words. */
export const windowWords = (place: string, spans: WindowSpan[]) =>
  `${place}: ${(["closed", "marginal"] as const)
    .map(
      (window) =>
        `${format.hours(spans.filter((span) => span.window === window).length)} ${words.windows[window].toLowerCase()}`,
    )
    .join(", ")}`;

const columns: Column<Flight>[] = [
  {
    key: "flight",
    label: words.columns.flight,
    sort: (one) => one.id,
    cell: (one) => (
      <RowName
        to={addressOf(one)}
        mark={<Mark icon={craftSigns[one.craft]} label={words.craft[one.craft]} />}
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
    phone: "no",
    sort: (one) => one.people.length,
    cell: (one) => <People names={one.people.map((id) => personOf(id).name)} most={3} />,
  },
  {
    key: "cargo",
    label: words.columns.cargo,
    width: "210px",
    end: true,
    from: "wide",
    phone: "no",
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
    width: "200px",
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
  const rows = useRows({
    page: "/flights",
    label: words.title,
    all: useFlights(),
    columns,
    groups,
    groupOf: stateOf,
    words: (one) => `${one.id} ${one.from} ${one.to} ${words.craft[one.craft]}`,
    name: (one) => one.id,
    brief: (one) => `${one.to}, ${format.moment(one.departs)}`,
  });
  return (
    <ListPage
      title={words.title}
      find={<Search label={words.search} {...rows.find} />}
      answers={
        <Button kind="main" to="/flights/new">
          {words.add}
        </Button>
      }
      queue={<Queue {...rows.queue} />}
      open={
        rows.form ? (
          <RecordForm key={rows.form.key} form={rows.form} back={words.title} />
        ) : rows.open ? (
          <FlightPage key={rows.id} flight={rows.open} back={rows.back} turn={rows.turn} />
        ) : (
          rows.id && <NoRecord page="/flights" />
        )
      }
    >
      {rows.found.length > 0 ? (
        <List {...rows.list} />
      ) : (
        <NoMatch title={text.palette.empty} clear={text.clear} onClear={rows.clear}>
          {words.search}
        </NoMatch>
      )}
    </ListPage>
  );
}

function FlightPage({
  flight,
  back,
  turn,
}: {
  flight: Flight;
  back: { to: string; label: string };
  turn: TurnProps;
}) {
  const [tab, setTab] = useState("people");
  const [cancelling, setCancelling] = useState(false);
  const [order, setOrder] = useState<{ column: string; down: boolean } | null>(null);
  const papers = usePapers(flight.id);
  const group = groupOf(groups, flight.state);
  const here = windowOf(flight.from);
  const there = windowOf(flight.to);
  const orders = useOrders();
  const cargo = sortedBy(
    cargoOf(flight, orders),
    [
      { key: words.cargoColumns.owner, sort: (one) => personOf(one.owner).name },
      { key: words.cargoColumns.weight, sort: (one) => one.weight },
    ],
    order && { key: order.column, down: order.down },
  );
  const waits = flight.state === "holding" || flight.state === "planned";
  const set = (state: FlightState, said: string) => {
    const undo = actions.setFlight(flight.id, state);
    toast(said, { undo: { label: text.undo, onUndo: undo } });
  };
  const page = (
    <MatterPage
      back={back}
      tone={group.tone}
      state={group.label}
      since={
        isOver(flight)
          ? format.relative(flight.departs)
          : `${words.columns.departs.toLowerCase()} ${format.relative(flight.departs)}`
      }
      name={words.bound(flight.id, flight.to)}
      reason={flight.state === "holding" ? flight.reason : undefined}
      facts={[
        { name: words.columns.departs, value: format.moment(flight.departs) },
        {
          name: words.craft[flight.craft],
          value: `${flight.seats} ${words.seats}, ${format.number(flight.limit)} kg`,
        },
        { name: words.pilot, value: personOf(flight.pilot).name },
      ]}
      turn={<Turn {...turn} />}
      answers={
        <>
          {!isOver(flight) && (
            <Menu
              trigger={<IconButton label={text.more} icon={DotsThreeOutlineIcon} />}
              groups={[
                [{ label: words.cancel, danger: true, onChoose: () => setCancelling(true) }],
              ]}
            />
          )}
          <Button to={`${addressOf(flight)}/edit`}>{words.edit}</Button>
          {waits && (
            <Button kind="main" onClick={() => set("ready", words.cleared)}>
              {words.depart}
            </Button>
          )}
          {flight.state === "ready" && (
            <Button kind="main" onClick={() => set("holding", words.held)}>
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
                  to: `/team/${one.id}`,
                  note: one.role,
                  lead: <Person short name={one.name} />,
                  cells: [text.team.teams[one.team], one.callSign],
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
                  sort={{
                    by: [words.cargoColumns.owner, words.cargoColumns.weight],
                    order,
                    onOrder: setOrder,
                  }}
                  rows={cargo.map((one) => ({
                    key: one.id,
                    name: one.what,
                    // What is not on an order, such as baggage, has no page.
                    to: orders.some((order) => order.id === one.id)
                      ? `/orders/${one.id}`
                      : undefined,
                    note: one.id,
                    cells: [personOf(one.owner).name, `${format.number(one.weight)} kg`],
                  }))}
                  total={[
                    words.columns.cargo,
                    "",
                    `${format.number(cargo.reduce((sum, one) => sum + one.weight, 0))} kg`,
                  ]}
                />
              ) : (
                <Empty icon={craftSigns[flight.craft]} title={words.noCargo} />
              ),
          },
          {
            value: "papers",
            label: words.tabs.papers,
            count: papers.length,
            content: (
              <>
                {papers.length > 0 ? (
                  <Lines
                    label={words.tabs.papers}
                    columns={[words.paper, words.size]}
                    rows={papers.map((one, index) => ({
                      key: `${index}`,
                      name: one.name,
                      lead: <Mark icon={FileTextIcon} />,
                      cells: [`${format.number(Math.max(1, one.size / 1000))} KB`],
                    }))}
                  />
                ) : (
                  <Empty icon={FileTextIcon} title={words.noPapers} />
                )}
                <Plane ground="evidence-2">
                  <FileField
                    files={[]}
                    onChange={(files) => {
                      actions.addPapers(
                        flight.id,
                        files.map(({ name, size }) => ({ name, size })),
                      );
                      toast(words.paperAdded);
                    }}
                    action={words.addPaper}
                    drop={words.dropPaper}
                    removeLabel={(name) => name}
                  />
                </Plane>
              </>
            ),
          },
        ]}
      />
    </MatterPage>
  );
  return (
    <>
      {page}
      <Confirm
        open={cancelling}
        onClose={() => setCancelling(false)}
        title={words.cancelTitle}
        what={words.cancelWhat}
        confirm={words.cancel}
        keep={words.keep}
        onConfirm={() => set("cancelled", words.cancelled)}
      />
    </>
  );
}
