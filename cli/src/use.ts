import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type Brought,
  bring,
  browserLine,
  installs,
  legacyOf,
  mustBeReact,
  parted,
  releaseOf,
  settle,
  toolHere,
  whereSkill,
} from "./bring.ts";
import { content } from "./content.ts";
import { find, sources } from "./files.ts";
import { tooOldFor } from "./library.ts";
import { dayOf, isNewer, newerStyleText } from "./newer.ts";
import {
  type Interface,
  interfaceOf,
  type Lock,
  paths,
  readLock,
  self,
  sourceOf,
} from "./project.ts";
import { count, list, UserError } from "./say.ts";
import { filesOf, type Store, type StyleRelease } from "./store.ts";
import { partsOf } from "./styles.ts";
import { unrecorded } from "./which.ts";

export interface UseOptions {
  to?: string | undefined;
  /** The project has an interface, or it has none, whatever it looks like. */
  as?: "new" | "existing" | undefined;
  /** What the change of style costs was said already. */
  planned?: boolean;
}

const numbered = (steps: (string | string[] | false)[]) =>
  steps
    .filter((one) => one !== false)
    .map((one, at) => {
      const [first, ...rest] = [one].flat();
      return [`${at + 1}. ${first}`, ...rest.map((line) => `   ${line}`)].join("\n");
    })
    .join("\n");

const added = ({ lock, notes }: Brought) =>
  `Also written: .livery/ (this command, and what was copied), three skills in .claude/skills and .agents/skills, and a section in ${list(notes)}. Commit all of it before you change anything in ${lock.path}.`;

/** The line for the settings of TypeScript, when the type check would stop at a file of the style without it. */
function libraryStep(root: string, { lock, manifest, files }: Brought): string[] | false {
  const old = tooOldFor(root, lock.path, files);
  return (
    old !== undefined && [
      `${manifest.name} uses methods of ${old.needs}, and ${old.file} has ${old.has}, so the type check stops at files of ${manifest.name}. ${old.isThere ? "Change this line of" : "Add this line to"} its compilerOptions. Only the type check reads it:`,
      old.line,
    ]
  );
}

function forNew(root: string, brought: Brought, found: Interface): string {
  const { lock, manifest, files } = brought;
  const recipes = partsOf(manifest)
    .filter((one) => one.kind === "recipe")
    .map((one) => one.name);
  const { now, later } = installs(root, files);
  const lines = [...later, ...now];
  return [
    `${manifest.name} ${lock.version} is in ${lock.path}. ${
      found.is === "none"
        ? "This project has no interface yet."
        : `This project has only the interface of a template (${list(found.files.slice(0, 3))}). Replace it.`
    }`,
    "Do this next, in this order:",
    numbered([
      `Read ${whereSkill("livery-build-ui")}. It has the rules, the recipes and the steps.`,
      lines.length > 0 && ["Install what the components are built on:", ...lines],
      libraryStep(root, brought),
      `Set the style up as this says: ${self} guide start`,
      [
        `Build each page from a recipe. For its properties and an example: ${self} guide <recipe>`,
        `Recipes: ${recipes.join(", ")}`,
      ],
      [
        `Check until it ends with 0: ${self} check`,
        `It opens the pages in a browser. When the project has no Playwright: ${browserLine(root)}`,
      ],
    ]),
    added(brought),
  ].join("\n\n");
}

/** Names of values that both styles have, and the places at which files of the project use them. */
function sharedNames(root: string, lock: Lock, both: string[]): string {
  if (both.length === 0) return "";
  const without = [lock.path, ...(lock.old ? [lock.old] : [])];
  const uses = find(sources(root, lock.source, without), /var\((--[\w-]+)/, (match) =>
    both.includes(match[1] ?? "") ? (match[1] ?? "") : null,
  );
  if (uses.length === 0) return "";
  return [
    `${count(uses.length, "place")} in files of the project use a name that both styles have. It can have another job in the new one, and no check can tell. Look at each:`,
    ...uses.slice(0, 6).map((one) => `  ${one.path}:${one.line}  ${one.words}`),
    ...(uses.length > 6 ? [`  and ${uses.length - 6} more`] : []),
  ].join("\n");
}

interface Before {
  /** What is there now, as a person would say it. */
  what: string;
  /** Names of values that the old style has as well. */
  both: string[];
  /** An earlier version of the command brought it. */
  isLegacy: boolean;
  planned: boolean;
}

function forExisting(
  root: string,
  brought: Brought,
  { what, both, isLegacy, planned }: Before,
): string {
  const { lock, manifest, files } = brought;
  const { now, later } = installs(root, files);
  return [
    `${manifest.name} ${lock.version} is in ${lock.path}, beside ${what}. The interface itself was not changed.`,
    "Do this next, in this order:",
    numbered([
      `Commit. Then read ${whereSkill("livery-switch-style")} and ${whereSkill("livery-build-ui")}.`,
      !planned &&
        `See which recipe each page becomes, what has to be gone at the end, and what ${manifest.name} cannot do that this project does: ${self} switch ${lock.style} --plan`,
      now.length > 0 && [
        "Install what the components are built on. It changes no page, and a build with a type check stops without it:",
        ...now,
      ],
      libraryStep(root, brought),
      [
        "Make the record of the old interface. Change no page until it says that the record is locked, because afterwards nothing can show what was lost:",
        `${self} record --url <address>`,
        "The address is that of a built version. With a server for development this command and compare take much longer. Use one only when the data stands in the source.",
        `Build with source maps and do not minify, such as with vite build --sourcemap --minify false. Otherwise compare cannot tell which files a page uses, and opens every page after each change. More: ${self} guide states`,
        ...(later.length > 0
          ? [
              `The type check stops at files of ${manifest.name} until the next step is done. Build without it for the record, such as with vite build alone.`,
            ]
          : []),
        "A large product takes ten minutes or more. Read the skills and the guides of the recipes meanwhile.",
        `When the project has no Playwright: ${browserLine(root)}`,
      ],
      later.length > 0 && [
        "Install these now that the record is locked. The old interface uses them in another version, so its pages can change:",
        ...later,
      ],
      `Set the style up as this says: ${self} guide start`,
      [
        "Compose every page anew from a recipe, one by one as the plan lists them. Shared components with the new style inside are not enough: the pages would keep their old composition.",
        `Remove ${lock.old ?? "every style sheet and component of the old interface"}, and the packages that only it needed, until nothing is left.`,
      ],
      [
        `Build again, compare with the record, and answer what it asks: ${self} compare --url <address>`,
        "After a change do the same again. It opens only the pages that the change affects.",
      ],
      `Check until it ends with 0: ${self} check`,
      `Look at every page: ${self} look`,
      `Before you say that the change is done, build again and compare every page: ${self} compare --again --url <address>`,
    ]),
    sharedNames(root, lock, both),
    isLegacy &&
      "livery.json is from an earlier version of the command. Nothing reads it any more, so remove it.",
    added(brought),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * In a project that has this style already the command and the skills are replaced, and nothing else. A change of style
 * can have been left in the middle, so this says how to go on and never how to begin.
 */
function goOn(root: string, lock: Lock, release: StyleRelease): string {
  const folder = join(root, lock.path);
  if (!existsSync(join(folder, "style.json")))
    throw new UserError(
      `${lock.path} has no style.json, and ${paths.lock} says that ${release.name} is there. Get the folder back from Git, or remove ${paths.lock} to begin anew. Nothing was changed.`,
    );
  // The skills name the rules of the style as the project has it. The site may not have that version any more.
  const { notes } = settle(root, { ...lock, livery: content.version }, filesOf(folder));
  const hasRecord = existsSync(join(root, paths.record, "record.json"));
  const untouched = [lock.path, "the pages", ...(hasRecord ? ["the record", "its answers"] : [])];
  const steps = lock.new
    ? [
        `Before you change a page, read ${whereSkill("livery-build-ui")}.`,
        `Check until it ends with 0: ${self} check`,
      ]
    : [
        unrecorded(root) ??
          `See whether the change of style is finished. The first line of this says when it is not: ${self} check --files`,
        `While something of the interface before is left, go on from step 5 of ${whereSkill("livery-switch-style")}.${hasRecord ? " The steps before it are done. Keep the record that is there." : ""}`,
        hasRecord
          ? [
              "After a change build again, until both of these end with 0:",
              `${self} compare --url <address>`,
              `${self} check`,
            ]
          : `Check until it ends with 0: ${self} check`,
      ];
  return [
    `${release.name} ${lock.version} is in ${lock.path} already. The command, its skills and the section in ${list(notes)} are now those of ${content.changed ? dayOf(content.changed) : content.version}. Nothing was changed in ${list(untouched, "or")}.`,
    "Go on like this:",
    numbered([
      isNewer(release, lock) &&
        `${newerStyleText(release, lock)} Commit, then take it over. What the project has changed in ${lock.path} stays: ${self} update`,
      ...steps,
    ]),
  ].join("\n\n");
}

/** Brings a style into a project, whatever is there, and says what to do next. */
export async function use(
  root: string,
  wanted: string,
  store: Store,
  { to, as, planned = false }: UseOptions = {},
): Promise<string> {
  mustBeReact(root, `use ${wanted}`);
  // Nothing is written when the command cannot leave itself in the project.
  toolHere();
  const release = await releaseOf(store, wanted);
  const lock = readLock(root);
  if (lock?.style === release.id) return goOn(root, lock, release);
  const legacy = lock ? undefined : legacyOf(root);
  const before = lock ?? (legacy && { ...legacy, version: "", sha256: "" });
  const oldFiles =
    before?.version &&
    (await store
      .files(before.style, before.version, before.sha256 || undefined)
      .catch(() => undefined));
  if (legacy?.style === release.id)
    throw new UserError(
      `This project has ${legacy.style} in ${legacy.path} already, from an earlier version of the command, and no record of how it was copied. To take it over: commit, remove ${legacy.path} and livery.json, and run this again. git diff then shows what the project had changed in its copy, so that you can bring it back. Nothing was changed.`,
    );
  const old = before && existsSync(join(root, before.path)) ? before : undefined;
  const found = interfaceOf(root, sourceOf(root), old ? [old.path] : []);
  const isThere = as ? as === "existing" : found.is === "there" || Boolean(old);
  const files = await store.files(release.id, release.version, release.sha256 || undefined);
  const names =
    old && parted(root, { path: old.path, ...(oldFiles && { files: oldFiles }) }, files);
  const brought = await bring(root, {
    store,
    release,
    to,
    isNew: !isThere,
    ...(isThere && {
      replaces: names ? names.only : found.packages.map((one) => `"${one}"`),
    }),
    ...(old && { old: old.path }),
  });
  if (!isThere) return forNew(root, brought, found);
  const kits = found.kits.length > 0 ? `, ${list(found.kits)}` : "";
  return forExisting(root, brought, {
    what: old
      ? `${old.style}${old.version && ` ${old.version}`} in ${old.path}`
      : `the interface that this project has (${count(found.files.length, "file")}${kits})`,
    both: names?.both ?? [],
    isLegacy: Boolean(legacy),
    planned,
  });
}
