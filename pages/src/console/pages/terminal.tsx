import {
  Amount,
  Breadcrumb,
  Button,
  Callout,
  FactList,
  Identity,
  Link,
  Page,
  PageHeader,
  Split,
  Terminal,
  type TerminalProps,
} from "@openlinkos/livery";
import { useWords } from "../copy.ts";
import type { Machine } from "../data/machines.ts";
import { terminalWords } from "../words/terminal.ts";
import { type MachineAction, MachineFrame } from "./machine-frame.tsx";

export interface TerminalPageProps {
  readonly machine: Machine;
  readonly state: "live" | "connecting" | "lost";
  /** What the program writes. */
  readonly output: NonNullable<TerminalProps["output"]>;
  readonly onInput: (data: string) => void;
  readonly onReconnect: () => void;
  readonly onAct: (action: MachineAction) => void;
}

export function TerminalPage(props: TerminalPageProps) {
  const { machine, state, output, onInput, onReconnect, onAct } = props;
  const words = useWords(terminalWords);
  return (
    <MachineFrame id={machine.id} machine={machine} tab="terminal" onAct={onAct}>
      <Terminal
        label={words.label(machine.name)}
        output={output}
        onInput={onInput}
        busy={state === "connecting"}
        error={state === "lost" ? words.lost : undefined}
        onRetry={onReconnect}
      />
    </MachineFrame>
  );
}

export interface WatchPageProps {
  readonly machine: Machine;
  /** Whose shell it is. */
  readonly by: string;
  /** The size of the window of that person. */
  readonly size: NonNullable<TerminalProps["fixedSize"]>;
  readonly output: NonNullable<TerminalProps["output"]>;
  /** Asks that person for the keyboard. */
  readonly onAsk: () => void;
  readonly onAct: (action: MachineAction) => void;
}

/** The shell of somebody else, as that person sees it. */
export function WatchPage({ machine, by, size, output, onAsk, onAct }: WatchPageProps) {
  const words = useWords(terminalWords);
  return (
    <MachineFrame id={machine.id} machine={machine} tab="terminal" onAct={onAct}>
      <Callout title={words.watching(by)} actions={<Button onPress={onAsk}>{words.ask}</Button>}>
        {words.watchingText}
      </Callout>
      <Terminal label={words.label(machine.name)} output={output} fixedSize={size} readOnly />
    </MachineFrame>
  );
}

export interface ReplayPageProps {
  readonly machine: Machine;
  readonly by: string;
  readonly recording: NonNullable<TerminalProps["recording"]>;
  /** The commands that were typed. */
  readonly commands: NonNullable<TerminalProps["moments"]>;
  /** Where it begins, in seconds: at the command that led here from the audit log. */
  readonly from?: number | undefined;
  /** In seconds. */
  readonly length: number;
}

/** Longer than this, nobody waits for something to happen. In seconds. */
const idleLimit = 2;

/** What somebody did in a shell, as it was recorded. */
export function ReplayPage(props: ReplayPageProps) {
  const { machine, by, recording, commands, from, length } = props;
  const words = useWords(terminalWords);
  return (
    <Page
      header={
        <PageHeader
          breadcrumb={<Breadcrumb items={[{ id: "audit", label: words.audit, href: "/audit" }]} />}
          icon="terminal"
          title={words.replay}
          description={words.replayFacts}
        />
      }
    >
      <Split
        sideWidth="quarter"
        side={
          <FactList
            items={[
              { id: "by", label: words.by, value: <Identity label={by} /> },
              {
                id: "machine",
                label: words.machine,
                value: <Link href={`/machines/${machine.id}`}>{machine.name}</Link>,
              },
              {
                id: "length",
                label: words.length,
                value: <Amount value={length} measure="seconds" />,
              },
              { id: "result", label: words.result, value: words.ended },
            ]}
          />
        }
      >
        <Terminal
          label={words.label(machine.name)}
          recording={recording}
          moments={commands}
          defaultPosition={from}
          idleLimit={idleLimit}
        />
      </Split>
    </Page>
  );
}
