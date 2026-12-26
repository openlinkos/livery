import { Button, Field, Grid, IconButton, Section, Stack, TextInput } from "@openlinkos/livery";
import type { Example } from "../example.ts";
import { Block, Room } from "../room.tsx";

export const examples: readonly Example[] = [
  {
    title: "With a line under the title, actions and fields",
    Show: () => (
      <Room>
        <Section
          title="Notifications"
          description="Who is told when a check fails."
          actions={
            <>
              <IconButton icon="refresh" label="Load the channels again" />
              <Button icon="add">Add a channel</Button>
            </>
          }
        >
          <Field label="Channel">
            <TextInput defaultValue="#operations" />
          </Field>
          <Field label="Repeat after" help="Until somebody has taken the alert on.">
            <TextInput defaultValue="30" suffix="min" />
          </Field>
        </Section>
      </Room>
    ),
  },
  {
    title: "Only a line and its actions",
    Show: () => (
      <Room>
        <Section
          title="Delete this workspace"
          description="It is gone for all 41 people in it."
          actions={<Button intent="danger">Delete</Button>}
        />
      </Room>
    ),
  },
  {
    title: "Sections in each other",
    Show: () => (
      <Room>
        <Section title="Network">
          <Section title="Public address">203.0.113.7</Section>
          <Section title="Private addresses">
            <Section title="Frankfurt">10.0.4.12</Section>
          </Section>
        </Section>
      </Room>
    ),
  },
  {
    title: "Beside each other, one with a button and one without",
    Show: () => (
      <Grid columns="2">
        <Section title="Members" actions={<Button icon="add">Invite</Button>}>
          Ada Lin, Grace Hopper and 39 others.
        </Section>
        <Section title="Agents">deploy-bot and triage-agent.</Section>
      </Grid>
    ),
  },
  {
    title: "Long words in little room, and Chinese",
    Show: () => (
      <Room tight>
        <Stack gap="section">
          <Section
            title="Wiederherstellungsschlüsselverwaltung"
            description="Für db-primary-eu-central-1a.internal.example.com und alle Kopien davon."
            actions={<Button>Wiederherstellungsschlüssel erneuern</Button>}
          >
            <Block>Inhalt</Block>
          </Section>
          <Section
            title="通知"
            description="检查失败时通知谁。"
            actions={<Button icon="add">添加渠道</Button>}
          >
            <Block>尚未设置任何渠道。</Block>
          </Section>
        </Stack>
      </Room>
    ),
  },
];
