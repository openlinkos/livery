import {
  actions,
  format,
  type Party,
  type Person as PersonRecord,
  personOf,
  text,
  useParties,
  usePeople,
} from "@openlinkos/livery-example";
import { DotsThreeOutlineIcon } from "@phosphor-icons/react";
import { Button, IconButton } from "../components/button";
import { Facts } from "../components/facts";
import { Search } from "../components/field";
import { Turn, type TurnProps } from "../components/foot";
import { Lines } from "../components/lines";
import { Link } from "../components/link";
import { BulkBar, type Column, Large, List, Queue, RowName } from "../components/list";
import { Menu } from "../components/menu";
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
import { NoRecord } from "./no-record";
import { RecordForm } from "./record-form";
import { useRows } from "./rows";

const words = text.team;
interface OpenProps {
  back: { to: string; label: string };
  turn: TurnProps;
}

const columns: Column<PersonRecord>[] = [
  {
    key: "name",
    label: words.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName to={`/team/${one.id}`} note={one.role}>
        {one.name}
      </RowName>
    ),
  },
  {
    key: "place",
    label: words.columns.place,
    width: "20%",
    from: "medium",
    phone: "no",
    sort: (one) => one.place,
    cell: (one) => one.place,
  },
  {
    key: "team",
    label: words.columns.team,
    width: "130px",
    from: "wide",
    phone: "no",
    sort: (one) => text.team.teams[one.team],
    cell: (one) => text.team.teams[one.team],
  },
  {
    key: "call",
    label: words.facts.call,
    width: "130px",
    from: "medium",
    phone: "no",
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
  const rows = useRows({
    page: "/team",
    label: words.title,
    all: usePeople(),
    columns,
    groups: placeGroups,
    groupOf: (one) => one.whereabouts,
    words: (one) => `${one.name} ${one.role} ${words.teams[one.team]} ${one.place}`,
    name: (one) => one.name,
    brief: (one) => one.role,
  });
  return (
    <ListPage
      title={words.title}
      find={<Search label={words.search} {...rows.find} />}
      answers={
        <Button kind="main" to="/team/new">
          {words.add}
        </Button>
      }
      queue={<Queue {...rows.queue} />}
      open={
        rows.form ? (
          <RecordForm key={rows.form.key} form={rows.form} back={words.title} />
        ) : rows.open ? (
          <PersonPage key={rows.id} person={rows.open} back={rows.back} turn={rows.turn} />
        ) : (
          rows.id && <NoRecord page="/team" />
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

function PersonPage({ person, back, turn }: OpenProps & { person: PersonRecord }) {
  const group = groupOf(placeGroups, person.whereabouts);
  const party = useParties().find((one) => one.members.includes(person.id));
  return (
    <MatterPage
      back={back}
      tone={group.tone}
      state={group.label}
      since={person.place}
      name={person.name}
      reason={person.role}
      facts={[
        { name: words.columns.team, value: words.teams[person.team] },
        ...(party
          ? [
              {
                name: text.parties.columns.name,
                value: <Link to={`/field-parties/${party.id}`}>{party.name}</Link>,
              },
            ]
          : []),
      ]}
      turn={<Turn {...turn} />}
      answers={<Button to={`/team/${person.id}/edit`}>{words.edit}</Button>}
    >
      <Figures
        figures={[
          { name: words.facts.call, value: person.callSign },
          { name: words.facts.room, value: person.room },
          {
            name: words.columns.arrived,
            value: format.date(person.arrived),
            with: format.relative(person.arrived),
          },
          {
            name: words.columns.leaves,
            value: format.date(person.leaves),
            with: format.relative(person.leaves),
          },
        ]}
      />
      <Planes>
        <Plane ground="case" title={words.facts.training}>
          <p className="station-tags">
            {person.training.length
              ? person.training.map((what) => <Tag key={what}>{what}</Tag>)
              : text.none}
          </p>
        </Plane>
      </Planes>
    </MatterPage>
  );
}

const partyWords = text.parties;
const missedWords = (one: Party) =>
  `${partyWords.columns.checks}: ${one.checks.filter((check) => check === "missed").length} ${partyWords.checks.missed.toLowerCase()}`;

const partyColumns: Column<Party>[] = [
  {
    key: "name",
    label: partyWords.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName to={`/field-parties/${one.id}`} with={one.place} note={one.purpose}>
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
    phone: "no",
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

/** Calls parties by radio. They answer, and the check that was missed is made. */
export function callParties(ids: string[]) {
  const undo = actions.callParties(ids);
  toast(partyWords.called, { undo: { label: text.undo, onUndo: undo } });
}

export function Parties() {
  const rows = useRows({
    page: "/field-parties",
    label: partyWords.title,
    all: useParties(),
    columns: partyColumns,
    groups: partyGroups,
    groupOf: (one) => one.state,
    words: (one) => `${one.name} ${one.place} ${one.purpose}`,
    name: (one) => one.name,
    brief: (one) => one.purpose,
  });
  return (
    <ListPage
      title={partyWords.title}
      find={<Search label={partyWords.search} {...rows.find} />}
      answers={
        <Button kind="main" to="/field-parties/new">
          {partyWords.add}
        </Button>
      }
      bulk={
        rows.ticked.length > 0 && (
          <BulkBar
            count={rows.ticked.length}
            words={text.experiments.selected}
            clear={text.clear}
            onClear={rows.untick}
          >
            <Button
              kind="main"
              onClick={() => {
                callParties(rows.ticked);
                rows.untick();
              }}
            >
              {partyWords.call}
            </Button>
          </BulkBar>
        )
      }
      queue={<Queue {...rows.queue} />}
      open={
        rows.form ? (
          <RecordForm key={rows.form.key} form={rows.form} back={partyWords.title} />
        ) : rows.open ? (
          <PartyPage key={rows.id} party={rows.open} back={rows.back} turn={rows.turn} />
        ) : (
          rows.id && <NoRecord page="/field-parties" />
        )
      }
    >
      {rows.found.length > 0 ? (
        <List {...rows.list} ticked={rows.ticks} />
      ) : (
        <NoMatch title={text.palette.empty} clear={text.clear} onClear={rows.clear}>
          {partyWords.search}
        </NoMatch>
      )}
    </ListPage>
  );
}

function PartyPage({ party, back, turn }: OpenProps & { party: Party }) {
  const group = groupOf(partyGroups, party.state);
  const leader = personOf(party.leader);
  return (
    <MatterPage
      back={back}
      tone={group.tone}
      state={group.label}
      since={party.place}
      name={party.name}
      reason={party.purpose}
      facts={[
        {
          name: text.forms.leader,
          value: <Link to={`/team/${leader.id}`}>{leader.name}</Link>,
        },
        { name: words.facts.call, value: leader.callSign },
        { name: partyWords.columns.back, value: format.longDate(party.back) },
      ]}
      turn={<Turn {...turn} />}
      answers={
        <>
          <Menu
            trigger={<IconButton label={text.more} icon={DotsThreeOutlineIcon} />}
            groups={[
              [
                {
                  label: partyWords.bringBack,
                  disabled: party.state === "returning",
                  onChoose: () => {
                    const undo = actions.bringBack([party.id]);
                    toast(partyWords.comingBack, { undo: { label: text.undo, onUndo: undo } });
                  },
                },
                { label: partyWords.edit, to: `/field-parties/${party.id}/edit` },
              ],
            ]}
          />
          <Button kind="main" onClick={() => callParties([party.id])}>
            {partyWords.call}
          </Button>
        </>
      }
    >
      <Planes>
        <Plane
          ground="evidence"
          title={partyWords.columns.checks}
          with={`${text.forms.checkEvery.toLowerCase()} ${format.hours(party.every)}`}
        >
          <Silhouette height={92} columns={checkColumns(party)} label={missedWords(party)} />
        </Plane>
        <Plane span={7} ground="case" title={partyWords.members}>
          <Lines
            hideColumns
            label={partyWords.members}
            columns={[words.columns.name, words.columns.team, words.facts.call]}
            rows={party.members.map(personOf).map((one) => ({
              key: one.id,
              name: one.name,
              to: `/team/${one.id}`,
              note: one.role,
              lead: <Person short name={one.name} />,
              cells: [text.team.teams[one.team], one.callSign],
            }))}
          />
        </Plane>
        <Plane span={5} ground="waiting" title={text.experiments.place}>
          <Facts
            stacked
            facts={[
              { name: text.experiments.place, value: party.place },
              { name: partyWords.left, value: format.longDate(party.left) },
              { name: partyWords.columns.back, value: format.longDate(party.back) },
            ]}
          />
        </Plane>
      </Planes>
    </MatterPage>
  );
}
