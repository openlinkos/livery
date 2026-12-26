import {
  Breadcrumb,
  Button,
  Callout,
  Checkbox,
  Field,
  Form,
  NumberInput,
  Page,
  PageHeader,
  Section,
  Select,
  Stack,
  Tree,
  type TreeItem,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { machineStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Machine } from "../data/machines.ts";
import { runFormWords } from "../words/run-form.ts";
import { sharedWords } from "../words/shared.ts";

export interface RunFormPageProps {
  readonly versions: readonly string[];
  readonly machines: readonly Machine[];
  /** The machines on which somebody has a terminal open. */
  readonly attended: readonly string[];
  readonly defaultChosen?: readonly string[];
  readonly defaultOpen?: readonly string[];
  readonly busy?: boolean;
  readonly onStart: (data: FormData, machines: readonly string[]) => void;
}

export function RunFormPage(props: RunFormPageProps) {
  const { versions, machines, attended, defaultChosen = [], defaultOpen = [] } = props;
  const { busy = false, onStart } = props;
  const words = useWords(runFormWords);
  const shared = useWords(sharedWords);
  const [chosen, setChosen] = useState(defaultChosen);
  const [missing, setMissing] = useState(false);

  /** Regions, the groups in them, and the machines in these. */
  const items = useMemo((): readonly TreeItem[] => {
    const groupOf = ({ region, group }: Machine) => `${region}/${group}`;
    const regions = new Set(machines.map(({ region }) => region));
    const groups = new Map(machines.map((machine) => [groupOf(machine), machine]));
    return [
      ...[...regions].map((id) => ({
        id,
        label: id,
        icon: "location" as const,
        count: machines.filter(({ region }) => region === id).length,
      })),
      ...[...groups].map(([id, { group, region }]) => ({
        id,
        label: group,
        parent: region,
        icon: "cluster" as const,
        count: machines.filter((machine) => groupOf(machine) === id).length,
      })),
      ...machines.map((machine): TreeItem => {
        const { id, name, condition } = machine;
        const isSilent = condition === "offline" || condition === "unknown";
        return {
          id,
          label: name,
          parent: groupOf(machine),
          icon: "machine",
          disabled: isSilent,
          ...(attended.includes(id) && { status: "info", statusLabel: words.terminal }),
          ...(condition !== "up" && {
            status: machineStatus[condition],
            statusLabel: shared.machine[condition],
          }),
        };
      }),
    ];
  }, [machines, attended, words, shared]);

  return (
    <Page
      width="regular"
      header={
        <PageHeader
          breadcrumb={<Breadcrumb items={[{ id: "runs", label: words.runs, href: "/runs" }]} />}
          title={words.title}
          description={words.facts}
        />
      }
    >
      <Form
        onSubmit={(data) => {
          setMissing(chosen.length === 0);
          if (chosen.length > 0) onStart(data, chosen);
        }}
        actions={
          <>
            <Button submit intent="primary" icon="play" busy={busy}>
              {words.start(chosen.length)}
            </Button>
            <Button href="/runs" emphasis="quiet">
              {words.cancel}
            </Button>
          </>
        }
      >
        <Stack gap="section">
          <Section title={words.what}>
            <Field label={words.version} required>
              <Select
                name="version"
                defaultValue={versions[0] ?? null}
                items={versions.map((id) => ({ id, label: id }))}
              />
            </Field>
          </Section>
          <Section
            title={words.where}
            description={words.whereText(chosen.length, machines.length)}
          >
            {missing && (
              <Callout status="danger" title={words.noneTitle}>
                {words.noneText}
              </Callout>
            )}
            <Tree
              label={words.machines}
              items={items}
              selectable
              selected={chosen}
              onSelectedChange={(ids) => {
                setChosen(ids);
                // What is put right is not wrong any more, before the form is sent again.
                setMissing(false);
              }}
              defaultOpenItems={defaultOpen}
            />
          </Section>
          <Section title={words.how}>
            <Field label={words.atOnce} help={words.atOnceHelp} required>
              <NumberInput
                name="atOnce"
                defaultValue={4}
                min={1}
                max={50}
                step={1}
                unit={words.unit}
              />
            </Field>
            <Checkbox name="stop" defaultValue label={words.stop} description={words.stopText} />
          </Section>
        </Stack>
      </Form>
    </Page>
  );
}
