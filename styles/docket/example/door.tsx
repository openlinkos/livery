import { actions, conditions, format, now, text } from "@openlinkos/livery-example";
import { useState } from "react";
import { Button } from "../components/button";
import { Callout } from "../components/callout";
import { Checkbox } from "../components/choice";
import { Facts } from "../components/facts";
import { Field, PasswordField, TextField } from "../components/field";
import { Link } from "../components/link";
import { navigate } from "../lib/route";
import { SignInPage } from "../recipes/sign-in-page";
import { Horizon } from "./brand";

const words = text.signIn;

export function Door() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);
  const [checked, setChecked] = useState(false);
  const [wrong, setWrong] = useState(false);
  return (
    <SignInPage
      name={text.station}
      mark={<Horizon />}
      facts={
        <Facts
          facts={[
            {
              name: text.weather.temperature,
              value: `${format.number(conditions.temperature, 1)} °C`,
            },
            { name: text.weather.wind, value: `${conditions.wind} kn` },
            { name: text.weather.now, value: `${format.time(now)} UTC` },
          ]}
        />
      }
      title={words.title}
      wrong={wrong && <Callout tone="danger" title={words.wrong} />}
      onSubmit={() => {
        setChecked(true);
        if (!email || !password) return;
        if (actions.signIn(email, password)) navigate("/");
        else setWrong(true);
      }}
      answers={
        <>
          <Button onClick={() => navigate("/")}>{words.passkey}</Button>
          <Button kind="main" type="submit">
            {words.submit}
          </Button>
        </>
      }
      links={<Link to="/about">{words.back}</Link>}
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
