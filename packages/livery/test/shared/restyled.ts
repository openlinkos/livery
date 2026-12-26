import { cdp } from "vitest/browser";

interface TraceEvent {
  readonly name: string;
  readonly ph: string;
  readonly args?: {
    readonly elementCount?: number;
    readonly beginData?: { readonly frame?: string };
    readonly data?: { readonly frame?: string; readonly message?: string };
  };
}
/** What the session of Playwright has beyond what Vitest says of it. */
interface Session {
  send(method: string, given?: object): Promise<unknown>;
  on(event: string, listen: (given: never) => void): void;
  off(event: string, listen: (given: never) => void): void;
}

/**
 * To how many elements the browser gave a style while something happened, each time that it did. It
 * is what the browser counts itself, and shows a rule that reaches far, wherever it stands.
 *
 * The browser tells of all pages that it has, and test files run beside each other in it. The page
 * leaves a mark, to find its own. Only one of them can ask at a time, so all of this stands in one
 * file of tests.
 */
export async function restyled(happens: () => Promise<unknown>): Promise<number[]> {
  const session = cdp() as unknown as Session;
  const events: TraceEvent[] = [];
  const collect = ({ value }: { readonly value: readonly TraceEvent[] }) => events.push(...value);
  session.on("Tracing.dataCollected", collect);
  await session.send("Tracing.start", {
    transferMode: "ReportEvents",
    traceConfig: { includedCategories: ["devtools.timeline"] },
  });
  const mark = `restyled ${crypto.randomUUID()}`;
  try {
    console.timeStamp(mark);
    await happens();
  } finally {
    const complete = new Promise<void>((resolve) => {
      const end = () => {
        session.off("Tracing.tracingComplete", end);
        resolve();
      };
      session.on("Tracing.tracingComplete", end);
    });
    await session.send("Tracing.end");
    await complete;
    session.off("Tracing.dataCollected", collect);
  }
  const own = events.find(({ args }) => args?.data?.message === mark)?.args?.data?.frame;
  if (!own) throw new Error("The mark is not in what the browser tells");
  return events
    .filter(
      ({ name, ph, args }) =>
        name === "UpdateLayoutTree" && ph === "X" && args?.beginData?.frame === own,
    )
    .map(({ args }) => args?.elementCount ?? 0);
}
