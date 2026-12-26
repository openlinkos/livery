import { CopyButton } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

export const examples: readonly Example[] = [
  {
    title: "Quiet, beside what it copies",
    Show: () => (
      <>
        <span>api-gateway.example.com</span>
        <CopyButton text="api-gateway.example.com" label="Copy the address" />
      </>
    ),
  },
  {
    title: "With its words, when copying is what one came for",
    Show: () => <CopyButton text="lvy_4f7c2a" label="Copy the token" emphasis="normal" />,
  },
  {
    title: "Fetches the text when it is pressed",
    Show: () => (
      <>
        <CopyButton
          label="Copy the password of db-primary"
          text={async () => {
            await wait(1500);
            return "correct horse battery staple";
          }}
        />
        <CopyButton
          label="Copy the password of db-primary"
          emphasis="normal"
          text={async () => {
            await wait(1500);
            return "correct horse battery staple";
          }}
        />
      </>
    ),
  },
  {
    title: "The text cannot be fetched",
    Show: () => (
      <>
        <CopyButton
          label="Copy the recovery key"
          text={() => Promise.reject(new Error("no permission"))}
        />
        <CopyButton
          label="复制恢复密钥"
          emphasis="normal"
          text={() => Promise.reject(new Error("no permission"))}
        />
      </>
    ),
  },
  {
    title: "Nothing to copy",
    Show: () => (
      <>
        <CopyButton text="" label="Copy the address" />
        <CopyButton text="" label="Copy the address" emphasis="normal" />
      </>
    ),
  },
];
