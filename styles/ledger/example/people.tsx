import {
  actions,
  format,
  go,
  hour,
  lastAddress,
  now,
  type Party,
  type Person as PersonRecord,
  personOf,
  setQuery,
  text,
  useAddress,
  useParties,
  usePeople,
  type Whereabouts,
} from "@openlinkos/livery-example";
import { Pencil, Plus, Radio, SearchX, Undo2 } from "lucide-react";
import { Button, ButtonLink, IconButton } from "../components/button";
import { Heartbeat } from "../components/heartbeat";
import { Figures } from "../components/numbers";
import { People, Person } from "../components/person";
import { Facts, Panel, PanelRow } from "../components/record";
import { State } from "../components/state";
import { type Column, Name, Table } from "../components/table";
import { Tag, Tags } from "../components/tag";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { ObjectPage } from "../recipes/object-page";
import { NoMatch } from "../recipes/states";
import { NoRecord } from "./experiments";
import { checkBeats, partyTones, placeTones } from "./kinds";
import { useRows } from "./rows";

const words = text.team;
const places = Object.keys(words.states) as Whereabouts[];

const columns: Column<PersonRecord>[] = [
  {
    key: "name",
    label: words.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <Name name={one.name} mark={<Person name={one.name} short size="large" />} note={one.role} />
    ),
  },
  {
    key: "team",
    label: words.columns.team,
    width: "15%",
    from: "medium",
    phone: "hide",
    sort: (one) => text.team.teams[one.team],
    cell: (one) => text.team.teams[one.team],
  },
  {
    key: "place",
    label: words.columns.place,
    sort: (one) => one.place,
    cell: (one) => <State tone={placeTones[one.whereabouts]} label={one.place} />,
  },
  {
    key: "arrived",
    label: words.columns.arrived,
    width: "13%",
    from: "wide",
    phone: "hide",
    align: "end",
    sort: (one) => one.arrived,
    cell: (one) => <time>{format.longDate(one.arrived)}</time>,
  },
  {
    key: "leaves",
    label: words.columns.leaves,
    width: "13%",
    from: "narrow",
    phone: "hide",
    align: "end",
    sort: (one) => one.leaves,
    cell: (one) => <time>{format.longDate(one.leaves)}</time>,
  },
];

export function Team() {
  const { path } = useAddress();
  const list = useRows("/team", usePeople(), columns, {
    words: (one) => `${one.name} ${one.role} ${words.teams[one.team]} ${one.place}`,
    stateOf: (one) => one.whereabouts,
  });
  return (
    <ListPage
      title={words.title}
      action={
        <ButtonLink kind="main" icon={Plus} to="/team/new">
          {words.add}
        </ButtonLink>
      }
      search={{ label: words.search, value: list.typed, onChange: list.setTyped }}
      counts={{
        label: words.title,
        chosen: list.state,
        onChoose: list.choose,
        counts: places.map((key) => ({
          key,
          label: words.states[key],
          tone: placeTones[key],
          value: list.found.filter((one) => one.whereabouts === key).length,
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
          unfold={{
            // The address says which person is unfolded, so that a link can lead to one of them.
            open: path.split("/")[2] ?? null,
            onOpen: (id) => go(id ? `/team/${id}` : lastAddress("/team"), { replace: true }),
            label: (one) => one.name,
            content: (one) => (
              <>
                <Facts
                  facts={[
                    { label: words.facts.call, value: one.callSign },
                    { label: words.facts.room, value: one.room },
                    { label: words.columns.team, value: words.teams[one.team] },
                    { label: words.columns.arrived, value: format.longDate(one.arrived) },
                    {
                      label: words.columns.leaves,
                      value: `${format.longDate(one.leaves)}, ${format.relative(one.leaves)}`,
                    },
                    {
                      label: words.facts.training,
                      value: one.training.length ? (
                        <Tags>
                          {one.training.map((what) => (
                            <Tag key={what}>{what}</Tag>
                          ))}
                        </Tags>
                      ) : (
                        text.none
                      ),
                    },
                  ]}
                />
                <ButtonLink small icon={Pencil} to={`/team/${one.id}/edit`}>
                  {words.edit}
                </ButtonLink>
              </>
            ),
          }}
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

const checksOf = (party: Party) =>
  party.checks.map((check, index) => {
    const at = now - 24 * 60_000 - (party.checks.length - 1 - index) * party.every * hour;
    return {
      id: index,
      tone: checkBeats[check],
      words: `${format.dateTime(at)} · ${text.parties.checks[check]}`,
    };
  });

const PartyWord = ({ party, dot }: { party: Party; dot?: boolean }) => (
  <State
    tone={partyTones[party.state]}
    label={text.parties.states[party.state]}
    dot={dot && party.state === "well"}
  />
);
function Checks({ party, large }: { party: Party; large?: boolean }) {
  const beats = checksOf(party);
  const missed = beats.filter((beat) => beat.tone === "wrong").length;
  return (
    <Heartbeat
      large={large}
      beats={beats}
      label={`${text.parties.columns.checks}: ${missed} ${text.parties.checks.missed.toLowerCase()}`}
    />
  );
}

const partyColumns: Column<Party>[] = [
  {
    key: "name",
    label: text.parties.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <Name
        to={`/field-parties/${one.id}`}
        name={one.name}
        mark={<Person name={personOf(one.leader).name} short size="large" />}
        state={<PartyWord party={one} dot />}
        note={`${one.place} · ${one.purpose}`}
      />
    ),
  },
  {
    key: "checks",
    label: text.parties.columns.checks,
    width: "30%",
    cell: (one) => <Checks party={one} />,
  },
  {
    key: "people",
    label: text.parties.columns.people,
    from: "medium",
    phone: "hide",
    cell: (one) => <People names={one.members.map((id) => personOf(id).name)} />,
  },
  {
    key: "back",
    label: text.parties.columns.back,
    align: "end",
    from: "narrow",
    phone: "hide",
    sort: (one) => one.back,
    cell: (one) => <time>{format.date(one.back)}</time>,
  },
];

const usePartyRows = () =>
  useRows("/field-parties", useParties(), partyColumns, {
    words: (one) => `${one.name} ${one.place} ${one.purpose}`,
    stateOf: (one) => one.state,
  });

/** Calls a party by radio. It answers, and its next check is made. */
export function callParty(id: string) {
  const undo = actions.callParties([id]);
  toast(text.parties.called, { undo: { label: text.undo, onUndo: undo } });
}

export function Parties() {
  const list = usePartyRows();
  return (
    <ListPage
      title={text.parties.title}
      action={
        <ButtonLink kind="main" icon={Plus} to="/field-parties/new">
          {text.parties.add}
        </ButtonLink>
      }
      search={{ label: text.parties.search, value: list.typed, onChange: list.setTyped }}
      counts={{
        label: text.parties.title,
        chosen: list.state,
        onChoose: list.choose,
        counts: (Object.keys(partyTones) as Party["state"][]).map((key) => ({
          key,
          label: text.parties.states[key],
          tone: partyTones[key],
          value: list.found.filter((one) => one.state === key).length,
        })),
      }}
    >
      {list.rows.length > 0 ? (
        <Table
          label={text.parties.title}
          rows={list.rows}
          rowId={(one) => one.id}
          columns={partyColumns}
          {...list.order}
          open={(one) => `/field-parties/${one.id}`}
          actions={(one) => (
            <IconButton
              label={`${text.parties.call} ${one.name}`}
              icon={Radio}
              onClick={() => callParty(one.id)}
            />
          )}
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

export function PartyPage({ id }: { id: string }) {
  const party = useParties().find((one) => one.id === id);
  const { beside } = usePartyRows();
  if (!party) return <NoRecord page="/field-parties" />;
  return (
    <ObjectPage
      back={{ to: lastAddress("/field-parties"), label: text.parties.title }}
      beside={beside(id)}
      mark={<Person name={personOf(party.leader).name} short size="large" />}
      name={party.name}
      state={<PartyWord party={party} />}
      code={party.place}
      actions={
        <>
          <Button kind="main" icon={Radio} onClick={() => callParty(id)}>
            {text.parties.call}
          </Button>
          {party.state !== "returning" && (
            <Button
              icon={Undo2}
              onClick={() => {
                const undo = actions.bringBack([id]);
                toast(text.parties.comingBack, { undo: { label: text.undo, onUndo: undo } });
              }}
            >
              {text.parties.bringBack}
            </Button>
          )}
          <ButtonLink icon={Pencil} to={`/field-parties/${id}/edit`}>
            {text.parties.edit}
          </ButtonLink>
        </>
      }
      facts={[
        { label: text.parties.purpose, value: party.purpose },
        { label: text.forms.leader, value: <Person name={personOf(party.leader).name} /> },
      ]}
    >
      <Panel flush>
        <PanelRow
          title={text.parties.columns.checks}
          note={`${text.forms.checkEvery.toLowerCase()} ${format.hours(party.every)}`}
        >
          <Checks party={party} large />
        </PanelRow>
        <Figures
          figures={[
            { label: text.parties.left, value: format.date(party.left) },
            {
              label: text.parties.columns.back,
              value: format.date(party.back),
              note: format.relative(party.back),
            },
            { label: text.parties.columns.people, value: party.members.length },
          ]}
        />
      </Panel>
      <Panel title={text.parties.members} flush>
        <Table
          label={text.parties.members}
          rows={party.members.map(personOf)}
          rowId={(one) => one.id}
          open={(one) => `/team/${one.id}`}
          columns={[
            {
              key: "name",
              label: words.columns.name,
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
              key: "call",
              label: words.facts.call,
              align: "end",
              phone: "beside",
              cell: (one) => one.callSign,
            },
          ]}
        />
      </Panel>
    </ObjectPage>
  );
}
