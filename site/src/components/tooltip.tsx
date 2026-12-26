import { Button, Link, Tooltip } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "Around words",
    Show: () => (
      <p>
        The <Tooltip text="95 of 100 requests were faster than this.">p95</Tooltip> is 240 ms, and{" "}
        <Tooltip text="首字节时间：从发出请求到收到第一个字节。">TTFB</Tooltip> is 80 ms.
      </p>
    ),
  },
  {
    title: "Around a button and a link",
    Show: () => (
      <>
        <Tooltip text="Reads all records again. The page stays in use meanwhile.">
          <Button icon="refresh">Reindex</Button>
        </Tooltip>
        <Tooltip text="What changed since the version that is running, with the commands to bring worker-1.eu-central-1.internal.example.com up to date.">
          <Link href="/components/tooltip">Version 2.14</Link>
        </Tooltip>
      </>
    ),
  },
];
