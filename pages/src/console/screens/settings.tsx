import { machines } from "../data/machines.ts";
import { monitors } from "../data/monitors.ts";
import { recordCount } from "../data/records.ts";
import { secrets } from "../data/vault.ts";
import { workspace } from "../data/workspace.ts";
import { SettingsPage, type SettingsPageProps } from "../pages/settings.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing, works } from "./shared.tsx";

const settings = (props: Partial<SettingsPageProps> = {}) =>
  framed(
    "settings",
    <SettingsPage
      saved={workspace}
      lost={[
        { id: "machines", count: machines.length },
        { id: "monitors", count: monitors.length },
        { id: "secrets", count: secrets.length },
        { id: "records", count: recordCount },
      ]}
      onSave={works}
      onLeave={nothing}
      onTransfer={nothing}
      onDelete={nothing}
      {...props}
    />,
  );

const changes = { name: "Brindle Parcels Europe", address: "brindle-eu", keep: "400" };

export const screens = {
  settings: () => settings(),
  "settings.changed": () => settings({ defaultDraft: changes }),
  "settings.not-saved": () => settings({ defaultDraft: changes, addressTaken: true }),
  "settings.leaving": () => settings({ defaultDraft: changes, leaving: true }),
  "settings.deleting": () => settings({ defaultDeleting: true }),
  "settings.loading": () => settings({ saved: null }),
} satisfies Screens;
