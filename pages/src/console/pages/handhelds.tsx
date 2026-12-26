import {
  Amount,
  Button,
  EmptyState,
  FilterBar,
  type FilterValue,
  IconButton,
  Identity,
  Menu,
  Page,
  PageHeader,
  Stack,
  StatusBadge,
  Table,
  type TableColumn,
  Time,
  toast,
} from "@openlinkos/livery";
import { useCallback, useMemo, useState } from "react";
import { handheldStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import { depots, type Handheld } from "../data/handhelds.ts";
import { handheldsWords } from "../words/handhelds.ts";
import { sharedWords } from "../words/shared.ts";

export type HandheldCommand = "ring" | "restart" | "lock";

export interface HandheldsPageProps {
  readonly handhelds: readonly Handheld[];
  /** They are on their way. */
  readonly busy?: boolean;
  /** Opens the camera, to pair the one whose code it sees. */
  readonly onPair: () => void;
  /** Opens the camera, and gives the name of the one whose code it saw. */
  readonly onFind: () => Promise<string>;
  /** Says whether the handheld has it. */
  readonly onCommand: (id: string, command: HandheldCommand) => Promise<boolean>;
  readonly defaultFavorites?: readonly string[];
}

const urgency = ["silent", "low", "locked", "ready"] as const;

export function HandheldsPage({
  handhelds,
  busy = false,
  onPair,
  onFind,
  onCommand,
  defaultFavorites = [],
}: HandheldsPageProps) {
  const words = useWords(handheldsWords);
  const shared = useWords(sharedWords);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterValue>({});
  const [favorites, setFavorites] = useState(defaultFavorites);

  const columns = useMemo(
    (): readonly TableColumn<Handheld>[] => [
      {
        id: "name",
        label: words.name,
        cell: ({ name, model }) => (
          <Identity kind="thing" icon="phone" label={name} description={model} />
        ),
      },
      {
        id: "condition",
        label: words.condition,
        cell: ({ condition }) => (
          <StatusBadge status={handheldStatus[condition]} label={words.conditions[condition]} />
        ),
      },
      { id: "depot", label: words.depot, cell: ({ depot }) => depot },
      {
        id: "holder",
        label: words.holder,
        cell: ({ holder }) => (holder ? <Identity kind="person" label={holder} /> : words.charger),
      },
      {
        id: "battery",
        label: words.battery,
        kind: "number",
        cell: ({ battery }) => battery !== null && <Amount value={battery} measure="percent" />,
      },
      {
        id: "scans",
        label: words.scans,
        kind: "number",
        cell: ({ scans }) => <Amount value={scans} />,
      },
      { id: "seen", label: words.seen, cell: ({ seen }) => <Time at={seen} />, optional: true },
    ],
    [words],
  );

  const actions = useCallback(
    ({ id, name }: Handheld) => {
      const send = async (command: HandheldCommand) => {
        if (await onCommand(id, command)) toast({ title: words.sent[command](name) });
      };
      const isFavorite = favorites.includes(id);
      return (
        <>
          <IconButton
            icon="favorite"
            label={words.favorite(name)}
            toggle={isFavorite ? "on" : "off"}
            onPress={() =>
              setFavorites(isFavorite ? favorites.filter((one) => one !== id) : [...favorites, id])
            }
          />
          <Menu
            trigger={<IconButton icon="command" label={words.commands(name)} />}
            items={[
              { id: "ring", label: words.ring, icon: "notification", onPress: () => send("ring") },
              {
                id: "restart",
                label: words.restart,
                icon: "refresh",
                onPress: () => send("restart"),
              },
              { id: "lock", label: words.lock, icon: "lock", onPress: () => send("lock") },
            ]}
          />
        </>
      );
    },
    [words, favorites, onCommand],
  );

  // First those that a person keeps at the top, then what needs somebody.
  const found = useMemo(() => {
    const wanted = search.toLowerCase();
    const place = ({ id, condition }: Handheld) =>
      favorites.includes(id) ? -1 : urgency.indexOf(condition);
    return handhelds
      .filter(
        ({ name, holder, depot, condition }) =>
          [name, holder ?? ""].some((text) => text.toLowerCase().includes(wanted)) &&
          (filters.depot?.includes(depot) ?? true) &&
          (filters.condition?.includes(condition) ?? true),
      )
      .toSorted((one, other) => place(one) - place(other));
  }, [handhelds, search, filters, favorites]);

  const count = (key: "depot" | "condition", value: string) =>
    handhelds.filter((handheld) => handheld[key] === value).length;
  const isNew = handhelds.length === 0 && !busy;
  const pair = (
    <Button intent="primary" icon="add" onPress={onPair}>
      {words.pair}
    </Button>
  );

  return (
    <Page
      header={
        <PageHeader
          title={words.title}
          description={
            handhelds.length > 0 && words.facts(handhelds.length, count("condition", "silent"))
          }
          actions={
            !isNew && (
              <>
                <IconButton
                  icon="scan"
                  label={words.find}
                  emphasis="normal"
                  onPress={async () => setSearch(await onFind())}
                />
                {pair}
              </>
            )
          }
        />
      }
    >
      {isNew ? (
        <EmptyState
          reason="nothing-yet"
          icon="phone"
          title={words.noneTitle}
          description={words.noneText}
          actions={pair}
        />
      ) : (
        <Stack>
          <FilterBar
            label={words.filter}
            searchLabel={words.search}
            search={search}
            onSearchChange={setSearch}
            value={filters}
            onValueChange={setFilters}
            count={busy ? undefined : found.length}
            items={[
              {
                id: "condition",
                label: words.condition,
                options: urgency.map((id) => ({
                  id,
                  label: words.conditions[id],
                  count: count("condition", id),
                })),
              },
              {
                id: "depot",
                label: words.depot,
                options: depots.map((id) => ({ id, label: id, count: count("depot", id) })),
              },
            ]}
          />
          <Table
            label={words.title}
            rows={found}
            columns={columns}
            rowActions={actions}
            busy={busy}
            empty={
              <EmptyState
                reason="no-match"
                title={words.noMatch}
                description={words.noMatchText}
                actions={
                  <Button
                    onPress={() => {
                      setSearch("");
                      setFilters({});
                    }}
                  >
                    {shared.clearFilters}
                  </Button>
                }
              />
            }
          />
        </Stack>
      )}
    </Page>
  );
}
