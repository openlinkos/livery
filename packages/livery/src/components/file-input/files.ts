/** Whether a file fits one of these, which are written as in the `accept` of HTML. */
export function fits(file: File, accept: readonly string[] | undefined): boolean {
  if (!accept?.length) return true;
  const [name, type] = [file.name.toLowerCase(), file.type.toLowerCase()];
  return accept.some((entry) => {
    const wanted = entry.trim().toLowerCase();
    if (wanted.startsWith(".")) return name.endsWith(wanted);
    if (wanted.endsWith("/*")) return type.startsWith(wanted.slice(0, -1));
    return type === wanted;
  });
}

/** The same file chosen twice comes as two objects. */
export const isSame = (one: File, other: File): boolean =>
  one.name === other.name && one.size === other.size && one.lastModified === other.lastModified;

const keys = new WeakMap<File, number>();
let last = 0;

/** A key for React. Two different files can have one name. */
export function keyOf(file: File): number {
  const known = keys.get(file) ?? ++last;
  keys.set(file, known);
  return known;
}
