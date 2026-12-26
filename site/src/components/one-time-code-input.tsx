import { Field, OneTimeCodeInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Checked() {
  const [code, setCode] = useState("");
  const [answer, setAnswer] = useState("From your authenticator app. 123456 is right.");
  const [error, setError] = useState("");
  const check = (code: string) => {
    if (code === "123456") {
      setAnswer("Right.");
      return;
    }
    setCode("");
    setError("This code is not right, or it is too old. Enter the one that is shown now.");
  };
  const change = (code: string) => {
    setCode(code);
    if (code) setError("");
  };
  return (
    <Field label="Code" help={answer} error={error}>
      <OneTimeCodeInput value={code} onValueChange={change} onValueCommit={check} />
    </Field>
  );
}

export const examples: readonly Example[] = [
  { title: "Checked when it is complete", Show: Checked },
  {
    title: "Not accepted",
    Show: () => (
      <Field label="验证码" error="验证码不正确或已过期，请输入当前显示的验证码。">
        <OneTimeCodeInput defaultValue="1234" />
      </Field>
    ),
  },
  {
    title: "Four digits, and eight",
    Show: () => (
      <>
        <OneTimeCodeInput label="Four digits" length={4} defaultValue="12" />
        <OneTimeCodeInput label="Eight digits" length={8} />
      </>
    ),
  },
  {
    title: "Being checked",
    Show: () => <OneTimeCodeInput label="Being checked" defaultValue="123456" disabled />,
  },
];
