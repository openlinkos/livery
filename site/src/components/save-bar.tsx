import { Button, Field, SaveBar, Stack, TextInput, Toasts, toast } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const saved = { name: "api-gateway", region: "eu-central-1", owner: "Platform", notes: "" };
type Settings = typeof saved;

const labels: Record<keyof Settings, string> = {
  name: "Name",
  region: "Region",
  owner: "Owner",
  notes: "Notes",
};
const keys = Object.keys(labels) as (keyof Settings)[];

function SettingsPage() {
  const [before, setBefore] = useState(saved);
  const [now, setNow] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [fails, setFails] = useState(true);

  return (
    <Stack>
      {keys.map((key) => (
        <Field key={key} label={labels[key]}>
          <TextInput
            value={now[key]}
            onValueChange={(value) => setNow((last) => ({ ...last, [key]: value }))}
          />
        </Field>
      ))}
      <SaveBar
        items={keys
          .filter((key) => now[key] !== before[key])
          .map((key) => ({
            id: key,
            label: labels[key],
            before: before[key],
            after: now[key],
          }))}
        busy={busy}
        error={error}
        onSave={() => {
          setBusy(true);
          setError(undefined);
          setTimeout(() => {
            setBusy(false);
            setFails(!fails);
            if (fails) {
              setError("The server did not answer. Try again.");
              return;
            }
            setBefore(now);
            toast({ title: "Settings of api-gateway saved" });
          }, 1200);
        }}
        onDiscard={() => {
          setError(undefined);
          setNow(before);
        }}
      />
      <Toasts />
    </Stack>
  );
}

function Appearing() {
  const [there, setThere] = useState(true);
  return (
    <Stack>
      <Button onPress={() => setThere(!there)}>{there ? "Hide it" : "Show it"}</Button>
      <SaveBar
        items={
          there
            ? [
                {
                  id: "host",
                  label: "数据库主节点",
                  before: "db-primary-eu-central-1a.internal.example.com",
                  after: "db-primary-eu-central-1b.internal.example.com",
                },
                { id: "key", label: "Key" },
                { id: "disk", label: "Disk", before: "40 GB", after: "80 GB" },
                { id: "backup", label: "Backups" },
                { id: "alerts", label: "Alerts" },
              ]
            : []
        }
        action="Save and restart"
        onSave={() => setThere(false)}
        onDiscard={() => setThere(false)}
      />
    </Stack>
  );
}

export const examples: readonly Example[] = [
  { title: "Change a field. The first try to save fails", Show: SettingsPage },
  { title: "Many changes, long and in Chinese", Show: Appearing },
];
