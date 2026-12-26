import { useContext, useState } from "react";
import { LocaleContext } from "../copy.ts";
import { factorAddress, factorSecret, sessions, tokens } from "../data/account.ts";
import { ines } from "../data/people.ts";
import { exampleToken } from "../data/vault.ts";
import { AccountPage, type AccountPageProps, type Looks } from "../pages/account.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing, works } from "./shared.tsx";

/** Keeps what is chosen, as the project would. */
export function Account(props: Partial<AccountPageProps>) {
  const language = useContext(LocaleContext);
  const [looks, setLooks] = useState<Looks>({
    mode: "system",
    density: "comfortable",
    language,
    terminal: {},
  });
  return (
    <AccountPage
      account={ines}
      sessions={sessions}
      tokens={tokens}
      looks={looks}
      onLooksChange={setLooks}
      onSaveProfile={works}
      onRemoveFactor={nothing}
      onEnd={works}
      onEndOthers={nothing}
      onNewToken={nothing}
      onRevoke={nothing}
      {...props}
    />
  );
}

const account = (props: Partial<AccountPageProps> = {}) =>
  framed("settings", <Account {...props} />);

export const screens = {
  account: () => account(),
  "account.second-factor": () =>
    account({ factor: { address: factorAddress, secret: factorSecret } }),
  "account.new-token": () => account({ newToken: exampleToken }),
  "account.unprotected": () => account({ account: { ...ines, secondFactor: false } }),
} satisfies Screens;
