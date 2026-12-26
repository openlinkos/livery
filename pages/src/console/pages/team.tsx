import {
  Button,
  Card,
  Combobox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  FactList,
  Field,
  FilterBar,
  type FilterValue,
  Form,
  Grid,
  IconButton,
  Identity,
  IdentityGroup,
  Inline,
  Menu,
  Page,
  PageHeader,
  RadioGroup,
  Section,
  Stack,
  StatusBadge,
  Table,
  type TableColumn,
  Tag,
  Textarea,
  Time,
  toast,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { number, useWords } from "../copy.ts";
import type { Invitation, Person, Team } from "../data/people.ts";
import { sharedWords } from "../words/shared.ts";
import { teamWords } from "../words/team.ts";

export interface TeamPageProps {
  readonly people: readonly Person[];
  readonly teams: readonly Team[];
  readonly invitations: readonly Invitation[];
  readonly defaultInviting?: boolean;
  /** The one that is about to be removed. */
  readonly defaultRemoving?: Person;
  readonly onInvite: (data: FormData) => void;
  readonly onChange: (id: string) => void;
  readonly onRemove: (id: string) => void;
  readonly onWithdraw: (email: string) => void;
  /** Says whether it was sent. */
  readonly onSendAgain: (email: string) => Promise<boolean>;
  readonly onNewGroup: () => void;
}

const roles = ["owner", "admin", "operator", "viewer"] as const;

export function TeamPage(props: TeamPageProps) {
  const { people, teams, invitations, defaultInviting = false } = props;
  const { onInvite, onChange, onRemove, onWithdraw, onSendAgain, onNewGroup } = props;
  const words = useWords(teamWords);
  const shared = useWords(sharedWords);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterValue>({});
  const [inviting, setInviting] = useState(defaultInviting);
  const [removing, setRemoving] = useState(props.defaultRemoving);
  const nameOf = useMemo(() => new Map(teams.map(({ id, name }) => [id, name])), [teams]);

  const columns = useMemo(
    (): readonly TableColumn<Person>[] => [
      {
        id: "name",
        label: words.name,
        cell: ({ name, email }) => <Identity label={name} description={email} />,
        sortValue: ({ name }) => name,
      },
      { id: "role", label: words.role, cell: ({ role }) => shared.role[role] },
      {
        id: "teams",
        label: words.teams,
        cell: ({ teams: own }) => (
          <Inline gap="tight">
            {own.map((id) => (
              <Tag key={id} label={nameOf.get(id) ?? id} />
            ))}
          </Inline>
        ),
      },
      {
        id: "factor",
        label: words.factor,
        cell: ({ secondFactor }) => (
          <StatusBadge
            status={secondFactor ? "success" : "warning"}
            label={secondFactor ? words.on : words.off}
          />
        ),
      },
      {
        id: "seen",
        label: words.seen,
        cell: ({ lastSeen }) => (lastSeen ? <Time at={lastSeen} /> : words.never),
        sortValue: ({ lastSeen }) => lastSeen,
      },
    ],
    [words, shared, nameOf],
  );
  const found = useMemo(() => {
    const wanted = search.toLowerCase();
    return people.filter(
      ({ name, email, role, teams: own, secondFactor }) =>
        `${name} ${email}`.toLowerCase().includes(wanted) &&
        (filters.role?.includes(role) ?? true) &&
        (filters.team?.some((id) => own.includes(id)) ?? true) &&
        (filters.factor?.includes(secondFactor ? "on" : "off") ?? true),
    );
  }, [people, search, filters]);

  return (
    <Page
      header={
        <PageHeader
          title={words.title}
          description={words.facts(people.length, invitations.length)}
          actions={
            <Button intent="primary" icon="add" onPress={() => setInviting(true)}>
              {words.invite}
            </Button>
          }
        />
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
              id: "role",
              label: words.role,
              options: roles.map((id) => ({ id, label: shared.role[id] })),
            },
            {
              id: "team",
              label: words.team,
              options: teams.map(({ id, name }) => ({ id, label: name })),
            },
            {
              id: "factor",
              label: words.factor,
              single: true,
              options: [
                { id: "on", label: words.on },
                { id: "off", label: words.off },
              ],
            },
          ]}
        />
        <Table
          label={words.title}
          rows={found}
          columns={columns}
          rowActions={(person) => (
            <Menu
              trigger={<IconButton icon="more" label={shared.more(person.name)} />}
              items={[
                {
                  id: "change",
                  label: words.change,
                  icon: "edit",
                  onPress: () => onChange(person.id),
                },
                {
                  id: "remove",
                  label: words.remove,
                  icon: "remove",
                  intent: "danger",
                  disabled: person.role === "owner",
                  onPress: () => setRemoving(person),
                },
              ]}
            />
          )}
          empty={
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
          }
        />
      </Stack>
      {invitations.length > 0 && (
        <Section title={words.invitations} description={words.invitationsText}>
          <Table
            label={words.invitations}
            rows={invitations}
            columns={[
              { id: "email", label: words.email, cell: ({ email }) => email },
              { id: "role", label: words.role, cell: ({ role }) => shared.role[role] },
              { id: "by", label: words.by, cell: ({ by }) => by },
              { id: "expires", label: words.expires, cell: ({ expires }) => <Time at={expires} /> },
            ]}
            rowActions={({ email }) => (
              <Menu
                trigger={<IconButton icon="more" label={shared.more(email)} />}
                items={[
                  {
                    id: "again",
                    label: words.again,
                    icon: "send",
                    onPress: async () => {
                      if (await onSendAgain(email)) toast({ title: words.sent(email) });
                    },
                  },
                  {
                    id: "withdraw",
                    label: words.withdraw,
                    icon: "delete",
                    intent: "danger",
                    onPress: () => onWithdraw(email),
                  },
                ]}
              />
            )}
          />
        </Section>
      )}
      <Section
        title={words.groups}
        description={words.groupsText}
        actions={
          <Button icon="add" onPress={onNewGroup}>
            {words.newGroup}
          </Button>
        }
      >
        <Grid>
          {teams.map(({ id, name, members, machines }) => (
            <Card key={id} title={name} icon="people" href={`/team/${id}`}>
              <IdentityGroup
                label={words.members}
                items={people
                  .filter(({ teams: own }) => own.includes(id))
                  .slice(0, 5)
                  .map((person) => ({ id: person.id, label: person.name }))}
                count={members}
              />
              <FactList
                items={[
                  { id: "members", label: words.members, value: number(members) },
                  { id: "machines", label: words.machines, value: number(machines) },
                ]}
              />
            </Card>
          ))}
        </Grid>
      </Section>
      <Dialog
        open={inviting}
        onOpenChange={setInviting}
        title={words.inviteTitle}
        description={words.inviteText}
        width="regular"
        actions={
          <>
            <Button submit intent="primary">
              {words.send}
            </Button>
            <Button onPress={() => setInviting(false)}>{shared.cancel}</Button>
          </>
        }
      >
        <Form
          onSubmit={(data) => {
            onInvite(data);
            setInviting(false);
          }}
        >
          <Field label={words.addresses} help={words.addressesHelp} required>
            <Textarea name="addresses" placeholder="ada@example.com, lin@example.com" />
          </Field>
          <Field label={words.rolePick} required>
            <RadioGroup
              name="role"
              defaultValue="operator"
              items={(["admin", "operator", "viewer"] as const).map((id) => ({
                id,
                label: shared.role[id],
                description: words.roles[id],
              }))}
            />
          </Field>
          <Field label={words.teamsPick}>
            <Combobox
              multiple
              name="teams"
              defaultValue={["depots"]}
              items={teams.map(({ id, name }) => ({ id, label: name }))}
            />
          </Field>
        </Form>
      </Dialog>
      <ConfirmDialog
        open={removing !== undefined}
        onOpenChange={() => setRemoving(undefined)}
        title={words.removeTitle(removing?.name ?? "")}
        description={words.removeText}
        items={[
          { id: "sessions", label: words.lost.sessions, count: 2 },
          { id: "tokens", label: words.lost.tokens, count: 3 },
          { id: "rules", label: words.lost.rules, count: 1 },
        ]}
        action={words.removeAction}
        onConfirm={() => removing && onRemove(removing.id)}
      />
    </Page>
  );
}

/** For those who may not see the team. The page says who can change that. */
export function TeamClosedPage({ onAsk }: { readonly onAsk: () => void }) {
  const words = useWords(teamWords);
  return (
    <Page>
      <EmptyState
        reason="no-access"
        title={words.noAccess}
        description={words.noAccessText}
        actions={
          <>
            <Button intent="primary" onPress={onAsk}>
              {words.ask}
            </Button>
            <Button href="/">{words.back}</Button>
          </>
        }
      />
    </Page>
  );
}
