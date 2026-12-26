import {
  Amount,
  Button,
  Callout,
  Code,
  ConfirmDialog,
  FactList,
  LogViewer,
  Page,
  PageHeader,
  Progress,
  Section,
  Split,
  Stack,
  Time,
  Timeline,
} from "@openlinkos/livery";
import { stepStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Line, runSteps } from "../data/output.ts";
import type { Actor } from "../data/people.ts";
import { runWords } from "../words/run.ts";

export interface RunPageProps {
  readonly state: "running" | "failed";
  readonly by: Actor;
  readonly started: string;
  /** In seconds. */
  readonly took: number;
  readonly done: number;
  readonly total: number;
  readonly steps: typeof runSteps;
  readonly lines: readonly Line[];
  readonly onStop: () => void;
  /** Goes on with the machines that have the old version. */
  readonly onContinue: () => void;
  readonly onPutBack: () => void;
}

export function RunPage(props: RunPageProps) {
  const { state, by, started, took, done, total, steps, lines } = props;
  const { onStop, onContinue, onPutBack } = props;
  const words = useWords(runWords);
  const failed = state === "failed";
  return (
    <Page
      header={
        <PageHeader
          icon="job"
          title={words.title}
          status={failed ? "danger" : "info"}
          statusLabel={failed ? words.failed : words.running}
          description={
            <>
              {words.facts} {by.name}
            </>
          }
          actions={
            failed ? (
              <>
                <Button icon="undo" onPress={onPutBack}>
                  {words.back}
                </Button>
                <Button icon="play" intent="primary" onPress={onContinue}>
                  {words.again}
                </Button>
              </>
            ) : (
              <ConfirmDialog
                trigger={<Button icon="stop">{words.stop}</Button>}
                title={words.stopTitle}
                description={words.stopText}
                action={words.stop}
                onConfirm={onStop}
              />
            )
          }
        />
      }
    >
      {failed && (
        <Callout status="danger" title={words.failedTitle}>
          {words.failedText}
        </Callout>
      )}
      <Progress
        label={words.progress}
        value={done}
        max={total}
        status={failed ? "danger" : undefined}
        description={failed ? words.halted(total - done) : words.left}
      />
      <Split
        gap="section"
        side={
          <Stack gap="section">
            <Section title={words.steps}>
              <Timeline
                items={steps.map(({ id, at, state: how }) => ({
                  id,
                  label: words.step[id],
                  ...(at && { at }),
                  ...(stepStatus[how] && { status: stepStatus[how] }),
                  ...(how === "waiting" && { description: words.waiting }),
                }))}
              />
            </Section>
            <Section title={words.about}>
              <FactList
                items={[
                  { id: "version", label: words.version, value: <Code>v2.14.0</Code> },
                  { id: "before", label: words.before, value: <Code>v2.13.6</Code> },
                  { id: "commit", label: words.commit, value: <Code copy>8c1f0e2</Code> },
                  {
                    id: "started",
                    label: words.started,
                    value: <Time at={started} format="exact" />,
                  },
                  {
                    id: "took",
                    label: words.took,
                    value: <Amount value={took} measure="seconds" />,
                  },
                ]}
              />
            </Section>
          </Stack>
        }
      >
        <Section title={words.log}>
          <LogViewer label={words.log} lines={lines} live={!failed} startAt="last" />
        </Section>
      </Split>
    </Page>
  );
}
