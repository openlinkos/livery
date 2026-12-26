import {
  format,
  hour,
  now,
  type Party,
  type Person as PersonRecord,
  parties,
  people,
  personOf,
  setQuery,
  text,
  useQueryOf,
  type Whereabouts,
} from "@openlinkos/livery-example";
import { Plus, Radio, SearchX } from "lucide-react";
import { Button, IconButton } from "../components/button";
import { Heartbeat } from "../components/heartbeat";
import { People, Person } from "../components/person";
import { Facts } from "../components/record";
import { State } from "../components/state";
import { type Column, Name, Table } from "../components/table";
import { Tag, Tags } from "../components/tag";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { NoMatch } from "../recipes/states";
import { checkBeats, partyTones, placeTones } from "./kinds";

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
    from: "medium",
    phone: "hide",
    sort: (one) => one.team,
    cell: (one) => one.team,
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
    from: "wide",
    phone: "hide",
    align: "end",
    sort: (one) => one.arrived,
    cell: (one) => <time>{format.longDate(one.arrived)}</time>,
  },
  {
    key: "leaves",
    label: words.columns.leaves,
    from: "narrow",
    phone: "hide",
    align: "end",
    sort: (one) => one.leaves,
    cell: (one) => <time>{format.longDate(one.leaves)}</time>,
  },
];

export function Team() {
  const query = useQueryOf("/team");
  const typed = query.get("q") ?? "";
  const state = query.get("state") as Whereabouts | null;
  const found = people.filter((one) =>
    `${one.name} ${one.role} ${one.team} ${one.place}`
      .toLowerCase()
      .includes(typed.trim().toLowerCase()),
  );
  const rows = state ? found.filter((one) => one.whereabouts === state) : found;
  return (
    <ListPage
      title={words.title}
      action={
        <Button kind="main" icon={Plus}>
          {words.add}
        </Button>
      }
      search={{ label: words.search, value: typed, onChange: (value) => setQuery({ q: value }) }}
      counts={{
        label: words.title,
        chosen: state,
        onChoose: (key) => setQuery({ state: key }),
        counts: places.map((key) => ({
          key,
          label: words.states[key],
          tone: placeTones[key],
          value: found.filter((one) => one.whereabouts === key).length,
        })),
      }}
    >
      {rows.length > 0 ? (
        <Table
          label={words.title}
          rows={rows}
          rowId={(one) => one.id}
          columns={columns}
          unfold={{
            label: (one) => one.name,
            content: (one) => (
              <Facts
                facts={[
                  { label: words.facts.call, value: one.callSign },
                  { label: words.facts.room, value: one.room },
                  { label: words.columns.team, value: one.team },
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

const partyColumns: Column<Party>[] = [
  {
    key: "name",
    label: text.parties.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <Name
        name={one.name}
        mark={<Person name={personOf(one.leader).name} short size="large" />}
        state={
          <State
            tone={partyTones[one.state]}
            label={text.parties.states[one.state]}
            dot={one.state === "well"}
          />
        }
        note={`${one.place} · ${one.purpose}`}
      />
    ),
  },
  {
    key: "checks",
    label: text.parties.columns.checks,
    width: "30%",
    cell: (one) => {
      const beats = checksOf(one);
      return (
        <Heartbeat
          beats={beats}
          label={`${text.parties.columns.checks}: ${beats.filter((beat) => beat.tone === "wrong").length} ${text.parties.checks.missed.toLowerCase()}`}
        />
      );
    },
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

export function Parties() {
  const query = useQueryOf("/field-parties");
  const typed = query.get("q") ?? "";
  const rows = parties.filter((one) =>
    `${one.name} ${one.place} ${one.purpose}`.toLowerCase().includes(typed.trim().toLowerCase()),
  );
  return (
    <ListPage
      title={text.parties.title}
      action={
        <Button kind="main" icon={Plus}>
          {text.parties.add}
        </Button>
      }
      search={{
        label: text.parties.search,
        value: typed,
        onChange: (value) => setQuery({ q: value }),
      }}
    >
      {rows.length > 0 ? (
        <Table
          label={text.parties.title}
          rows={rows}
          rowId={(one) => one.id}
          columns={partyColumns}
          actions={() => (
            <IconButton
              label={text.parties.call}
              icon={Radio}
              onClick={() => toast(text.parties.calling, { tone: "info" })}
            />
          )}
        />
      ) : (
        <NoMatch
          icon={SearchX}
          title={text.palette.empty}
          clear={{ label: text.clear, onClear: () => setQuery({ q: null }) }}
        />
      )}
    </ListPage>
  );
}
