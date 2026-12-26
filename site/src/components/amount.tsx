import { Amount, Stack } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "Every measure",
    Show: () => (
      <>
        <Amount value={18_402} />
        <Amount value={214} unit="ms" />
        <Amount value={47_300_000_000} measure="bytes" />
        <Amount value={99.996} measure="percent" />
        <Amount value={660} measure="seconds" />
        <Amount value={0} measure="bytes" />
      </>
    ),
  },
  {
    title: "In sentences",
    Show: () => (
      <Stack>
        <p>
          Down for <Amount value={660} measure="seconds" />, the third time this month.
        </p>
        <p>
          备份共 <Amount value={41_200_000_000} measure="bytes" />
          ，比昨天多 <Amount value={0.2} measure="percent" />。
        </p>
      </Stack>
    ),
  },
];
