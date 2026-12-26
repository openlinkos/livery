import { tell } from "./browser.ts";

/**
 * How many milliseconds the page has computed, without what the browser needs for styles and layout.
 * It is the time of the processor and not that of the clock: nothing is added while another program
 * has the processor. It still depends on how fast the machine is, so it is only good for a comparison
 * with other work that is done at the same moment.
 */
async function computed(callback: () => Promise<void>): Promise<number> {
  const until = async () => {
    const { metrics } = await tell<{
      metrics: readonly { readonly name: string; readonly value: number }[];
    }>("Performance.getMetrics");
    const seconds = (wanted: string) => metrics.find(({ name }) => name === wanted)?.value ?? 0;
    return seconds("TaskDuration") - seconds("LayoutDuration") - seconds("RecalcStyleDuration");
  };
  await tell("Performance.enable", { timeDomain: "threadTicks" });
  // What is drawn afterwards belongs to it as well. Without waiting, it would sometimes be counted.
  const drawn = async () => {
    for (let count = 0; count < 2; count++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  };
  try {
    await drawn();
    const before = await until();
    await callback();
    await drawn();
    return ((await until()) - before) * 1000;
  } finally {
    await tell("Performance.disable");
  }
}

/** One of two things that are compared: what makes it ready, and then what it costs. */
type Work = () => Promise<() => Promise<void>>;

/**
 * How many times the work of `known` something takes. Each has several turns, one after the other,
 * and the cheapest one counts: the first ones also pay for what the browser learns about the code.
 */
export async function timesTheWork(work: Work, known: Work): Promise<number> {
  const least = [Infinity, Infinity] as [number, number];
  for (let turn = 0; turn < 3; turn++) {
    for (const [place, prepare] of [work, known].entries()) {
      const run = await prepare();
      least[place as 0 | 1] = Math.min(least[place as 0 | 1], await computed(run));
    }
  }
  return least[0] / least[1];
}
