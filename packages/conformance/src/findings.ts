/**
 * Fails with everything that was found, one to a line. An assertion on a list would say how long
 * the list is and not what is in it.
 */
export function expectNone(found: readonly string[], what: string): void {
  if (found.length === 0) return;
  throw new Error([what, ...new Set(found)].join("\n- "));
}
