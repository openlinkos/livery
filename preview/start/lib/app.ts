/**
 * What the style needs from the application around it. A project calls `connect` once, before the first page is
 * drawn, and example/app.tsx does it here. The rest of the style knows nothing of the application: words and
 * records come to a component as properties, and nothing is imported from the example, which no project has.
 */
export const app = {
  /** The address that a link carries for a place in the application. */
  href: (to: string) => to,
  /** Changes the address. */
  go: (to: string): unknown => window.location.assign(to),
};

export function connect(given: Partial<typeof app>) {
  Object.assign(app, given);
}
