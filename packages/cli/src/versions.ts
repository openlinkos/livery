// As much of version numbers as is needed to find what lies between two of them.

const parts = /^(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?/;
export const isVersion = (text: string) => parts.test(text);

/** Below 0 when the first one is older. A candidate comes before its release. */
export function compareVersions(a: string, b: string): number {
  const [one, other] = [parts.exec(a), parts.exec(b)];
  for (const at of [1, 2, 3]) {
    const apart = Number(one?.[at] ?? 0) - Number(other?.[at] ?? 0);
    if (apart !== 0) return apart;
  }
  const [first, second] = [one?.[4], other?.[4]];
  if (first === second) return 0;
  if (first === undefined) return 1;
  if (second === undefined) return -1;
  return first.localeCompare(second, "en", { numeric: true });
}

/** `^0.1.0` becomes `^0.2.0`. A tag or a star stays, and what is not from a registry has no answer. */
export function rangeWith(range: string, version: string): string | undefined {
  const [, sign, rest = ""] = /^([\^~]?)(.*)$/.exec(range) ?? [];
  if (isVersion(rest)) return `${sign}${version}`;
  return /^(latest|next|\*)$/.test(range) ? range : undefined;
}

export interface Release {
  readonly version: string;
  /** What the changelog says about it. */
  readonly text: string;
}

/** The releases after one version and up to another, the oldest first. */
export function releasesBetween(changelog: string, from: string, to: string): readonly Release[] {
  const [, ...sections] = changelog.split(/^## (?=v?\d)/m);
  return sections
    .map((section) => {
      const end = section.indexOf("\n");
      const version = (end < 0 ? section : section.slice(0, end)).trim().replace(/^v/, "");
      return { version, text: end < 0 ? "" : section.slice(end).trim() };
    })
    .filter(
      ({ version }) =>
        isVersion(version) &&
        compareVersions(version, from) > 0 &&
        compareVersions(version, to) <= 0,
    )
    .sort((a, b) => compareVersions(a.version, b.version));
}
