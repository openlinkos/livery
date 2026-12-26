import { Code, FactList, QrCode, Stack } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "For an authenticator app",
    Show: () => (
      <Stack>
        <QrCode
          label="Code for the authenticator app"
          value="otpauth://totp/Example:ada?secret=EXAMPLEONLY&issuer=Example"
        />
        <FactList
          items={[
            {
              id: "key",
              label: "Or enter this key by hand",
              value: <Code copy>EXAM PLEO NLY</Code>,
            },
          ]}
        />
      </Stack>
    ),
  },
  {
    title: "Long and short",
    Show: () => (
      <>
        <QrCode label="The number 7" value="7" />
        <QrCode
          label="An address with everything in it"
          value={`https://console.example.com/join?${"team=depots&".repeat(24)}`}
        />
      </>
    ),
  },
];
