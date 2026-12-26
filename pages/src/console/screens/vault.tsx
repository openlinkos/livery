import {
  examplePassword,
  folderCounts,
  folders,
  secrets,
  trackingReadings,
  trackingSecret,
} from "../data/vault.ts";
import { SecretPage, VaultLockedPage, VaultPage, type VaultPageProps } from "../pages/vault.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

const vault = (props: Partial<VaultPageProps> = {}) =>
  framed(
    "vault",
    <VaultPage
      secrets={secrets}
      folders={folders}
      counts={folderCounts}
      onAdd={nothing}
      onImport={nothing}
      defaultFavourites={["databases"]}
      onFavourite={nothing}
      onFolder={nothing}
      {...props}
    />,
  );

export const screens = {
  vault: () => vault(),
  "vault.item": () =>
    framed(
      "vault",
      <SecretPage
        secret={trackingSecret}
        value={examplePassword}
        folder="Production / Databases"
        readings={trackingReadings}
        onAct={nothing}
      />,
    ),
  "vault.empty-folder": () =>
    vault({
      folders: [...folders, { id: "new", name: "Customs" }],
      defaultFolder: "new",
    }),
  "vault.first-use": () => vault({ secrets: [] }),
  "vault.locked": () => framed("vault", <VaultLockedPage onUnlock={nothing} />),
} satisfies Screens;
