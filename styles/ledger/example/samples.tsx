import {
  actions,
  experimentOf,
  format,
  type Sample,
  text,
  useExperiments,
  useSamples,
} from "@openlinkos/livery-example";
import { Plus, SearchX, TestTubes, Trash2 } from "lucide-react";
import { ButtonLink, IconButton } from "../components/button";
import { Mark } from "../components/mark";
import { type Column, Name, Table } from "../components/table";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { NoMatch, Nothing } from "../recipes/states";
import { sampleKinds } from "./kinds";
import { useRows } from "./rows";

const words = text.samples;

const columnsOf = (sourceOf: (one: Sample) => string): Column<Sample>[] => [
  {
    key: "name",
    label: words.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <Name
        name={one.name}
        mark={<Mark {...sampleKinds[one.kind]} label={words.kinds[one.kind]} />}
        note={`${one.id} · ${one.place}`}
      />
    ),
  },
  {
    key: "source",
    label: words.columns.source,
    from: "narrow",
    sort: sourceOf,
    cell: sourceOf,
  },
  {
    key: "taken",
    label: words.columns.taken,
    align: "end",
    sort: (one) => one.taken,
    cell: (one) => <time>{format.date(one.taken)}</time>,
  },
  {
    key: "weight",
    label: words.columns.weight,
    align: "end",
    phone: "beside",
    sort: (one) => one.weight,
    cell: (one) => `${format.number(one.weight)} g`,
  },
];

export function Samples() {
  const samples = useSamples();
  const experiments = useExperiments();
  const sourceOf = (one: Sample) => experimentOf(one.source, experiments)?.name ?? one.source;
  const columns = columnsOf(sourceOf);
  const list = useRows("/samples", samples, columns, {
    words: (one) => `${one.id} ${one.name} ${one.place} ${sourceOf(one)}`,
  });
  return (
    <ListPage
      title={words.title}
      action={
        <ButtonLink kind="main" icon={Plus} to="/samples/new">
          {words.add}
        </ButtonLink>
      }
      search={
        samples.length > 0
          ? { label: words.search, value: list.typed, onChange: list.setTyped }
          : undefined
      }
    >
      {samples.length === 0 && (
        <Nothing icon={TestTubes} title={words.empty} what={words.emptyWhat} />
      )}
      {samples.length > 0 && list.rows.length === 0 && (
        <NoMatch
          icon={SearchX}
          title={text.palette.empty}
          clear={{ label: text.clear, onClear: () => list.setTyped("") }}
        />
      )}
      {list.rows.length > 0 && (
        <Table
          label={words.title}
          rows={list.rows}
          rowId={(one) => one.id}
          columns={columns}
          {...list.order}
          actions={(one) => (
            <IconButton
              label={`${words.remove} ${one.name}`}
              icon={Trash2}
              onClick={() => {
                const undo = actions.removeSample(one.id);
                toast(words.removed, { undo: { label: text.undo, onUndo: undo } });
              }}
            />
          )}
        />
      )}
    </ListPage>
  );
}
