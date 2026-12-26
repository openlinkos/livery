import { actions, text } from "@openlinkos/livery-example";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { Button } from "../components/button";
import { Checkbox } from "../components/choice";
import { Field, PasswordField, TextField } from "../components/field";
import { Link } from "../components/link";
import { navigate } from "../lib/navigation";
import { SignInPage } from "../recipes/sign-in-page";
import { StationMark } from "./brand";

const words = text.signIn;

export function Door() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);
  const [checked, setChecked] = useState(false);
  const [wrong, setWrong] = useState(false);
  return (
    <SignInPage
      brand={{ name: text.desk, mark: <StationMark /> }}
      title={words.title}
      error={wrong ? words.wrong : undefined}
      submit={words.submit}
      onSubmit={() => {
        setChecked(true);
        if (!email || !password) return;
        if (actions.signIn(email, password)) navigate("/");
        else setWrong(true);
      }}
      other={
        <Button icon={KeyRound} onClick={() => navigate("/")}>
          {words.passkey}
        </Button>
      }
      foot={<Link to="/about">{words.back}</Link>}
    >
      <Field label={words.email} error={checked && !email ? words.needEmail : undefined}>
        <TextField type="email" autoComplete="username" value={email} onChange={setEmail} />
      </Field>
      <Field label={words.password} error={checked && !password ? words.needPassword : undefined}>
        <PasswordField
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          showLabel={words.show}
        />
      </Field>
      <Checkbox checked={keep} onChange={setKeep} label={words.keep} />
    </SignInPage>
  );
}
