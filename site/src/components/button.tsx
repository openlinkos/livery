import { Button } from "@openlinkos/livery";
import { button } from "@openlinkos/livery-spec";
import { useState } from "react";
import type { Example } from "../example.ts";

type Intent = keyof typeof button.props.intent.values;
const intents = Object.keys(button.props.intent.values) as Intent[];

/** What a button of each intent does, and one that stands back beside it. */
const actions: Readonly<Record<Intent, readonly [string, string]>> = {
  neutral: ["Restart", "Cancel"],
  primary: ["Add machine", "Add another"],
  danger: ["Delete machine", "Delete its backups"],
};

function Intents() {
  const [pressed, setPressed] = useState("");
  return (
    <>
      {intents.map((intent) => {
        const [action] = actions[intent];
        return (
          <Button key={intent} intent={intent} onPress={() => setPressed(action)}>
            {action}
          </Button>
        );
      })}
      {intents.map((intent) => {
        const [, action] = actions[intent];
        return (
          <Button key={intent} intent={intent} emphasis="quiet" onPress={() => setPressed(action)}>
            {action}
          </Button>
        );
      })}
      <output>{pressed && `You pressed “${pressed}”.`}</output>
    </>
  );
}

function Work() {
  const [busy, setBusy] = useState(false);
  const work = () => {
    setBusy(true);
    setTimeout(() => setBusy(false), 2000);
  };
  return (
    <>
      <Button icon="refresh" busy={busy} onPress={work}>
        Restart api-gateway
      </Button>
      <Button disabled>Not available</Button>
      <Button intent="primary" disabled>
        Not available
      </Button>
      <Button href="/components/link">Leads to a page</Button>
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Every intent, normal and quiet", Show: Intents },
  { title: "Busy for two seconds, not available, with an address", Show: Work },
  {
    title: "Long words, and Chinese",
    Show: () => (
      <>
        <Button icon="key">
          Wiederherstellungsschlüsselverwaltung für db-primary-eu-central-1a öffnen
        </Button>
        <Button icon="add" intent="primary">
          新建虚拟机
        </Button>
      </>
    ),
  },
];
