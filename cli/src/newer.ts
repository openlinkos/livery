import { existsSync } from "node:fs";
import { join } from "node:path";
import { content } from "./content.ts";
import { type Lock, paths, readLock, self } from "./project.ts";
import {
  type Index,
  isDev,
  newest,
  order,
  type Release,
  type Store,
  type StyleRelease,
} from "./store.ts";

/** How long a command waits for the site before it begins without an answer, in milliseconds. */
const patience = 3000;

/**
 * The newest command, when it was changed after the one that runs. The number cannot tell: a version in the making
 * keeps its number and its address. A command that runs from a clone has no day, and nothing is newer than it.
 */
export function newerTool({ livery }: Index): Release | undefined {
  const release = newest(livery);
  return content.changed && release?.changed && release.changed > content.changed
    ? release
    : undefined;
}

/** Whether this version of the style is newer than the one that the project has. */
export function isNewer(release: StyleRelease, lock: Lock): boolean {
  if (release.version !== lock.version) return order(lock.version, release.version) <= 0;
  return Boolean(lock.sha256 && release.sha256) && release.sha256 !== lock.sha256;
}

/** The newest version of the style, when it is not the one that the project has. */
function newerStyle({ styles }: Index, lock: Lock): StyleRelease | undefined {
  const release = newest(styles[lock.style]);
  return release && isNewer(release, lock) ? release : undefined;
}

export const dayOf = (at: string) =>
  new Date(at).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export function newerStyleText({ name, version }: StyleRelease, lock: Lock): string {
  // The ending is only needed to tell the version in the making from the one that was released.
  const both = [version, lock.version];
  const [now, own] = both.every(isDev) ? both.map((one) => one.replace(/-dev$/, "")) : both;
  return now === own
    ? `${name} ${now} was changed after it was copied into this project.`
    : `There is ${name} ${now}, and this project has ${own}.`;
}

/** Two lines about what is newer on the site than in the project, or nothing. */
export async function newerText(root: string, store: Store): Promise<string | undefined> {
  const lock = readLock(root);
  if (!lock) return undefined;
  const index = await store.index(patience);
  const [style, tool] = [newerStyle(index, lock), newerTool(index)];
  if (!style && !tool) return undefined;
  const isRecorded = existsSync(join(root, paths.record, "record.json"));
  const what = [
    ...(style ? [newerStyleText(style, lock)] : []),
    ...(tool?.changed
      ? [
          `There is ${style ? "also " : ""}a livery command of ${dayOf(tool.changed)}, which is newer than this one.`,
        ]
      : []),
  ];
  const brings = style
    ? [
        `It brings what was added and corrected since, and keeps what this project has changed in ${lock.path}${isRecorded ? ", and the record" : ""}.`,
        `What is new in ${style.name}: ${store.origin}/styles/${lock.style}/changes.md`,
      ]
    : [
        `It replaces the command and its skills, and leaves ${isRecorded ? `${lock.path} and the record as they are` : `${lock.path} as it is`}.`,
      ];
  return [
    what.join(" "),
    `To take ${style && tool ? "both" : "it"} over, commit and run: ${self} update. ${brings.join(" ")}`,
  ].join("\n");
}
