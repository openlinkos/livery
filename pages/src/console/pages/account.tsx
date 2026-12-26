import {
  Button,
  Callout,
  Code,
  Dialog,
  FactList,
  Field,
  Form,
  IconButton,
  Identity,
  OneTimeCodeInput,
  Page,
  PageHeader,
  QrCode,
  SecretInput,
  Section,
  SegmentedControl,
  Select,
  Switch,
  Table,
  type TableColumn,
  Tag,
  type TerminalSettings,
  TextInput,
  Time,
  toast,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { useWords } from "../copy.ts";
import type { AccessToken, Session } from "../data/account.ts";
import { ago, days } from "../data/clock.ts";
import type { Person } from "../data/people.ts";
import { accountWords } from "../words/account.ts";
import { sharedWords } from "../words/shared.ts";

export interface Looks {
  /** `light`, `dark` or `system`. */
  readonly mode: string;
  /** `comfortable` or `compact`. */
  readonly density: string;
  readonly language: string;
  /** What `LiveryProvider` gets as `terminal`. */
  readonly terminal: TerminalSettings;
}

const textSizes = [11, 12, 13, 14, 15, 16, 18, 20];
const fonts = ["system", "legible", "narrow"] as const;
const palettes = ["dark", "light", "soft-dark", "soft-light", "contrast"] as const;
/** What stands in a list for what is left to the product. */
const asIs = "as-is";

export interface AccountPageProps {
  readonly account: Person;
  readonly sessions: readonly Session[];
  readonly tokens: readonly AccessToken[];
  /** What the authenticator app needs, while it is being set up. */
  readonly factor?: {
    readonly address: string;
    readonly secret: string;
    readonly refused?: boolean;
  };
  /** The secret of a token that was just created. */
  readonly newToken?: string;
  /** How the console looks for this person. */
  readonly looks: Looks;
  readonly onLooksChange: (looks: Looks) => void;
  /** Says whether it worked. */
  readonly onSaveProfile: (data: FormData) => Promise<boolean>;
  readonly onRemoveFactor: (id: string) => void;
  /** Says whether it worked. */
  readonly onEnd: (id: string) => Promise<boolean>;
  readonly onEndOthers: () => void;
  readonly onNewToken: () => void;
  readonly onRevoke: (id: string) => void;
}

export function AccountPage(props: AccountPageProps) {
  const { account, sessions, tokens, factor, newToken } = props;
  const {
    looks,
    onLooksChange,
    onSaveProfile,
    onRemoveFactor,
    onEnd,
    onEndOthers,
    onNewToken,
    onRevoke,
  } = props;
  const words = useWords(accountWords);
  const shared = useWords(sharedWords);
  const [editing, setEditing] = useState(false);
  const [changed, setChanged] = useState(false);
  const [settingUp, setSettingUp] = useState(factor !== undefined);
  const [showing, setShowing] = useState(newToken !== undefined);

  const setTerminal = (chosen: TerminalSettings) =>
    onLooksChange({ ...looks, terminal: { ...looks.terminal, ...chosen } });
  const edit = (open: boolean) => {
    setEditing(open);
    setChanged(false);
  };

  const sessionColumns = useMemo(
    (): readonly TableColumn<Session>[] => [
      { id: "device", label: words.device, cell: ({ device }) => device },
      { id: "place", label: words.place, cell: ({ place }) => place },
      { id: "address", label: words.address, cell: ({ address }) => <Code>{address}</Code> },
      {
        id: "used",
        label: words.used,
        cell: ({ used, own }) => (own ? <Tag label={words.own} /> : <Time at={used} />),
      },
    ],
    [words],
  );
  const tokenColumns = useMemo(
    (): readonly TableColumn<AccessToken>[] => [
      { id: "name", label: words.token, cell: ({ name }) => name },
      { id: "begins", label: words.begins, cell: ({ begins }) => <Code>{begins}</Code> },
      { id: "may", label: words.may, cell: ({ may }) => words.mays[may] },
      { id: "used", label: words.used, cell: ({ used }) => used && <Time at={used} /> },
      {
        id: "expires",
        label: words.expires,
        cell: ({ expires }) => (expires ? <Time at={expires} /> : words.never),
      },
    ],
    [words],
  );

  return (
    <Page width="regular" header={<PageHeader title={words.title} />}>
      <Section
        title={words.profile}
        actions={
          <Button icon="edit" onPress={() => setEditing(true)}>
            {words.edit}
          </Button>
        }
      >
        <FactList
          items={[
            { id: "name", label: words.name, value: account.name },
            { id: "email", label: words.email, value: account.email },
          ]}
        />
      </Section>
      <Section title={words.looks} description={words.looksText}>
        <Field label={words.mode} labelPosition="beside">
          <SegmentedControl
            value={looks.mode}
            onValueChange={(mode) => onLooksChange({ ...looks, mode })}
            items={[
              { id: "light", label: words.modes.light, icon: "light" },
              { id: "dark", label: words.modes.dark, icon: "dark" },
              { id: "system", label: words.modes.system, icon: "system" },
            ]}
          />
        </Field>
        <Field label={words.density} labelPosition="beside">
          <SegmentedControl
            value={looks.density}
            onValueChange={(density) => onLooksChange({ ...looks, density })}
            items={(["comfortable", "compact"] as const).map((id) => ({
              id,
              label: words.densities[id],
            }))}
          />
        </Field>
        <Field label={words.language} labelPosition="beside">
          <Select
            value={looks.language}
            onValueChange={(language) => onLooksChange({ ...looks, language })}
            items={[
              { id: "en", label: "English" },
              { id: "zh-CN", label: "简体中文" },
            ]}
          />
        </Field>
      </Section>
      <Section title={words.terminals} description={words.terminalsText}>
        <Field label={words.textSize} labelPosition="beside">
          <Select
            value={String(looks.terminal.textSize ?? asIs)}
            onValueChange={(size) => setTerminal({ textSize: size === asIs ? undefined : +size })}
            items={[
              { id: asIs, label: words.asIs },
              ...textSizes.map((size) => ({ id: String(size), label: words.pixels(size) })),
            ]}
          />
        </Field>
        <Field label={words.font} labelPosition="beside">
          <Select
            value={looks.terminal.font ?? asIs}
            onValueChange={(chosen) => setTerminal({ font: fonts.find((font) => font === chosen) })}
            items={[
              { id: asIs, label: words.asIs },
              ...fonts.map((id) => ({ id, label: words.fonts[id] })),
            ]}
          />
        </Field>
        <Field label={words.palette} labelPosition="beside">
          <Select
            value={looks.terminal.palette ?? asIs}
            onValueChange={(chosen) =>
              setTerminal({ palette: palettes.find((palette) => palette === chosen) })
            }
            items={[
              { id: asIs, label: words.asIs },
              ...palettes.map((id) => ({ id, label: words.palettes[id] })),
            ]}
          />
        </Field>
        <Field label={words.copyOnSelect} help={words.copyOnSelectHelp} labelPosition="beside">
          <Switch
            value={looks.terminal.copyOnSelect ?? false}
            onValueChange={(copyOnSelect) => setTerminal({ copyOnSelect })}
          />
        </Field>
      </Section>
      <Section
        title={words.factor}
        description={words.factorText}
        actions={
          account.secondFactor && (
            <Button icon="add" onPress={() => setSettingUp(true)}>
              {words.addFactor}
            </Button>
          )
        }
      >
        {account.secondFactor ? (
          <Table
            label={words.factor}
            rows={[
              { id: "app", name: words.app, icon: "phone" as const, at: ago(days(210)) },
              { id: "key", name: words.key, icon: "key" as const, at: ago(days(24)) },
            ]}
            columns={[
              {
                id: "name",
                label: words.factor,
                cell: ({ name, icon }) => <Identity kind="thing" icon={icon} label={name} />,
              },
              { id: "at", label: words.added, cell: ({ at }) => <Time at={at} format="day" /> },
            ]}
            rowActions={({ id, name }) => (
              <IconButton
                icon="delete"
                intent="danger"
                label={words.remove(name)}
                onPress={() => onRemoveFactor(id)}
              />
            )}
          />
        ) : (
          <Callout
            status="warning"
            title={words.factorOff}
            actions={<Button onPress={() => setSettingUp(true)}>{words.setUp}</Button>}
          >
            {words.factorOffText}
          </Callout>
        )}
      </Section>
      <Section
        title={words.sessions}
        actions={<Button onPress={onEndOthers}>{words.endAll}</Button>}
      >
        <Table
          label={words.sessions}
          rows={sessions}
          columns={sessionColumns}
          rowActions={({ id, device, own }) =>
            !own && (
              <IconButton
                icon="sign-out"
                label={`${words.end}: ${device}`}
                onPress={async () => {
                  if (await onEnd(id)) toast({ title: words.ended(device) });
                }}
              />
            )
          }
        />
      </Section>
      <Section
        title={words.tokens}
        description={words.tokensText}
        actions={
          <Button icon="add" onPress={onNewToken}>
            {words.newToken}
          </Button>
        }
      >
        <Table
          label={words.tokens}
          rows={tokens}
          columns={tokenColumns}
          rowActions={({ id, name }) => (
            <IconButton
              icon="delete"
              intent="danger"
              label={words.remove(name)}
              onPress={() => onRevoke(id)}
            />
          )}
        />
      </Section>
      <Dialog
        open={editing}
        onOpenChange={edit}
        changed={changed}
        title={words.editTitle}
        actions={
          <>
            <Button submit intent="primary">
              {words.save}
            </Button>
            <Button onPress={() => edit(false)}>{shared.cancel}</Button>
          </>
        }
      >
        <Form
          onSubmit={async (data) => {
            if (await onSaveProfile(data)) edit(false);
          }}
        >
          <Field label={words.name} required>
            <TextInput
              name="name"
              defaultValue={account.name}
              onValueChange={() => setChanged(true)}
              autoComplete="name"
            />
          </Field>
          <Field label={words.email} help={words.emailHelp} required>
            <TextInput
              type="email"
              name="email"
              defaultValue={account.email}
              onValueChange={() => setChanged(true)}
              autoComplete="email"
            />
          </Field>
        </Form>
      </Dialog>
      <Dialog
        open={settingUp}
        onOpenChange={setSettingUp}
        title={words.factorTitle}
        description={words.factorHow}
        actions={
          <>
            <Button submit intent="primary">
              {words.confirm}
            </Button>
            <Button onPress={() => setSettingUp(false)}>{shared.cancel}</Button>
          </>
        }
      >
        {factor && (
          <>
            <QrCode label={words.qr} value={factor.address} />
            <FactList
              items={[{ id: "key", label: words.byHand, value: <Code copy>{factor.secret}</Code> }]}
            />
          </>
        )}
        <Form onSubmit={() => setSettingUp(false)}>
          <Field label={words.code} error={factor?.refused ? words.codeWrong : undefined} required>
            <OneTimeCodeInput name="code" />
          </Field>
        </Form>
      </Dialog>
      <Dialog
        open={showing}
        onOpenChange={setShowing}
        title={words.tokenTitle}
        description={words.tokenText}
        shownOnce
        actions={
          <Button intent="primary" onPress={() => setShowing(false)}>
            {words.done}
          </Button>
        }
      >
        <SecretInput type="token" label={words.token} readOnly value={newToken ?? ""} />
      </Dialog>
    </Page>
  );
}
