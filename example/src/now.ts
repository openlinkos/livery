/** The moment at which the example takes place, so that every picture of it is the same. */
export const now = Date.parse("2026-11-14T10:24:00Z");

export const minute = 60_000;
export const hour = 60 * minute;
export const day = 24 * hour;

/** The station keeps the time of its supply port. */
export const zone = "UTC";

/** Numbers that look random and are the same on every load. */
export function seeded(seed: string): () => number {
  let state = 2166136261;
  for (const letter of seed) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) + 0x6d2b79f5;
    const mixed = Math.imul(state ^ (state >>> 13), 3266489909);
    return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
  };
}
