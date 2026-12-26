/**
 * How long a check may take, in milliseconds. It says nothing about a component. What hangs is found
 * by the one thing that gets no answer, so this can leave a busy machine all the time that it needs.
 */
export const checkLimit = 300_000;

/** How long to wait for a check that is over its time. */
const patience = 20_000;

let last: Promise<unknown> = Promise.resolve();

/**
 * Runs a check when the one before has ended. One that is over its time is given up, and still goes
 * on in the page. The next one would meet its component, its colours and its keys, and fail as well.
 */
export function inTurn(run: () => Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const enough = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, patience);
  });
  const turn = Promise.race([last, enough]).then(() => {
    clearTimeout(timer);
    return run();
  });
  last = turn.catch(() => {});
  return turn;
}
