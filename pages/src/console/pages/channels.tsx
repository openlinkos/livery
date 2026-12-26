import {
  Button,
  Callout,
  Card,
  Checkbox,
  Drawer,
  EmptyState,
  FactList,
  Field,
  Form,
  Grid,
  IconButton,
  Page,
  PageHeader,
  SecretInput,
  Section,
  Skeleton,
  Switch,
  TextInput,
  Time,
  toast,
} from "@openlinkos/livery";
import { useState } from "react";
import { useWords } from "../copy.ts";
import type { Channel, ChannelKind } from "../data/channels.ts";
import { exampleToken } from "../data/vault.ts";
import { channelsWords } from "../words/channels.ts";
import { sharedWords } from "../words/shared.ts";

export interface ChannelsPageProps {
  readonly channels: readonly Channel[];
  readonly available: readonly ChannelKind[];
  readonly busy?: boolean;
  readonly defaultOpen?: string;
  readonly onSave: (id: string, data: FormData) => void;
  /** Says whether the test was sent. */
  readonly onTest: (id: string) => Promise<boolean>;
  /** Leads to the other service, which asks for permission. */
  readonly onConnect: (kind: ChannelKind) => void;
}

const icons = {
  mail: "mail",
  chat: "message",
  phone: "phone",
  webhook: "api",
  calendar: "calendar",
} as const;

export function ChannelsPage(props: ChannelsPageProps) {
  const { channels, available, busy = false, defaultOpen, onSave, onTest, onConnect } = props;
  const words = useWords(channelsWords);
  const shared = useWords(sharedWords);
  const [open, setOpen] = useState(defaultOpen);
  const [changed, setChanged] = useState(false);
  const channel = channels.find(({ id }) => id === open);
  const expired = channels.find(({ problem }) => problem === "expired");
  const close = () => {
    setOpen(undefined);
    setChanged(false);
  };
  const ways = (
    <Grid>
      {available.map((kind) => (
        <Card
          key={kind}
          icon={icons[kind]}
          title={words.kinds[kind][0]}
          actions={<Button onPress={() => onConnect(kind)}>{words.connect}</Button>}
        >
          {words.kinds[kind][1]}
        </Card>
      ))}
    </Grid>
  );
  return (
    <Page header={<PageHeader title={words.title} description={words.facts} />}>
      {expired && (
        <Callout
          status="warning"
          title={words.expiredTitle}
          actions={<Button onPress={() => onConnect(expired.kind)}>{words.reconnect}</Button>}
        >
          {words.expiredText}
        </Callout>
      )}
      {busy && <Skeleton shape="cards" count={6} label={words.title} />}
      {!busy && channels.length === 0 && (
        <EmptyState
          reason="nothing-yet"
          icon="notification"
          title={words.noneTitle}
          description={words.noneText}
        />
      )}
      {channels.length > 0 && (
        <Grid>
          {channels.map(({ id, name, kind, target, on, problem, sent, last, rules }) => (
            <Card
              key={id}
              icon={icons[kind]}
              title={name}
              description={target}
              status={problem ? "warning" : on ? "success" : "neutral"}
              statusLabel={problem ? words.expired : on ? words.on : words.off}
              actions={
                <IconButton icon="edit" label={words.edit(name)} onPress={() => setOpen(id)} />
              }
            >
              <FactList
                items={[
                  { id: "sent", label: words.sent, value: words.count(sent) },
                  { id: "last", label: words.last, value: last ? <Time at={last} /> : words.never },
                  { id: "rules", label: words.rules, value: words.count(rules) },
                ]}
              />
            </Card>
          ))}
        </Grid>
      )}
      {!busy && (channels.length > 0 ? <Section title={words.more}>{ways}</Section> : ways)}
      <Drawer
        open={channel !== undefined}
        onOpenChange={close}
        changed={changed}
        title={channel?.name ?? ""}
        description={channel && words.kinds[channel.kind][1]}
        actions={
          <>
            <Button submit intent="primary">
              {words.save}
            </Button>
            <Button
              onPress={async () => {
                if (channel && (await onTest(channel.id))) {
                  toast({ title: words.tested(channel.name) });
                }
              }}
            >
              {words.test}
            </Button>
            <Button onPress={close} emphasis="quiet">
              {shared.cancel}
            </Button>
          </>
        }
      >
        {channel && (
          <Form
            onSubmit={(data) => {
              onSave(channel.id, data);
              setOpen(undefined);
              setChanged(false);
            }}
          >
            <Switch
              name="use"
              label={words.use}
              description={words.useText}
              defaultValue={channel.on}
              onValueChange={() => setChanged(true)}
            />
            <Field label={words.name} required>
              <TextInput
                name="name"
                defaultValue={channel.name}
                onValueChange={() => setChanged(true)}
              />
            </Field>
            <Field label={words.address} required>
              <TextInput
                name="address"
                defaultValue={channel.target}
                onValueChange={() => setChanged(true)}
              />
            </Field>
            {channel.kind === "webhook" && (
              <Field label={words.secret} help={words.secretHelp}>
                <SecretInput type="token" name="secret" readOnly value={exampleToken} />
              </Field>
            )}
            <Checkbox
              name="severe"
              label={words.severe}
              description={words.severeText}
              onValueChange={() => setChanged(true)}
            />
          </Form>
        )}
      </Drawer>
    </Page>
  );
}
