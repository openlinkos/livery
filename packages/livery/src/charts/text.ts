/**
 * About how wide a text is, in pixels. Good enough to leave out a word that would not fit; what has
 * to fit exactly is left to CSS. Chinese, Japanese and Korean are as wide as they are high.
 */
export function roughWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const letter of text) width += (letter.codePointAt(0) ?? 0) > 0x2e7f ? 1 : 0.58;
  return width * fontSize;
}

export interface Label {
  /** Where the thing is that the label belongs to. */
  readonly at: number;
  readonly width: number;
}

const distance = 8;

/**
 * The labels under a scale, as many as there is room for. `make` gives at most so many of them, in
 * even steps. Steps whose labels would touch are too small, and a label that would reach over the
 * edge is left out.
 */
export function fitLabels<Entry extends Label>(
  make: (most: number) => readonly Entry[],
  room: number,
): readonly Entry[] {
  // No label is narrower than this with the space beside it.
  for (let most = Math.floor(room / 24); most > 0; most--) {
    const labels = make(most);
    const free = labels.every(({ at, width }, index) => {
      const next = labels[index + 1];
      return !next || at + width / 2 + distance <= next.at - next.width / 2;
    });
    if (free) {
      return labels.filter(
        ({ at, width }) => at - width / 2 >= -0.5 && at + width / 2 <= room + 0.5,
      );
    }
  }
  return [];
}

/** The least that is worth showing of a name that is cut. */
const least = 40;

/**
 * Where names stand, and how much room each has until the next one. A name begins at its place. When
 * the next one is too close it ends there instead, if that is free. A name that fits neither way is
 * cut, and one with hardly any room is left out.
 */
export function placeNames<Entry extends Label>(
  names: readonly Entry[],
  room: number,
): (Entry & { readonly from: number; readonly room: number })[] {
  let taken = 0;
  return names.flatMap((name, index) => {
    if (name.at < 0 || name.at > room) return [];
    const next = names[index + 1]?.at;
    const end = next === undefined ? room : Math.min(room, next - distance);
    // At the end of the plot it moves forward as far as it has to.
    const after = Math.max(taken, Math.min(name.at, room - name.width));
    const before = name.at - name.width;
    const from = after + name.width > end && before >= taken ? before : after;
    const free = (from === before ? name.at : end) - from;
    if (Math.min(name.width, free) < Math.min(least, name.width)) return [];
    taken = from + Math.min(name.width, free) + distance;
    return [{ ...name, from, room: free }];
  });
}
