import {
  format,
  hour,
  type Party,
  type Person as PersonRecord,
  parties,
  people,
  personOf,
  setQuery,
  text,
  useQueryOf,
} from "@openlinkos/livery-example";
import { Button } from "../components/button";
import { Facts } from "../components/facts";
import { Search } from "../components/field";
import { Turn } from "../components/foot";
import { Lines } from "../components/lines";
import { type Column, inOrder, Large, List, Queue, RowName } from "../components/list";
import { Figures } from "../components/number";
import { People, Person } from "../components/person";
import { Plane, Planes } from "../components/plane";
import { Silhouette } from "../components/silhouette";
import { Tag } from "../components/tag";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { MatterPage } from "../recipes/matter-page";
import { NoMatch } from "../recipes/states";
import { checkColumns, groupOf, partyGroups, placeGroups } from "./kinds";
import { openOn } from "./open";

const words = text.team;
const turnWords = {
  previousLabel: text.frame.previous,
  nextLabel: text.frame.next,
  of: text.flights.of,
};
const personAddress = (one: PersonRecord) => openOn("/team", one.id);
const placeOf = (one: PersonRecord): string => one.whereabouts;

const columns: Column<PersonRecord>[] = [
  {
    key: "name",
    label: words.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName to={personAddress(one)} note={one.role}>
        {one.name}
      </RowName>
    ),
  },
  {
    key: "place",
    label: words.columns.place,
    width: "20%",
    from: "medium",
    sort: (one) => one.place,
    cell: (one) => one.place,
  },
  {
    key: "team",
    label: words.columns.team,
    width: "130px",
    from: "wide",
    sort: (one) => one.team,
    cell: (one) => one.team,
  },
  {
    key: "call",
    label: words.facts.call,
    width: "130px",
    from: "medium",
    sort: (one) => one.callSign,
    cell: (one) => one.callSign,
  },
  {
    key: "leaves",
    label: words.columns.leaves,
    width: "150px",
    end: true,
    phone: "end",
    sort: (one) => one.leaves,
    cell: (one) => <Large>{format.date(one.leaves)}</Large>,
  },
];

export function Team() {
  const query = useQueryOf("/team");
  const typed = query.get("q") ?? "";
  const state = query.get("state");
  const found = people.filter((one) =>
    `${one.name} ${one.role} ${one.team} ${one.place}`
      .toLowerCase()
      .includes(typed.trim().toLowerCase()),
  );
  const open = people.find((one) => one.id === query.get("open"));
  const group = open && groupOf(placeGroups, open.whereabouts);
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
          groups={placeGroups}
          groupOf={placeOf}
          to={personAddress}
          current={open?.id ?? ""}
          name={(one) => one.name}
          brief={(one) => one.role}
        />
      }
      open={
        open &&
        group && (
          <MatterPage
            key={open.id}
            back={{ to: openOn("/team", null), label: words.title }}
            tone={group.tone}
            state={group.label}
            since={open.place}
            name={open.name}
            reason={open.role}
            turn={
              <Turn
                {...turnWords}
                order={inOrder(found, placeGroups, placeOf).map(personAddress)}
                current={personAddress(open)}
              />
            }
          >
            <Figures
              figures={[
                { name: words.facts.call, value: open.callSign },
                { name: words.facts.room, value: open.room },
                {
                  name: words.columns.arrived,
                  value: format.date(open.arrived),
                  with: format.relative(open.arrived),
                },
                {
                  name: words.columns.leaves,
                  value: format.date(open.leaves),
                  with: format.relative(open.leaves),
                },
              ]}
            />
            <Planes>
              <Plane ground="case" title={words.facts.training}>
                <p className="station-tags">
                  {open.training.length
                    ? open.training.map((what) => <Tag key={what}>{what}</Tag>)
                    : text.none}
                </p>
              </Plane>
            </Planes>
          </MatterPage>
        )
      }
    >
      {found.length > 0 ? (
        <List
          label={words.title}
          rows={found}
          rowId={(one) => one.id}
          groups={placeGroups}
          groupOf={placeOf}
          columns={columns}
          to={personAddress}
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

const partyWords = text.parties;
const partyAddress = (one: Party) => openOn("/field-parties", one.id);
const partyState = (one: Party): string => one.state;
const missedWords = (one: Party) =>
  `${partyWords.columns.checks}: ${one.checks.filter((check) => check === "missed").length} ${partyWords.checks.missed.toLowerCase()}`;

const partyColumns: Column<Party>[] = [
  {
    key: "name",
    label: partyWords.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName to={partyAddress(one)} with={one.place} note={one.purpose}>
        {one.name}
      </RowName>
    ),
  },
  {
    key: "checks",
    label: partyWords.columns.checks,
    width: "30%",
    phone: "under",
    cell: (one) => <Silhouette columns={checkColumns(one)} label={missedWords(one)} />,
  },
  {
    key: "people",
    label: partyWords.columns.people,
    width: "130px",
    from: "medium",
    cell: (one) => <People names={one.members.map((id) => personOf(id).name)} />,
  },
  {
    key: "back",
    label: partyWords.columns.back,
    width: "150px",
    end: true,
    phone: "end",
    sort: (one) => one.back,
    cell: (one) => <Large>{format.date(one.back)}</Large>,
  },
];

export function Parties() {
  const query = useQueryOf("/field-parties");
  const typed = query.get("q") ?? "";
  const state = query.get("state");
  const found = parties.filter((one) =>
    `${one.name} ${one.place} ${one.purpose}`.toLowerCase().includes(typed.trim().toLowerCase()),
  );
  const open = parties.find((one) => one.id === query.get("open"));
  const group = open && groupOf(partyGroups, open.state);
  return (
    <ListPage
      title={partyWords.title}
      find={
        <Search
          hint="/"
          label={partyWords.search}
          value={typed}
          onChange={(value) => setQuery({ q: value })}
        />
      }
      answers={<Button kind="main">{partyWords.add}</Button>}
      queue={
        <Queue
          label={partyWords.title}
          rows={found}
          rowId={(one) => one.id}
          groups={partyGroups}
          groupOf={partyState}
          to={partyAddress}
          current={open?.id ?? ""}
          name={(one) => one.name}
          brief={(one) => one.purpose}
        />
      }
      open={
        open &&
        group && (
          <MatterPage
            key={open.id}
            back={{ to: openOn("/field-parties", null), label: partyWords.title }}
            tone={group.tone}
            state={group.label}
            since={open.place}
            name={open.name}
            reason={open.purpose}
            facts={[
              { name: text.experiments.lead, value: personOf(open.leader).name },
              { name: words.facts.call, value: personOf(open.leader).callSign },
              { name: partyWords.columns.back, value: format.longDate(open.back) },
            ]}
            turn={
              <Turn
                {...turnWords}
                order={inOrder(found, partyGroups, partyState).map(partyAddress)}
                current={partyAddress(open)}
              />
            }
            answers={
              <Button kind="main" onClick={() => toast(partyWords.calling)}>
                {partyWords.call}
              </Button>
            }
          >
            <Planes>
              <Plane
                ground="evidence"
                title={partyWords.columns.checks}
                with={`${text.experiments.columns.every.toLowerCase()} ${format.duration(open.every * hour)}`}
              >
                <Silhouette height={92} columns={checkColumns(open)} label={missedWords(open)} />
              </Plane>
              <Plane span={7} ground="case" title={partyWords.columns.people}>
                <Lines
                  hideColumns
                  label={partyWords.columns.people}
                  columns={[words.columns.name, words.columns.team, words.facts.call]}
                  rows={open.members.map(personOf).map((one) => ({
                    key: one.id,
                    name: one.name,
                    note: one.role,
                    lead: <Person short name={one.name} />,
                    cells: [one.team, one.callSign],
                  }))}
                />
              </Plane>
              <Plane span={5} ground="waiting" title={text.experiments.place}>
                <Facts
                  stacked
                  facts={[
                    { name: text.experiments.place, value: open.place },
                    { name: text.experiments.started, value: format.longDate(open.left) },
                    { name: partyWords.columns.back, value: format.longDate(open.back) },
                  ]}
                />
              </Plane>
            </Planes>
          </MatterPage>
        )
      }
    >
      {found.length > 0 ? (
        <List
          label={partyWords.title}
          rows={found}
          rowId={(one) => one.id}
          groups={partyGroups}
          groupOf={partyState}
          columns={partyColumns}
          to={partyAddress}
          only={state}
          onOnly={(key) => setQuery({ state: key })}
        />
      ) : (
        <NoMatch
          title={text.palette.empty}
          clear={text.clear}
          onClear={() => setQuery({ q: null, state: null })}
        >
          {partyWords.search}
        </NoMatch>
      )}
    </ListPage>
  );
}
