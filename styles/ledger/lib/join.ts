/** Class names in one string, without those that are not set. */
export const join = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(" ");
