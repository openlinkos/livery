import { Archive } from "lucide-react";
import { useMemo } from "react";
import { useQuery } from "../app/router";
import { borrowerOf, known, useStore } from "../app/store";
import { KindMark } from "../components/KindMark";
import { ObjectStateMark } from "../components/states";
import { Field } from "../ledger/components/field";
import { Heartbeat } from "../ledger/components/heartbeat";
import { Select } from "../ledger/components/select";
import { type Column, Name, Table } from "../ledger/components/table";
import { ListPage } from "../ledger/recipes/list-page";
import { NoMatch } from "../ledger/recipes/states";
import { listObjects, type ObjectRow, objectFilters, sortOf } from "../logic/lists";
import { beatsInWords, objectBeats, objectStateOrder } from "../logic/loans";
import type { Kind, Loan } from "../logic/types";
import { kinds, money, objectStates, shortDay } from "../logic/words";

const { today, objects } = known;
const allKinds = Object.keys(kinds) as Kind[];

const placeOf = ({ object, loan }: ObjectRow) => {
  const borrower = loan && loan.stage !== "packed" ? borrowerOf(loan.borrowerId) : undefined;
  return borrower ? `${borrower.name}, ${borrower.city}` : loan ? "Packing room" : object.place;
};

const columnsFor = (loans: Loan[]): Column<ObjectRow>[] => [
  {
    key: "object",
    label: "Object",
    width: "36%",
    sort: ({ object }) => object.name,
    cell: ({ object }) => (
      <Name
        name={object.name}
        to={`/objects/${object.id}`}
        mark={<KindMark kind={object.kind} />}
        state={<ObjectStateMark object={object} loans={loans} />}
        note={`${object.id}, ${object.maker}, ${object.made}`}
      />
    ),
  },
  {
    key: "weeks",
    label: "Last 26 weeks",
    from: "narrow",
    phone: "under",
    cell: ({ object }) => {
      const beats = objectBeats(object, loans, today);
      return (
        <Heartbeat
          beats={beats}
          label={beatsInWords(beats, {
            fine: "in its place",
            away: "lent",
            partly: "in treatment",
            wrong: "late",
          })}
        />
      );
    },
  },
  {
    key: "place",
    label: "Where it is",
    from: "medium",
    phone: "under",
    width: "23%",
    sort: placeOf,
    cell: placeOf,
  },
  {
    key: "back",
    label: "Back on",
    align: "end",
    from: "wide",
    phone: "hide",
    width: "9%",
    sort: ({ loan }) => loan?.to ?? null,
    cell: ({ loan }) => (loan ? shortDay(loan.to, today) : "–"),
  },
  {
    key: "value",
    label: "Valued at",
    align: "end",
    from: "narrow",
    phone: "beside",
    width: "10%",
    sort: ({ object }) => object.value,
    cell: ({ object }) => money(object.value),
  },
];

export function ObjectsPage() {
  const { loans } = useStore();
  const [query, change] = useQuery("/objects");
  const filters = objectFilters(query, allKinds);
  const { rows, counts } = listObjects(objects, loans, filters, today);
  const columns = useMemo(() => columnsFor(loans), [loans]);
  const sorted = sortOf(
    query,
    columns.filter((column) => column.sort).map((column) => column.key),
  );
  const on = [filters.kind, filters.lent].filter(Boolean).length;
  return (
    <ListPage
      title="Objects"
      search={{
        label: "Search objects",
        value: filters.typed,
        onChange: (typed) => change({ q: typed }, "replace"),
      }}
      filters={{
        label: "Filters",
        on,
        clear: { label: "Clear filters", onClear: () => change({ kind: null, lent: null }) },
        content: (
          <>
            <Field label="Kind">
              <Select
                options={[
                  { value: "", label: "All kinds" },
                  ...allKinds.map((kind) => ({
                    value: kind,
                    label: kinds[kind],
                    lead: <KindMark kind={kind} size="small" />,
                  })),
                ]}
                value={filters.kind ?? ""}
                onChange={(kind) => change({ kind })}
              />
            </Field>
            <Field label="Lent before">
              <Select
                options={[
                  { value: "", label: "Any number of times" },
                  { value: "never", label: "Never" },
                  { value: "often", label: "More than once" },
                ]}
                value={filters.lent ?? ""}
                onChange={(lent) => change({ lent })}
              />
            </Field>
          </>
        ),
      }}
      counts={{
        label: "Objects by state",
        chosen: filters.state,
        onChoose: (state) => change({ state }),
        counts: objectStateOrder.map((state) => ({
          key: state,
          label: objectStates[state].label,
          tone: objectStates[state].tone,
          value: counts[state],
        })),
      }}
    >
      {rows.length === 0 ? (
        <NoMatch
          icon={Archive}
          title="No object matches"
          what="The search and the filters leave nothing."
          clear={{
            label: "Show all objects",
            onClear: () => change({ state: null, q: null, kind: null, lent: null }),
          }}
        />
      ) : (
        <Table
          label="Objects"
          rows={rows}
          rowId={({ object }) => object.id}
          columns={columns}
          open={({ object }) => `/objects/${object.id}`}
          sorted={sorted}
          onSort={(next) => change({ sort: next && `${next.down ? "-" : ""}${next.key}` })}
        />
      )}
    </ListPage>
  );
}
