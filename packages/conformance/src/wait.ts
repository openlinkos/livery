import { expect } from "vitest";

interface Waiting {
  /** What is looked at, for the failure. */
  readonly message?: string;
  /** How many turns to wait. Each has 50 ms and a picture, so twenty take a second or more. */
  readonly turns?: number;
}

type Claims = ReturnType<typeof expect.poll>;

/**
 * Like `expect.poll`, and gives up after a number of turns of the page and not of the clock. When
 * other programs have the processor, the page gets its turns later, and so does this.
 */
export function poll(read: () => unknown, { message, turns = 20 }: Waiting = {}): Claims {
  // What is gone cannot be read. The failure still says what was looked at.
  const look = async () => {
    try {
      return await read();
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause);
      throw new Error(message === undefined ? reason : `${message}: ${reason}`, { cause });
    }
  };
  const claims = (not: boolean) =>
    new Proxy({} as Claims, {
      get(_, name) {
        // Nothing is claimed yet, so there is nothing to wait for.
        if (name === "then") return undefined;
        if (name === "not") return claims(!not);
        return async (...given: readonly unknown[]) => {
          for (let turn = 0; ; turn++) {
            try {
              const claim = expect(await look(), message);
              const matchers = (not ? claim.not : claim) as unknown as Record<
                string | symbol,
                (...given: readonly unknown[]) => unknown
              >;
              const matcher = matchers[name];
              if (!matcher) throw new TypeError(`expect has no ${String(name)}`);
              await matcher.apply(matchers, [...given]);
              return;
            } catch (error) {
              if (turn >= turns) throw error;
            }
            await new Promise((resolve) => setTimeout(resolve, 50));
            await new Promise((resolve) => requestAnimationFrame(resolve));
          }
        };
      },
    });
  return claims(false);
}
