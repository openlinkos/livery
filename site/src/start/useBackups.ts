import { useState } from "react";

export interface Backup {
  readonly id: string;
  readonly machine: string;
  readonly state: "running" | "done" | "failed";
  readonly size?: number;
}

const first: readonly Backup[] = [
  { id: "3", machine: "db-primary", state: "done", size: 48_216_000_000 },
  { id: "2", machine: "edge-sg", state: "failed" },
  { id: "1", machine: "web-1", state: "done", size: 1_536_000_000 },
];

/** The data of the first page. In a product it comes from a server. */
export function useBackups() {
  const [backups, setBackups] = useState(first);
  const start = () => {
    const id = String(backups.length + 1);
    setBackups([{ id, machine: "db-primary", state: "running" }, ...backups]);
    setTimeout(() => {
      const done = { id, machine: "db-primary", state: "done", size: 48_219_000_000 } as const;
      setBackups((now) => now.map((one) => (one.id === id ? done : one)));
    }, 1800);
  };
  return { backups, start };
}
