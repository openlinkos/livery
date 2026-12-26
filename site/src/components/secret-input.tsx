import { Field, SecretInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function NewPassword() {
  const [password, setPassword] = useState("horse battery");
  const strength = password.length < 8 ? "weak" : password.length < 14 ? "fair" : "strong";
  return (
    <Field label="New password" help="At least 8 characters. Longer is better than complicated.">
      <SecretInput
        autoComplete="new-password"
        value={password}
        onValueChange={setPassword}
        strength={password ? strength : undefined}
        generate
      />
    </Field>
  );
}

export const examples: readonly Example[] = [
  {
    title: "To sign in",
    Show: () => (
      <Field label="Password" error="The password does not match this account.">
        <SecretInput defaultValue="correct horse" />
      </Field>
    ),
  },
  { title: "A new one, generated or typed, with its strength", Show: NewPassword },
  {
    title: "Weak and strong",
    Show: () => (
      <>
        <SecretInput label="密码" defaultValue="1234" strength="weak" />
        <SecretInput label="密码" defaultValue="correct horse battery" strength="strong" />
      </>
    ),
  },
  {
    title: "A key that is stored and not shown",
    Show: () => (
      <Field label="API key" help="Leave it empty to keep the one that is stored.">
        <SecretInput type="token" placeholder="Unchanged" />
      </Field>
    ),
  },
  {
    title: "A key that was just made",
    Show: () => (
      <Field label="Your new key" help="It is shown only once. Copy it now.">
        <SecretInput type="token" value="lk_live_9f2c61a04e7b" readOnly />
      </Field>
    ),
  },
  {
    title: "Not available",
    Show: () => <SecretInput label="Not available" defaultValue="secret" disabled />,
  },
];
