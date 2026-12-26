import {
  Breadcrumb,
  Button,
  Callout,
  Checkbox,
  Collapsible,
  Combobox,
  DateTimeInput,
  DurationInput,
  Field,
  FileInput,
  Form,
  Grid,
  NumberInput,
  Page,
  PageHeader,
  RadioGroup,
  SecretInput,
  Section,
  Select,
  Stack,
  Textarea,
  TextInput,
} from "@openlinkos/livery";
import { useState } from "react";
import { useWords } from "../copy.ts";
import type { Channel } from "../data/channels.ts";
import type { Person } from "../data/people.ts";
import { monitorFormWords } from "../words/monitor-form.ts";

type Kind = "http" | "tcp" | "certificate" | "job";
type Wrong = "name" | "address" | "timeout" | "places" | "owner";

export interface MonitorDraft {
  readonly kind: Kind;
  readonly name: string;
  readonly address: string;
  readonly contains: string;
  readonly headers: string;
  readonly interval: number;
  readonly timeout: number;
  readonly places: readonly string[];
  readonly channels: readonly string[];
  readonly owner: string | null;
  readonly note: string;
}

export interface MonitorFormPageProps {
  readonly draft: MonitorDraft;
  readonly regions: readonly string[];
  readonly channels: readonly Channel[];
  readonly people: readonly Person[];
  readonly names: readonly string[];
  readonly busy?: boolean;
  /** It was sent, and the server did not take it. */
  readonly failed?: boolean;
  /** It was checked once, before it is created. */
  readonly tested?: boolean;
  readonly onCreate: (data: FormData) => void;
  readonly onTest: () => void;
}

export function MonitorFormPage(props: MonitorFormPageProps) {
  const { draft, regions, channels, people, names, onCreate, onTest } = props;
  const { busy = false, failed = false, tested = false } = props;
  const words = useWords(monitorFormWords);
  const [kind, setKind] = useState<string | null>(draft.kind);
  const [wrong, setWrong] = useState<Partial<Record<Wrong, string>>>({});
  /** What is put right is not wrong any more, before the form is sent again. */
  const right = (field: Wrong) => () => setWrong(({ [field]: _, ...others }) => others);

  const send = (data: FormData) => {
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const found: Partial<Record<Wrong, string>> = {
      ...(!text("name") && { name: words.wrong.name }),
      ...(names.includes(text("name")) && { name: words.wrong.taken }),
      ...(!/^https?:\/\/./.test(text("address")) && { address: words.wrong.address }),
      ...(Number(text("timeout")) >= Number(text("interval")) && { timeout: words.wrong.timeout }),
      ...(data.getAll("places").length < 2 && { places: words.wrong.places }),
      ...(!text("owner") && { owner: words.wrong.owner }),
    };
    setWrong(found);
    if (Object.keys(found).length === 0) onCreate(data);
  };

  return (
    <Page
      width="regular"
      header={
        <PageHeader
          breadcrumb={
            <Breadcrumb items={[{ id: "monitors", label: words.monitors, href: "/monitors" }]} />
          }
          title={words.title}
          description={words.facts}
        />
      }
    >
      <Form
        onSubmit={send}
        error={failed ? words.unsent : undefined}
        actions={
          <>
            <Button submit intent="primary" busy={busy}>
              {words.create}
            </Button>
            <Button onPress={onTest}>{words.test}</Button>
            <Button href="/monitors" emphasis="quiet">
              {words.cancel}
            </Button>
          </>
        }
      >
        <Stack gap="section">
          <Section title={words.what}>
            <Field label={words.kind} required>
              <RadioGroup
                name="kind"
                emphasis="normal"
                value={kind}
                onValueChange={setKind}
                items={(["http", "tcp", "certificate", "job"] as const).map((id) => ({
                  id,
                  label: words.kinds[id][0],
                  description: words.kinds[id][1],
                }))}
              />
            </Field>
            <Field label={words.name} help={words.nameHelp} error={wrong.name} required>
              <TextInput name="name" defaultValue={draft.name} onValueChange={right("name")} />
            </Field>
            <Field label={words.address} error={wrong.address} required>
              <TextInput
                type="url"
                name="address"
                placeholder="https://api.example.com/healthz"
                defaultValue={draft.address}
                onValueChange={right("address")}
              />
            </Field>
            {kind === "http" && (
              <>
                <Grid columns="2" gap="normal">
                  <Field label={words.method}>
                    <Select
                      name="method"
                      defaultValue="GET"
                      items={["GET", "HEAD", "POST"].map((id) => ({ id, label: id }))}
                    />
                  </Field>
                  <Field label={words.accepted} help={words.acceptedHelp}>
                    <TextInput name="accepted" defaultValue="200-299" />
                  </Field>
                </Grid>
                <Field label={words.contains} help={words.containsHelp}>
                  <TextInput name="contains" defaultValue={draft.contains} />
                </Field>
                <Field label={words.secret} help={words.secretHelp}>
                  <SecretInput type="token" name="token" autoComplete="off" />
                </Field>
              </>
            )}
          </Section>
          <Section title={words.when}>
            <Grid columns="2" gap="normal">
              <Field label={words.interval} required>
                <DurationInput name="interval" defaultValue={draft.interval} min={10} />
              </Field>
              <Field label={words.timeout} error={wrong.timeout} required>
                <DurationInput
                  name="timeout"
                  defaultValue={draft.timeout}
                  min={1}
                  onValueChange={right("timeout")}
                />
              </Field>
            </Grid>
            <Field label={words.places} help={words.placesHelp} error={wrong.places} required>
              <Checkbox
                name="places"
                defaultValue={draft.places}
                onValueChange={right("places")}
                items={regions.map((id) => ({ id, label: id }))}
              />
            </Field>
            <Field label={words.begin} help={words.beginHelp}>
              <DateTimeInput name="begin" />
            </Field>
          </Section>
          <Section title={words.trouble}>
            <Grid columns="2" gap="normal">
              <Field label={words.failures} help={words.failuresHelp} required>
                <NumberInput
                  name="failures"
                  defaultValue={2}
                  min={1}
                  max={10}
                  step={1}
                  unit={words.times}
                />
              </Field>
              <Field label={words.owner} error={wrong.owner} required>
                <Combobox
                  name="owner"
                  placeholder={words.ownerNone}
                  defaultValue={draft.owner}
                  onValueChange={right("owner")}
                  items={people.map(({ id, name, email }) => ({
                    id,
                    label: name,
                    description: email,
                    icon: "person",
                  }))}
                />
              </Field>
            </Grid>
            <Field label={words.channels}>
              <Combobox
                multiple
                name="channels"
                placeholder={words.channelsNone}
                defaultValue={draft.channels}
                items={channels.map(({ id, name, target }) => ({
                  id,
                  label: name,
                  description: target,
                }))}
              />
            </Field>
            <Checkbox
              name="repeat"
              defaultValue
              label={words.repeat}
              description={words.repeatText}
            />
          </Section>
          <Collapsible label={words.more} defaultOpen={draft.headers !== "" || draft.note !== ""}>
            <Stack>
              <Field label={words.headers} help={words.headersHelp}>
                <Textarea type="code" name="headers" defaultValue={draft.headers} />
              </Field>
              <Field label={words.certificate} help={words.certificateHelp}>
                <FileInput name="certificate" accept={[".pem", ".crt"]} maxSize={64_000} />
              </Field>
              <Field label={words.note}>
                <Textarea name="note" defaultValue={draft.note} placeholder={words.noteExample} />
              </Field>
            </Stack>
          </Collapsible>
        </Stack>
        {tested && (
          <Callout status="success" title={words.tested}>
            {words.testedText}
          </Callout>
        )}
      </Form>
    </Page>
  );
}
