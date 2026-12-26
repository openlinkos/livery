import { cdp } from "vitest/browser";

/** How long the browser may take for one thing, in milliseconds. After that it hangs. */
const patience = 30_000;

/**
 * Tells the browser itself to do something. The way through Playwright takes several steps for each
 * thing and waits for frames between them. On a busy machine that is most of what a check waits for.
 */
export async function tell<Answer = unknown>(
  method: string,
  params: Readonly<Record<string, unknown>> = {},
): Promise<Answer> {
  const session = cdp() as unknown as {
    send(method: string, params: Readonly<Record<string, unknown>>): Promise<Answer>;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hangs = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`the browser never answered ${method}`)), patience);
  });
  try {
    return await Promise.race([session.send(method, params), hangs]);
  } finally {
    clearTimeout(timer);
  }
}

/** Where the page of the tests stands in the window of the browser. */
export const corner = (): { readonly x: number; readonly y: number } => {
  const { x, y } = window.frameElement?.getBoundingClientRect() ?? { x: 0, y: 0 };
  return { x, y };
};
