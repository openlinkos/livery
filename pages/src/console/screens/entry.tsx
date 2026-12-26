import { recoveryCodes } from "../data/account.ts";
import { ines } from "../data/people.ts";
import {
  JoinPage,
  NewPasswordPage,
  NoticePage,
  RecoveryCodesPage,
  ResetPage,
  SecondFactorPage,
  SetupPage,
  SignInPage,
} from "../pages/entry.tsx";
import type { Screens } from "./screens.ts";
import { nothing, Sent } from "./shared.tsx";

export const screens = {
  "sign-in": () => <SignInPage onSignIn={nothing} />,
  "sign-in.refused": () => <SignInPage onSignIn={nothing} refused defaultEmail={ines.email} />,
  "sign-in.code": () => <SecondFactorPage onEnter={nothing} />,
  "sign-in.code-refused": () => <SecondFactorPage onEnter={nothing} refused />,
  setup: () => <SetupPage onCreate={nothing} />,
  "setup.recovery-codes": () => <RecoveryCodesPage codes={recoveryCodes} onDone={nothing} />,
  join: () => <JoinPage email="wilma@example.com" onJoin={nothing} />,
  "join.expired": () => <NoticePage about="expired" />,
  reset: () => <ResetPage onSend={nothing} />,
  "reset.sent": () => <NoticePage about="sent" onSendAgain={nothing} />,
  "reset.new-password": () => <NewPasswordPage onSet={nothing} />,
  "reset.too-weak": () => (
    <Sent>
      <NewPasswordPage onSet={nothing} defaultPassword="parcels26" />
    </Sent>
  ),
  verify: () => <NoticePage about="verified" />,
} satisfies Screens;
