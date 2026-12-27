import {
  actions,
  experimentOf,
  format,
  type Sample,
  text,
  useExperiments,
  useSamples,
} from "@openlinkos/livery-example";
import { TestTubeIcon } from "@phosphor-icons/react";
import { Button } from "../components/button";
import { Search } from "../components/field";
import { Link } from "../components/link";
import { BulkBar, type Column, Large, List, RowName } from "../components/list";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { NoMatch, Nothing } from "../recipes/states";
import { sampleGroups } from "./kinds";
import { NoRecord } from "./no-record";
import { RecordForm } from "./record-form";
import { useRows } from "./rows";

const words = text.samples;

export function Samples() {
  const samples = useSamples();
  const experiments = useExperiments();
  const sourceOf = (one: Sample) => experimentOf(one.source, experiments)?.name ?? one.source;
  const columns: Column<Sample>[] = [
    {
      key: "name",
      label: words.columns.name,
      sort: (one) => one.name,
      cell: (one) => (
        <RowName with={one.id} note={one.place}>
          {one.name}
        </RowName>
      ),
    },
    {
      key: "source",
      label: words.columns.source,
      width: "26%",
      from: "medium",
      sort: sourceOf,
      cell: (one) => <Link to={`/experiments/${one.source}`}>{sourceOf(one)}</Link>,
    },
    {
      key: "taken",
      label: words.columns.taken,
      width: "130px",
      end: true,
      from: "medium",
      sort: (one) => one.taken,
      cell: (one) => format.date(one.taken),
    },
    {
      key: "weight",
      label: words.columns.weight,
      width: "170px",
      end: true,
      phone: "end",
      sort: (one) => one.weight,
      cell: (one) => (
        <Large>
          {format.number(one.weight)}
          <small>g</small>
        </Large>
      ),
    },
  ];
  const rows = useRows({
    page: "/samples",
    label: words.title,
    all: samples,
    columns,
    // A kind of which there is no sample is not worth a strip, because a kind asks nobody for anything.
    groups: sampleGroups.filter((group) => samples.some((one) => one.kind === group.key)),
    groupOf: (one) => one.kind,
    words: (one) => `${one.id} ${one.name} ${one.place} ${sourceOf(one)}`,
    name: (one) => one.name,
    brief: (one) => one.place,
  });
  const { to: _to, ...list } = rows.list;
  return (
    <ListPage
      title={words.title}
      find={samples.length > 0 && <Search label={words.search} {...rows.find} />}
      answers={
        <Button kind="main" to="/samples/new">
          {words.add}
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
              kind="danger"
              onClick={() => {
                const undos = rows.ticked.map(actions.removeSample);
                rows.untick();
                toast(words.removed, {
                  undo: {
                    label: text.undo,
                    onUndo: () => {
                      for (const undo of undos.toReversed()) undo();
                    },
                  },
                });
              }}
            >
              {words.remove}
            </Button>
          </BulkBar>
        )
      }
      open={
        rows.form ? (
          <RecordForm key={rows.form.key} form={rows.form} back={words.title} />
        ) : (
          rows.id && <NoRecord page="/samples" />
        )
      }
    >
      {samples.length === 0 ? (
        <Nothing icon={TestTubeIcon} title={words.empty}>
          {words.emptyWhat}
        </Nothing>
      ) : rows.found.length === 0 ? (
        <NoMatch title={text.palette.empty} clear={text.clear} onClear={rows.clear}>
          {words.search}
        </NoMatch>
      ) : (
        <List {...list} ticked={rows.ticks} />
      )}
    </ListPage>
  );
}
