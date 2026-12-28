import {
  actions,
  cargoOf,
  conditions,
  type Flight,
  type FlightState,
  format,
  hour,
  lastAddress,
  now,
  personOf,
  setQuery,
  text,
  useFlights,
  useOrders,
  usePapers,
  type WindowSpan,
  windowOf,
} from "@openlinkos/livery-example";
import { Ban, Ellipsis, FileText, Pencil, PlaneTakeoff, Plus, SearchX } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink, IconButton } from "../components/button";
import { Confirm } from "../components/dialog";
import { FileField } from "../components/file-field";
import { type Beat, Heartbeat } from "../components/heartbeat";
import { Mark } from "../components/mark";
import { Menu } from "../components/menu";
import { Meter } from "../components/meter";
import { Figures } from "../components/numbers";
import { People, Person } from "../components/person";
import { Callout, Empty, Panel, PanelRow } from "../components/record";
import { State } from "../components/state";
import { type Column, Name, Table } from "../components/table";
import { Tabs } from "../components/tabs";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { ObjectPage } from "../recipes/object-page";
import { NoMatch } from "../recipes/states";
import { NoRecord } from "./experiments";
import { craftKinds, flightTones, windowBeats } from "./kinds";
import { useRows } from "./rows";

const words = text.flights;
const states = Object.keys(words.states) as FlightState[];

export const windowBeatsOf = (spans: WindowSpan[]): Beat[] =>
  spans.map((span) => ({
    id: span.from,
    tone: windowBeats[span.window],
    words: `${format.dateTime(span.from)} · ${words.windows[span.window]}, ${span.wind} kn`,
  }));
export const windowSummary = (place: string, spans: WindowSpan[]) =>
  `${words.windowTitle}, ${place}: ${spans.filter((span) => span.window === "open").length} ${words.of} ${format.hours(spans.length)} ${words.windows.open.toLowerCase()}`;

const FlightWord = ({ flight }: { flight: Flight }) => (
  <State
    tone={flightTones[flight.state]}
    label={words.states[flight.state]}
    live={flight.state === "flying"}
  />
);
const isOver = (flight: Flight) => flight.state === "landed" || flight.state === "cancelled";

const columns: Column<Flight>[] = [
  {
    key: "flight",
    label: words.columns.flight,
    sort: (one) => one.id,
    cell: (one) => (
      <Name
        to={`/flights/${one.id}`}
        name={one.id}
        mark={<Mark {...craftKinds[one.craft]} label={words.craft[one.craft]} />}
        state={<FlightWord flight={one} />}
        note={`${one.from} – ${one.to}`}
      />
    ),
  },
  {
    key: "departs",
    label: words.columns.departs,
    sort: (one) => one.departs,
    cell: (one) => <time>{format.moment(one.departs)}</time>,
  },
  {
    key: "window",
    label: words.columns.window,
    width: "24%",
    from: "medium",
    phone: "hide",
    cell: (one) => {
      if (isOver(one)) return null;
      const spans = windowOf(one.from, 36);
      return <Heartbeat beats={windowBeatsOf(spans)} label={windowSummary(one.from, spans)} />;
    },
  },
  {
    key: "people",
    label: words.columns.people,
    from: "narrow",
    phone: "beside",
    sort: (one) => one.people.length,
    cell: (one) =>
      one.people.length ? (
        <People names={one.people.map((id) => personOf(id).name)} most={3} />
      ) : null,
  },
  {
    key: "cargo",
    label: words.columns.cargo,
    align: "end",
    sort: (one) => one.cargo,
    cell: (one) => (
      <span className="ledger-amount">
        <Meter
          value={one.cargo / one.limit}
          label={words.columns.cargo}
          words={`${format.number(one.cargo)} ${words.of} ${format.number(one.limit)} kg`}
          tone={one.cargo / one.limit > 0.97 ? "warning" : "neutral"}
        />
        {format.number(one.cargo)} kg
      </span>
    ),
  },
];

const useFlightRows = () =>
  useRows("/flights", useFlights(), columns, {
    words: (one) => `${one.id} ${one.from} ${one.to} ${words.craft[one.craft]}`,
    stateOf: (one) => one.state,
  });

export function Flights() {
  const list = useFlightRows();
  return (
    <ListPage
      title={words.title}
      action={
        <ButtonLink kind="main" icon={Plus} to="/flights/new">
          {words.add}
        </ButtonLink>
      }
      search={{ label: words.search, value: list.typed, onChange: list.setTyped }}
      counts={{
        label: words.title,
        chosen: list.state,
        onChoose: list.choose,
        counts: states.map((key) => ({
          key,
          label: words.states[key],
          tone: flightTones[key],
          value: list.found.filter((one) => one.state === key).length,
        })),
      }}
    >
      {list.rows.length > 0 ? (
        <Table
          label={words.title}
          rows={list.rows}
          rowId={(one) => one.id}
          columns={columns}
          {...list.order}
          open={(one) => `/flights/${one.id}`}
        />
      ) : (
        <NoMatch
          icon={SearchX}
          title={text.palette.empty}
          clear={{ label: text.clear, onClear: () => setQuery({ q: null, state: null }) }}
        />
      )}
    </ListPage>
  );
}

export function FlightPage({ id }: { id: string }) {
  const flight = useFlights().find((one) => one.id === id);
  const orders = useOrders();
  const papers = usePapers(id);
  const { beside } = useFlightRows();
  const [tab, setTab] = useState("people");
  const [cancelling, setCancelling] = useState(false);
  if (!flight) return <NoRecord page="/flights" />;
  const here = windowOf(flight.from);
  const there = windowOf(flight.to);
  const cargo = cargoOf(flight, orders);
  const set = (state: FlightState, said: string) => {
    const undo = actions.setFlight(id, state);
    toast(said, { undo: { label: text.undo, onUndo: undo } });
  };
  const waits = flight.state === "holding" || flight.state === "planned";
  const ends: [string, string] = [
    format.time(here[0]?.from ?? now),
    format.dateTime(now + 48 * hour),
  ];
  const page = (
    <ObjectPage
      back={{ to: lastAddress("/flights"), label: words.title }}
      beside={beside(id)}
      mark={<Mark {...craftKinds[flight.craft]} size="large" />}
      name={flight.id}
      state={<FlightWord flight={flight} />}
      code={`${flight.from} – ${flight.to}`}
      facts={[
        {
          label: words.craft[flight.craft],
          value: `${flight.seats} ${words.seats}, ${format.number(flight.limit)} kg`,
        },
        { label: words.pilot, value: <Person name={personOf(flight.pilot).name} /> },
      ]}
      actions={
        <>
          {waits && (
            <Button kind="main" icon={PlaneTakeoff} onClick={() => set("ready", words.cleared)}>
              {words.depart}
            </Button>
          )}
          {flight.state === "ready" && (
            <Button onClick={() => set("holding", words.held)}>{words.hold}</Button>
          )}
          <ButtonLink icon={Pencil} to={`/flights/${id}/edit`}>
            {words.edit}
          </ButtonLink>
          <Menu
            trigger={<IconButton edged label={text.more} icon={Ellipsis} />}
            entries={[
              {
                label: words.cancel,
                icon: Ban,
                danger: true,
                disabled: isOver(flight),
                onChoose: () => setCancelling(true),
              },
            ]}
          />
        </>
      }
    >
      {flight.reason && flight.state === "holding" && (
        <Callout tone="warning">{flight.reason}</Callout>
      )}
      <Panel flush>
        {!isOver(flight) && (
          <>
            <PanelRow title={flight.from} note={words.next48}>
              <Heartbeat
                large
                beats={windowBeatsOf(here)}
                label={windowSummary(flight.from, here)}
                ends={ends}
              />
            </PanelRow>
            <PanelRow title={flight.to}>
              <Heartbeat
                large
                beats={windowBeatsOf(there)}
                label={windowSummary(flight.to, there)}
                ends={ends}
              />
            </PanelRow>
          </>
        )}
        <Figures
          figures={[
            {
              label: words.figures.departs,
              value: format.time(flight.departs),
              note: format.weekday(flight.departs),
            },
            { label: words.figures.length, value: format.duration(flight.length) },
            {
              label: words.figures.people,
              value: flight.people.length,
              note: `${words.of} ${flight.seats}`,
            },
            {
              label: words.figures.cargo,
              value: format.number(flight.cargo),
              unit: "kg",
              note: `${words.of} ${format.number(flight.limit)}`,
            },
            {
              label: words.figures.wind,
              value: conditions.wind,
              unit: "kn",
              note: `${text.weather.gusts} ${conditions.gusts}`,
              tone: conditions.wind > 25 ? "warning" : undefined,
            },
            {
              label: words.figures.visibility,
              value: format.number(conditions.visibility, 1),
              unit: "km",
            },
          ]}
        />
      </Panel>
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
              <Table
                label={words.tabs.people}
                rows={flight.people.map(personOf)}
                rowId={(one) => one.id}
                open={(one) => `/team/${one.id}`}
                columns={[
                  {
                    key: "name",
                    label: text.team.columns.name,
                    sort: (one) => one.name,
                    cell: (one) => (
                      <Name
                        to={`/team/${one.id}`}
                        name={one.name}
                        mark={<Person name={one.name} short size="large" />}
                        note={one.role}
                      />
                    ),
                  },
                  {
                    key: "team",
                    label: text.team.columns.team,
                    cell: (one) => text.team.teams[one.team],
                  },
                  {
                    key: "call",
                    label: text.team.facts.call,
                    from: "narrow",
                    cell: (one) => one.callSign,
                  },
                  {
                    key: "arrived",
                    label: text.team.columns.arrived,
                    align: "end",
                    from: "medium",
                    phone: "hide",
                    cell: (one) => <time>{format.longDate(one.arrived)}</time>,
                  },
                ]}
              />
            ),
          },
          {
            value: "cargo",
            label: words.tabs.cargo,
            count: cargo.length,
            content:
              cargo.length > 0 ? (
                <Table
                  label={words.tabs.cargo}
                  rows={cargo}
                  rowId={(one) => one.id}
                  sorted={{ key: "weight", down: true }}
                  columns={[
                    {
                      key: "what",
                      label: words.cargoColumns.what,
                      cell: (one) => <Name name={one.what} note={one.id} />,
                    },
                    {
                      key: "owner",
                      label: words.cargoColumns.owner,
                      sort: (one) => personOf(one.owner).name,
                      cell: (one) => <Person name={personOf(one.owner).name} />,
                    },
                    {
                      key: "weight",
                      label: words.cargoColumns.weight,
                      align: "end",
                      phone: "beside",
                      sort: (one) => one.weight,
                      cell: (one) => `${format.number(one.weight)} kg`,
                    },
                  ]}
                />
              ) : (
                <Empty icon={craftKinds[flight.craft].icon} title={words.noCargo} />
              ),
          },
          {
            value: "papers",
            label: words.tabs.papers,
            count: papers.length,
            content: (
              <div className="ledger-papers">
                {papers.length === 0 && <Empty icon={FileText} title={words.noPapers} />}
                {papers.length > 0 && (
                  <Table
                    label={words.tabs.papers}
                    rows={papers}
                    rowId={(one) => `${one.name}-${papers.indexOf(one)}`}
                    columns={[
                      {
                        key: "paper",
                        label: words.paper,
                        cell: (one) => <Name name={one.name} mark={<Mark icon={FileText} />} />,
                      },
                      {
                        key: "size",
                        label: words.size,
                        align: "end",
                        phone: "beside",
                        cell: (one) => `${format.number(Math.max(1, one.size / 1000))} KB`,
                      },
                    ]}
                  />
                )}
                <FileField
                  files={[]}
                  onChange={(files) => {
                    actions.addPapers(
                      id,
                      files.map(({ name, size }) => ({ name, size })),
                    );
                    toast(words.paperAdded);
                  }}
                  action={words.addPaper}
                  drop={words.dropPaper}
                  removeLabel={(name) => name}
                />
              </div>
            ),
          },
        ]}
      />
    </ObjectPage>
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
        cancel={words.keep}
        onConfirm={() => set("cancelled", words.cancelled)}
      />
    </>
  );
}
