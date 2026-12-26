import {
  Breadcrumb,
  Button,
  Callout,
  Code,
  CodeBlock,
  ConfirmDialog,
  EmptyState,
  FactList,
  Field,
  FilterBar,
  type FilterValue,
  Form,
  IconButton,
  Identity,
  Inline,
  Menu,
  OneTimeCodeInput,
  Page,
  PageHeader,
  SecretInput,
  Section,
  Split,
  Stack,
  Table,
  type TableColumn,
  Tag,
  Time,
  Tree,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { useWords } from "../copy.ts";
import type { Folder, Secret, trackingReadings } from "../data/vault.ts";
import { sharedWords } from "../words/shared.ts";
import { vaultWords } from "../words/vault.ts";

const icons = {
  password: "key",
  key: "api",
  certificate: "certificate",
  note: "document",
} as const;

export interface VaultPageProps {
  readonly secrets: readonly Secret[];
  readonly folders: readonly Folder[];
  readonly counts: ReadonlyMap<string, number>;
  readonly defaultFolder?: string;
  /** The folders that a person comes back to. */
  readonly defaultFavourites?: readonly string[];
  readonly defaultFilters?: FilterValue;
  readonly onAdd: () => void;
  readonly onImport: () => void;
  readonly onFavourite: (folder: string, on: boolean) => void;
  readonly onFolder: (folder: string, action: "add" | "rename" | "share") => void;
}

export function VaultPage(props: VaultPageProps) {
  const { secrets, folders, counts, defaultFolder = null, defaultFilters = {} } = props;
  const { onAdd, onImport, onFavourite, onFolder } = props;
  const words = useWords(vaultWords);
  const shared = useWords(sharedWords);
  const [folder, setFolder] = useState<string | null>(defaultFolder);
  const [favourites, setFavourites] = useState(props.defaultFavourites ?? []);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(defaultFilters);
  const columns = useMemo(
    (): readonly TableColumn<Secret>[] => [
      {
        id: "name",
        label: words.name,
        cell: ({ name, kind, account }) => (
          <Identity
            kind="thing"
            icon={icons[kind]}
            label={name}
            description={account ?? words.kinds[kind]}
          />
        ),
        sortValue: ({ name }) => name,
      },
      {
        id: "readers",
        label: words.readers,
        cell: ({ readers }) => (
          <Inline gap="tight">
            {readers.map((reader) => (
              <Tag key={reader} label={reader} />
            ))}
          </Inline>
        ),
      },
      {
        id: "changed",
        label: words.changed,
        cell: ({ changed }) => <Time at={changed} />,
        sortValue: ({ changed }) => changed,
      },
      {
        id: "expires",
        label: words.expires,
        cell: ({ expires }) => expires && <Time at={expires} />,
        sortValue: ({ expires }) => expires,
      },
    ],
    [words],
  );
  const found = useMemo(() => {
    const inside = folders.filter(({ parent }) => parent === folder).map(({ id }) => id);
    const wanted = search.toLowerCase();
    return secrets.filter(
      ({ name, account, kind, folder: own }) =>
        (folder === null || own === folder || inside.includes(own)) &&
        `${name} ${account ?? ""}`.toLowerCase().includes(wanted) &&
        (filters.kind?.includes(kind) ?? true),
    );
  }, [secrets, folders, folder, search, filters]);
  const add = (
    <Button intent="primary" icon="add" onPress={onAdd}>
      {words.add}
    </Button>
  );
  if (secrets.length === 0) {
    return (
      <Page header={<PageHeader title={words.title} />}>
        <EmptyState
          reason="nothing-yet"
          icon="vault"
          title={words.noneTitle}
          description={words.noneText}
          actions={
            <>
              {add}
              <Button icon="upload" onPress={onImport}>
                {words.bringIn}
              </Button>
            </>
          }
        />
      </Page>
    );
  }
  return (
    <Page
      header={
        <PageHeader title={words.title} description={words.facts(secrets.length)} actions={add} />
      }
    >
      <Split
        sidePosition="start"
        sideWidth="quarter"
        side={
          <Section title={words.folders}>
            <Tree
              label={words.folders}
              items={folders.map(({ id, name, parent }) => ({
                id,
                label: name,
                icon: "folder",
                count: counts.get(id) ?? 0,
                ...(parent && { parent }),
              }))}
              value={folder}
              onValueChange={setFolder}
              defaultOpenItems={["production"]}
              itemActions={({ id, label }) => {
                const isFavourite = favourites.includes(id);
                return (
                  <>
                    <IconButton
                      icon="favorite"
                      label={words.favourite(label)}
                      toggle={isFavourite ? "on" : "off"}
                      onPress={() => {
                        const others = favourites.filter((one) => one !== id);
                        setFavourites(isFavourite ? others : [...others, id]);
                        onFavourite(id, !isFavourite);
                      }}
                    />
                    <Menu
                      trigger={<IconButton icon="more" label={shared.more(label)} />}
                      items={[
                        {
                          id: "add",
                          label: words.newFolder,
                          icon: "add",
                          onPress: () => onFolder(id, "add"),
                        },
                        {
                          id: "rename",
                          label: words.rename,
                          icon: "edit",
                          onPress: () => onFolder(id, "rename"),
                        },
                        {
                          id: "share",
                          label: words.share,
                          icon: "people",
                          onPress: () => onFolder(id, "share"),
                        },
                      ]}
                    />
                  </>
                );
              }}
            />
          </Section>
        }
      >
        <Stack>
          <FilterBar
            label={words.filter}
            searchLabel={words.search}
            search={search}
            onSearchChange={setSearch}
            value={filters}
            onValueChange={setFilters}
            count={found.length}
            items={[
              {
                id: "kind",
                label: words.kind,
                options: (["password", "key", "certificate", "note"] as const).map((id) => ({
                  id,
                  label: words.kinds[id],
                })),
              },
            ]}
          />
          <Table
            label={words.title}
            rows={found}
            columns={columns}
            rowHref={({ id }) => `/vault/${id}`}
            defaultSort={{ column: "expires", direction: "ascending" }}
            empty={
              search || filters.kind ? (
                <EmptyState
                  reason="no-match"
                  title={words.noMatch}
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
              ) : (
                <EmptyState reason="nothing-yet" icon="folder" title={words.folderEmpty} />
              )
            }
          />
        </Stack>
      </Split>
    </Page>
  );
}

export interface SecretPageProps {
  readonly secret: Secret;
  /** What it is. The server gives it only when the page is opened, and writes that down. */
  readonly value: string;
  readonly folder: string;
  readonly readings: typeof trackingReadings;
  readonly onAct: (action: "edit" | "rotate" | "move" | "delete") => void;
}

export function SecretPage({ secret, value, folder, readings, onAct }: SecretPageProps) {
  const words = useWords(vaultWords);
  const [deleting, setDeleting] = useState(false);
  return (
    <Page
      header={
        <PageHeader
          breadcrumb={<Breadcrumb items={[{ id: "vault", label: words.title, href: "/vault" }]} />}
          icon={icons[secret.kind]}
          title={secret.name}
          description={
            <>
              {folder}
              {" · "}
              {words.last} {secret.read ? <Time at={secret.read} /> : words.never}
            </>
          }
          actions={
            <>
              <Menu
                trigger={<IconButton icon="more" label={words.more} emphasis="normal" />}
                items={[
                  {
                    id: "move",
                    label: words.move,
                    icon: "folder",
                    onPress: () => onAct("move"),
                  },
                  {
                    id: "remove",
                    label: words.remove,
                    icon: "delete",
                    intent: "danger",
                    onPress: () => setDeleting(true),
                  },
                ]}
              />
              <Button icon="edit" onPress={() => onAct("edit")}>
                {words.edit}
              </Button>
            </>
          }
        />
      }
    >
      <Callout
        status="warning"
        title={words.old}
        actions={
          <Button icon="refresh" onPress={() => onAct("rotate")}>
            {words.rotate}
          </Button>
        }
      >
        {words.oldText}
      </Callout>
      <Split
        gap="section"
        side={
          <Section title={words.about}>
            <FactList
              items={[
                { id: "folder", label: words.folder, value: folder },
                { id: "kind", label: words.kind, value: words.kinds[secret.kind] },
                {
                  id: "readers",
                  label: words.readers,
                  value: (
                    <Inline gap="tight">
                      {secret.readers.map((reader) => (
                        <Tag key={reader} label={reader} />
                      ))}
                    </Inline>
                  ),
                },
                {
                  id: "changed",
                  label: words.changed,
                  value: <Time at={secret.changed} format="day" />,
                },
                {
                  id: "expires",
                  label: words.expires,
                  value: secret.expires ? <Time at={secret.expires} /> : words.never,
                },
              ]}
            />
          </Section>
        }
      >
        <Stack gap="section">
          <Section title={words.secret}>
            <FactList
              items={[
                {
                  id: "account",
                  label: words.account,
                  value: secret.account && <Code copy>{secret.account}</Code>,
                },
                {
                  id: "secret",
                  label: words.secret,
                  value: <SecretInput label={words.secret} readOnly value={value} />,
                },
              ]}
            />
          </Section>
          <Section title={words.how} description={words.howText}>
            <CodeBlock
              kind="command"
              title={words.command}
              code={`tarnwick vault read "${secret.name}" --field password`}
            />
          </Section>
          <Section title={words.history}>
            <Table
              label={words.history}
              rows={readings}
              columns={[
                {
                  id: "who",
                  label: words.person,
                  cell: ({ by }) => <Identity kind={by.kind} label={by.name} />,
                },
                { id: "when", label: words.when, cell: ({ at }) => <Time at={at} /> },
                {
                  id: "from",
                  label: words.from,
                  cell: ({ address }) => <Code>{address}</Code>,
                },
              ]}
            />
          </Section>
        </Stack>
      </Split>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={words.removeTitle(secret.name)}
        description={words.removeText}
        action={words.removeAction}
        onConfirm={() => onAct("delete")}
      />
    </Page>
  );
}

/** Before the secrets are shown again after a while. */
export function VaultLockedPage({ onUnlock }: { readonly onUnlock: (code: string) => void }) {
  const words = useWords(vaultWords);
  return (
    <Page
      width="narrow"
      header={<PageHeader icon="lock" title={words.lockedTitle} description={words.lockedText} />}
    >
      <Form
        onSubmit={(data) => onUnlock(String(data.get("code")))}
        actions={
          <Button submit intent="primary" icon="unlock">
            {words.unlock}
          </Button>
        }
      >
        <Field label={words.code} required>
          <OneTimeCodeInput name="code" onValueCommit={onUnlock} />
        </Field>
      </Form>
    </Page>
  );
}
