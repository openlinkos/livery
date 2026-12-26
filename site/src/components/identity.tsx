import { Code, Identity } from "@openlinkos/livery";
import type { Example } from "../example.ts";
// As a file, because the policy of the site does not allow pictures that are written into the code.
import ada from "./identity-ada.svg?no-inline";

export const examples: readonly Example[] = [
  {
    title: "Every kind",
    Show: () => (
      <>
        <Identity label="Ada Lin" picture={ada} />
        <Identity label="Grace Hopper" />
        <Identity kind="agent" label="deploy-bot" />
        <Identity kind="machine" label="db-primary" />
        <Identity kind="thing" icon="cluster" label="eu-central" />
        <Identity kind="thing" label="Acme" />
        <Identity kind="nobody" label="No owner" />
      </>
    ),
  },
  {
    title: "With a second line, and an address",
    Show: () => (
      <>
        <Identity
          label="Ada Lin"
          picture={ada}
          description="ada@example.com"
          href="/components/identity"
        />
        <Identity
          kind="machine"
          label="db-primary"
          description={<Code>10.0.0.4</Code>}
          href="/components/identity"
        />
        <Identity label="周晓雨" description="平台工程师" />
      </>
    ),
  },
  {
    title: "Only the mark",
    Show: () => (
      <>
        <Identity label="Ada Lin" picture={ada} markOnly />
        <Identity label="Grace Hopper" markOnly href="/components/identity" />
        <Identity kind="agent" label="deploy-bot" markOnly />
        <Identity kind="nobody" label="No owner" markOnly />
      </>
    ),
  },
  {
    title: "Long names",
    Show: () => (
      <Identity
        kind="machine"
        label="db-primary-eu-central-1a.internal.example.com-wiederherstellungsschlüsselverwaltung"
        description="数据库主节点，负责订单、支付、库存与用户数据的写入，每天凌晨两点备份一次"
      />
    ),
  },
];
