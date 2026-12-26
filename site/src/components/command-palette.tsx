import { Button, CommandPalette, Shortcut } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const here = "/components/command-palette";

function Usual() {
  const [last, setLast] = useState("Nothing yet");
  const does = (what: string) => ({ onPress: () => setLast(what) });
  return (
    <>
      <CommandPalette
        trigger={<Button>Find</Button>}
        items={[
          { id: "p1", label: "Machines", group: "Pages", icon: "machine", href: here },
          { id: "p2", label: "Clusters", group: "Pages", icon: "cluster", href: here },
          {
            id: "p3",
            label: "Settings",
            group: "Pages",
            icon: "settings",
            href: here,
            keywords: ["preferences", "设置"],
          },
          {
            id: "m1",
            label: "db-primary",
            description: "10.0.0.4, eu-central",
            group: "Machines",
            icon: "machine",
            href: here,
          },
          {
            id: "m2",
            label: "数据库主节点",
            description: "10.0.0.5, eu-central",
            group: "Machines",
            icon: "machine",
            href: here,
            keywords: ["shujuku"],
          },
          {
            id: "a1",
            label: "Restart db-primary",
            group: "Actions",
            icon: "refresh",
            shortcut: "mod+shift+r",
            ...does("Restarted db-primary"),
          },
          {
            id: "a2",
            label: "Delete db-primary",
            description: "Only an owner can do this",
            group: "Actions",
            icon: "delete",
            disabled: true,
          },
        ]}
      />
      <p>
        Or press <Shortcut keys="mod+k" />. Last action: {last}.
      </p>
    </>
  );
}

const machines = Array.from({ length: 5000 }, (_, index) => ({
  id: String(index),
  label: `machine-${String(index).padStart(4, "0")}`,
  description: `10.0.${index >> 8}.${index & 255}`,
}));

/** Opened by its own button only, so that the keys belong to the first example. */
const opened = (label: string, props: Omit<Parameters<typeof CommandPalette>[0], "trigger">) =>
  function Show() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onPress={() => setOpen(true)}>{label}</Button>
        {open && <CommandPalette {...props} open={open} onOpenChange={setOpen} />}
      </>
    );
  };

function Server() {
  const [words, setWords] = useState("");
  const [answer, setAnswer] = useState({ words: "", items: [{ id: "none", label: "" }] });
  const [open, setOpen] = useState(false);
  const ask = (next: string) => {
    setWords(next);
    if (next) {
      setTimeout(() => {
        const items = [1, 2, 3].map((n) => ({ id: `${next}${n}`, label: `${next}-${n}` }));
        setAnswer({ words: next, items });
      }, 800);
    }
  };
  const known = [{ id: "settings", label: "Settings", group: "Pages", icon: "settings" as const }];
  const found = words && answer.words === words ? answer.items : [];
  return (
    <>
      <Button onPress={() => setOpen(true)}>Ask a server</Button>
      {open && (
        <CommandPalette
          open={open}
          onOpenChange={setOpen}
          onSearchCommit={ask}
          busy={words !== "" && answer.words !== words}
          items={[...known, ...found.map((item) => ({ ...item, group: "Machines", always: true }))]}
        />
      )}
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Pages, machines and actions", Show: Usual },
  { title: "Results from a server", Show: Server },
  { title: "5000 entries", Show: opened("Find a machine", { items: machines }) },
  {
    title: "While the entries are loaded, when some are missing, and without any",
    Show: function States() {
      const Loading = opened("Loading", { items: [], busy: true });
      const Failed = opened("Failed", {
        items: machines.slice(0, 3),
        error: "Clusters could not be loaded.",
      });
      const Nothing = opened("Nothing", { items: [] });
      return (
        <>
          <Loading />
          <Failed />
          <Nothing />
        </>
      );
    },
  },
];
