import {
  Button,
  Terminal,
  type TerminalElement,
  type TerminalMoment,
  type TerminalRecording,
} from "@openlinkos/livery";
import { useRef, useState } from "react";
import type { Example } from "../example.ts";

const names = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];
const sample = [
  "\u001B[1mStyles\u001B[0m \u001B[3mitalic\u001B[0m \u001B[4munderlined\u001B[0m \u001B[9mstruck\u001B[0m \u001B[2mdim\u001B[0m \u001B[7mturned\u001B[0m",
  names.map((name, index) => `\u001B[3${index}m${name}\u001B[0m`).join(" "),
  names.map((name, index) => `\u001B[9${index}m${name}\u001B[0m`).join(" "),
  names.map((_, index) => `\u001B[4${index}m  \u001B[0m`).join(" "),
  "\u001B[38;5;208m256 colours\u001B[0m \u001B[38;2;120;200;255mtrue colour\u001B[0m",
  "主节点的备份与恢复策略 ┌──┬──┐ ▁▂▃▄▅▆▇█",
  "An address in plain text: https://example.com/runbooks/failover.",
].join("\r\n");

/** A shell that only repeats what is typed, and a button that types something. */
function Echo() {
  const [typed, setTyped] = useState<(data: string) => void>(() => () => {});
  const terminal = useRef<TerminalElement>(null);
  const paste = () => {
    terminal.current?.paste("uptime");
    terminal.current?.focus();
  };
  return (
    <>
      <Terminal
        ref={terminal}
        label="Shell on web-01"
        output={(write) => {
          write(`${sample}\r\nweb-01 $ `);
          setTyped(() => (data: string) => {
            write(data === "\r" ? "\r\nweb-01 $ " : data === "\u007F" ? "\b \b" : data);
          });
        }}
        onInput={(data) => typed(data)}
      />
      <Button onPress={paste}>Paste “uptime”</Button>
    </>
  );
}

const table = [
  "\u001B[7m  PID USER      PRI  NI  VIRT   RES S CPU% MEM%   TIME+  Command                                  \u001B[0m",
  " 1204 postgres   20   0 9.2G  8.1G R 61.0 25.4 41:07.12 postgres: tracking_app tracking SELECT",
  " 1377 postgres   20   0 9.2G  7.7G S 12.3 24.1  8:44.90 postgres: checkpointer",
  "  911 root       20   0  1.1G 88.0M S  1.4  0.3  2:10.33 /usr/bin/node_exporter",
].join("\r\n");

const command = "docker compose up --detach";
const recording: TerminalRecording = {
  columns: 72,
  rows: 12,
  events: [
    [0, "web-01 $ "],
    ...[...command].map((letter, index): [number, string] => [0.6 + index * 0.09, letter]),
    [3.4, "\r\n"],
    [3.9, "\u001B[32m✔\u001B[0m Network web_default  Created\r\n"],
    [5.1, "\u001B[32m✔\u001B[0m Container web-db-1   Started\r\n"],
    [6.8, "\u001B[32m✔\u001B[0m Container web-api-1  Started\r\n"],
    [7, "web-01 $ "],
  ],
};

/** The text of an asciicast file. After a minute without a key the window was made wider. */
const file = [
  { version: 3, term: { cols: 60, rows: 8 }, title: "Restarting the database" },
  [0, "o", "db-primary # "],
  [1.5, "o", "systemctl restart postgresql\r\n"],
  [4, "o", "db-primary # "],
  [62, "r", "84x10"],
  [1, "o", "journalctl --unit postgresql --lines 3\r\n"],
  [0.4, "o", "02:14:07 postgresql: \u001B[33mshutting down\u001B[0m\r\n"],
  [0, "o", "02:14:09 postgresql: starting PostgreSQL 17.2\r\n"],
  [0, "o", "02:14:11 postgresql: \u001B[32mready to accept connections\u001B[0m\r\n"],
  [0.3, "o", "db-primary # "],
  [3, "x", "0"],
]
  .map((line) => JSON.stringify(line))
  .join("\n");
const commands: readonly TerminalMoment[] = [
  { id: "1", position: 1.5, label: "systemctl restart postgresql" },
  { id: "2", position: 68.5, label: "journalctl --unit postgresql --lines 3" },
];

export const examples: readonly Example[] = [
  { title: "A shell", Show: Echo },
  {
    title: "Connecting",
    Show: () => <Terminal label="Shell on web-02" output={() => {}} onInput={() => {}} busy />,
  },
  {
    title: "Read only, with a lost connection",
    Show: () => (
      <Terminal
        label="Console of db-primary"
        output={(write) => {
          for (let line = 1; line <= 60; line++) write(`[${line}] checkpoint complete\r\n`);
        }}
        readOnly
        error="The machine closed the connection at 02:14."
        onRetry={() => {}}
      />
    ),
  },
  {
    title: "Watching the shell of somebody with a larger window",
    Show: () => (
      <Terminal
        label="Shell of Mei on db-primary"
        fixedSize={{ columns: 104, rows: 14 }}
        output={(write) => {
          write(table);
        }}
        readOnly
      />
    ),
  },
  {
    title: "A recording",
    Show: () => <Terminal label="Starting the services on web-01" recording={recording} />,
  },
  {
    title: "A file with its commands, at the second of them",
    Show: () => (
      <Terminal
        label="Restarting the database on db-primary"
        recording={file}
        moments={commands}
        defaultPosition={70}
        idleLimit={2}
      />
    ),
  },
];
