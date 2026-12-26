/** Numbers that look as if by chance and are the same every time, so that pictures can be compared. */
export interface Chance {
  /** From 0 up to, and not including, 1. */
  next(): number;
  between(low: number, high: number): number;
  whole(low: number, high: number): number;
  pick<const Things extends readonly unknown[]>(things: Things): Things[number];
  /** Whether something happens that happens so often, from 0 to 1. */
  is(share: number): boolean;
}

export function chance(seed: number): Chance {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
  const whole = (low: number, high: number) => low + Math.floor(next() * (high - low + 1));
  return {
    next,
    between: (low, high) => low + next() * (high - low),
    whole,
    pick: (things) => things[whole(0, things.length - 1)],
    is: (share) => next() < share,
  };
}
