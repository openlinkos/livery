import { type Machine, machines } from "../data/machines.ts";
import { commands, length, recording, shell, watched } from "../data/output.ts";
import { ReplayPage, TerminalPage, type TerminalPageProps, WatchPage } from "../pages/terminal.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

const [dbPrimary] = machines as [Machine];

const terminal = (props: Partial<TerminalPageProps> = {}) =>
  framed(
    "machines",
    <TerminalPage
      machine={dbPrimary}
      state="live"
      output={(write) => {
        write(shell);
        return undefined;
      }}
      onInput={nothing}
      onReconnect={nothing}
      onAct={nothing}
      {...props}
    />,
  );

export const screens = {
  terminal: () => terminal(),
  "terminal.connecting": () => terminal({ state: "connecting", output: () => undefined }),
  "terminal.lost": () => terminal({ state: "lost" }),
  "terminal.watching": () =>
    framed(
      "machines",
      <WatchPage
        machine={dbPrimary}
        by="Mei Lindholt"
        size={watched.size}
        output={(write) => {
          write(watched.text);
          return undefined;
        }}
        onAsk={nothing}
        onAct={nothing}
      />,
    ),
  "terminal.replay": () =>
    framed(
      "audit",
      <ReplayPage
        machine={dbPrimary}
        by="Mei Lindholt"
        recording={recording}
        commands={commands}
        from={commands[3]?.position}
        length={length}
      />,
    ),
} satisfies Screens;
