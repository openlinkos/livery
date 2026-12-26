import {
  Button,
  Combobox,
  ConfirmDialog,
  Field,
  NavList,
  Page,
  PageHeader,
  SaveBar,
  Section,
  Select,
  Skeleton,
  Split,
  Stack,
  TextInput,
  toast,
} from "@openlinkos/livery";
import { useState } from "react";
import { useWords } from "../copy.ts";
import { type Workspace, zones } from "../data/workspace.ts";
import { settingsWords } from "../words/settings.ts";

export interface SettingsPageProps {
  /** As it is on the server, or `null` while it is on its way. */
  readonly saved: Workspace | null;
  /** What was changed and not saved, when the page is opened again. */
  readonly defaultDraft?: Partial<Workspace>;
  readonly addressTaken?: boolean;
  readonly busy?: boolean;
  readonly failed?: boolean;
  readonly defaultDeleting?: boolean;
  /** The person has pressed a link to another page before saving. */
  readonly leaving?: boolean;
  readonly lost: readonly {
    readonly id: "machines" | "monitors" | "secrets" | "records";
    readonly count: number;
  }[];
  /** Says whether it worked. When it did not, `failed` or `addressTaken` comes. */
  readonly onSave: (settings: Workspace) => Promise<boolean>;
  readonly onLeave: (goes: boolean) => void;
  readonly onTransfer: () => void;
  readonly onDelete: () => void;
}

const languages = ["en", "zh-CN", "de"] as const;
const lengths = [30, 90, 400] as const;

export function SettingsPage(props: SettingsPageProps) {
  const { saved } = props;
  const words = useWords(settingsWords);
  return (
    <Page header={<PageHeader title={words.title} />}>
      <Split
        sidePosition="start"
        sideWidth="quarter"
        gap="section"
        side={
          <NavList
            label={words.parts}
            current="general"
            items={(["general", "alerts", "access", "data", "account"] as const).map((id) => ({
              id,
              label: words.nav[id],
              href:
                id === "general" ? "/settings" : id === "account" ? "/account" : `/settings/${id}`,
            }))}
          />
        }
      >
        {saved ? (
          <General {...props} saved={saved} />
        ) : (
          <Stack gap="section">
            <Section title={words.workspace}>
              <Skeleton shape="fields" count={3} label={words.workspace} />
            </Section>
            <Section title={words.region}>
              <Skeleton shape="fields" count={2} label={words.region} />
            </Section>
          </Stack>
        )}
      </Split>
    </Page>
  );
}

function General(props: SettingsPageProps & { readonly saved: Workspace }) {
  const { saved, defaultDraft, addressTaken = false, busy = false, failed = false } = props;
  const { defaultDeleting = false, leaving = false, lost } = props;
  const { onSave, onLeave, onTransfer, onDelete } = props;
  const words = useWords(settingsWords);
  const [draft, setDraft] = useState<Workspace>({ ...saved, ...defaultDraft });
  const change = (key: keyof Workspace) => (value: string | null) =>
    setDraft((before) => ({ ...before, [key]: value ?? "" }));

  const labels: Readonly<Record<keyof Workspace, string>> = {
    name: words.name,
    address: words.address,
    contact: words.contact,
    language: words.language,
    zone: words.zone,
    keep: words.keepFor,
    nights: words.nights,
  };
  const say = (key: keyof Workspace, value: string) =>
    key === "keep"
      ? words.keep(Number(value))
      : key === "language"
        ? (words.languages[value] ?? value)
        : key === "nights"
          ? (words.nightly[value] ?? value)
          : value;
  const changed = (Object.keys(labels) as (keyof Workspace)[]).filter(
    (key) => draft[key] !== saved[key],
  );

  return (
    <Stack gap="section">
      <Section title={words.workspace} description={words.workspaceText}>
        <Field label={words.name} labelPosition="beside" required>
          <TextInput name="name" value={draft.name} onValueChange={change("name")} />
        </Field>
        <Field
          label={words.address}
          labelPosition="beside"
          help={words.addressHelp}
          error={addressTaken ? words.addressWrong : undefined}
          required
        >
          <TextInput
            name="address"
            suffix=".example.com"
            value={draft.address}
            onValueChange={change("address")}
          />
        </Field>
        <Field label={words.contact} labelPosition="beside" help={words.contactHelp}>
          <TextInput
            type="email"
            name="contact"
            value={draft.contact}
            onValueChange={change("contact")}
          />
        </Field>
      </Section>
      <Section title={words.region}>
        <Field label={words.language} labelPosition="beside">
          <Select
            name="language"
            value={draft.language}
            onValueChange={change("language")}
            items={languages.map((id) => ({ id, label: words.languages[id] ?? id }))}
          />
        </Field>
        <Field label={words.zone} labelPosition="beside" help={words.zoneHelp}>
          <Combobox
            name="zone"
            value={draft.zone}
            onValueChange={change("zone")}
            items={zones.map((id) => ({ id, label: id }))}
          />
        </Field>
        <Field label={words.nights} labelPosition="beside" help={words.nightsHelp}>
          <Select
            name="nights"
            value={draft.nights}
            onValueChange={change("nights")}
            items={["severe", "all"].map((id) => ({ id, label: words.nightly[id] ?? id }))}
          />
        </Field>
      </Section>
      <Section title={words.keeping}>
        <Field label={words.keepFor} labelPosition="beside" help={words.keepHelp}>
          <Select
            name="keep"
            value={draft.keep}
            onValueChange={change("keep")}
            items={lengths.map((days) => ({ id: String(days), label: words.keep(days) }))}
          />
        </Field>
      </Section>
      <Section title={words.danger} description={words.dangerText}>
        <Section
          title={words.transfer}
          description={words.transferText}
          actions={<Button onPress={onTransfer}>{words.transferAction}</Button>}
        />
        <Section
          title={words.remove}
          description={words.removeText}
          actions={
            <ConfirmDialog
              trigger={<Button intent="danger">{words.remove}</Button>}
              defaultOpen={defaultDeleting}
              title={words.removeTitle}
              description={words.removeWhat}
              items={lost.map(({ id, count }) => ({ id, label: words.lost[id], count }))}
              phrase={saved.name}
              action={words.remove}
              onConfirm={onDelete}
            />
          }
        />
      </Section>
      <SaveBar
        items={changed.map((key) => ({
          id: key,
          label: labels[key],
          before: say(key, saved[key]),
          after: say(key, draft[key]),
        }))}
        busy={busy}
        error={addressTaken ? words.refused : failed ? words.unsaved : undefined}
        onSave={async () => {
          if (await onSave(draft)) toast({ title: words.saved });
        }}
        onDiscard={() => setDraft(saved)}
      />
      <ConfirmDialog
        open={leaving}
        onOpenChange={(open) => {
          if (!open) onLeave(false);
        }}
        title={words.leaveTitle}
        description={words.leaveText}
        action={words.leave}
        cancel={words.stay}
        onConfirm={() => onLeave(true)}
      />
    </Stack>
  );
}
