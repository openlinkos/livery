import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { legacyOf } from "./bring.ts";
import { NotLooked } from "./browser.ts";
import { changedIn } from "./changes.ts";
import { content } from "./content.ts";
import { type Dropped, readDropped } from "./dropped.ts";
import { sources } from "./files.ts";
import { gather } from "./gather.ts";
import { type Held, heldText, nothingHeld } from "./held.ts";
import { type Lock, readLock, self, sourceOf } from "./project.ts";
import { count, list, short } from "./say.ts";
import { type Can, type Manifest, partsOf, styleAt } from "./styles.ts";
import { canOf, partsUsed, type Seen, type Used, usesOf, whatOf } from "./uses.ts";
import { desktop } from "./visit.ts";

export interface StyleHere {
  path: string;
  manifest: Manifest;
}

/** The styles of a project: the one that its pages are built with, and one that was copied beside it already. */
export function stylesOf(root: string): {
  current?: StyleHere;
  beside?: StyleHere;
  /** Folders that hold a style, and so nothing of the project. */
  folders: string[];
  source: string[];
} {
  const lock: Lock | undefined = readLock(root);
  const legacy = lock ? undefined : legacyOf(root);
  const at = (path: string | undefined) =>
    path && existsSync(join(root, path, "style.json"))
      ? { path, manifest: styleAt(join(root, path)).manifest }
      : undefined;
  const old = at(lock?.old);
  const own = at(lock?.path ?? legacy?.path);
  const folders = [old?.path, own?.path].filter((one) => one !== undefined);
  const source = lock?.source ?? sourceOf(root);
  // A style that no page takes anything from was only copied. The pages are still something else.
  const isUsed = own && !old && partsUsed(sources(root, source, folders), own).length > 0;
  const current = old ?? (isUsed ? own : undefined);
  return {
    ...(current && { current }),
    ...(own && own !== current && { beside: own }),
    folders,
    source,
  };
}

export interface PlanItem extends Used {
  what: string;
  /** What the style says about it: why it has it not, or how it is done there. */
  says: string;
}

export interface Plan {
  from: string;
  to: string;
  /** This project uses it, and the new style does not have it. */
  lost: PlanItem[];
  /** The new style has another way to it. */
  otherwise: PlanItem[];
  /** Neither style says anything about it. */
  unknown: PlanItem[];
  /** How many other things that were found here the new style has. */
  has: number;
  /** Parts of the old style that the project uses and that the new one has no part for. */
  parts: { part: string; what: string; files: string[] }[];
  places: { name: string; says: string }[];
  /** An earlier change left it out. */
  dropped: (Dropped & { can: "yes" | "no" | "see" })[];
  pages: string[];
  /** Which recipe each page becomes, as a proposal. Without a browser it names files in place of addresses. */
  compose: { recipe: string; pages: string[] }[];
  /** Files of the old style that the project has changed in its copy. */
  changed: string[];
  /** Why the pages were not looked at. */
  blind?: string;
  notLooked: number;
  /** What was kept from the server while the pages were looked at. */
  held: Held;
}

export interface PlanWishes {
  url?: string | undefined;
  /** Only the source, without a browser. */
  files?: boolean | undefined;
  most?: number | undefined;
}

/** Compares what this project does with its interface with what another style can do. Nothing is changed. */
export async function planOf(
  root: string,
  target: { manifest: Manifest; read: (path: string) => string },
  { url, files, most }: PlanWishes,
): Promise<Plan> {
  const { current, folders, source } = stylesOf(root);
  let gathered: Awaited<ReturnType<typeof gather>> | undefined;
  let blind = files ? "--files was given" : undefined;
  if (!files)
    try {
      gathered = await gather(root, {
        url,
        source,
        style: folders,
        few: true,
        most,
        recipes: Object.fromEntries(
          (current ? partsOf(current.manifest) : [])
            .filter((one) => one.kind === "recipe")
            .map((one) => [one.export, one.name])
            .map(([name = "", recipe = ""]) => [recipe, name]),
        ),
      });
    } catch (error) {
      if (!(error instanceof NotLooked)) throw error;
      blind = error.message;
    }
  const { used, parts } = usesOf(root, source, folders, current, gathered);
  const { manifest, read } = target;
  const plan: Plan = {
    from: current ? `${current.manifest.name} ${current.manifest.version}` : "the interface",
    to: `${manifest.name} ${manifest.version}`,
    lost: [],
    otherwise: [],
    unknown: [],
    has: 0,
    parts: [],
    places: [],
    dropped: [],
    pages: gathered?.pages ?? [],
    compose: [],
    changed: [],
    ...(blind && { blind }),
    notLooked: gathered?.notLooked.length ?? 0,
    held: gathered?.held ?? nothingHeld(),
  };
  const oldText = (path: string) =>
    current && existsSync(join(root, current.path, path))
      ? readFileSync(join(root, current.path, path), "utf8")
      : "";
  for (const one of used) {
    const can: Can | undefined = canOf(manifest, one.id, read);
    // A detail that the style of now has not either is something the project has built itself, or nothing.
    if (content.uses.details[one.id] && one.seen.length === 0)
      if (!current || canOf(current.manifest, one.id, oldText) !== "has") continue;
    const item = { ...one, what: whatOf(one.id), says: "" };
    if (can === undefined) plan.unknown.push(item);
    else if (can === "has") plan.has++;
    else if ("stands-in" in can) plan.otherwise.push({ ...item, says: can["stands-in"] });
    else if (content.uses.details[one.id]?.kept)
      plan.otherwise.push({ ...item, says: can["has-not"] });
    else plan.lost.push({ ...item, says: can["has-not"] });
  }
  if (current) {
    const there = new Set(partsOf(manifest).map((one) => one.name));
    const byPart = new Map<string, string[]>();
    for (const { part, path, line } of parts)
      if (!there.has(part)) byPart.set(part, [...(byPart.get(part) ?? []), `${path}:${line}`]);
    const known = partsOf(current.manifest);
    plan.parts = [...byPart].map(([part, all]) => ({
      part,
      what: known.find((one) => one.name === part)?.what ?? "",
      files: all,
    }));
  }
  const recipes = partsOf(manifest).filter((one) => one.kind === "recipe" && one.name !== "frame");
  const found = gathered
    ? gathered.places
        .filter((one) => one.width === desktop.width)
        .map((one) => [one.recipe, one.shape] as const)
    : parts.map((one) => [one.part, one.path] as const);
  plan.compose = recipes
    .map(({ name }) => ({
      recipe: name,
      pages: [...new Set(found.filter(([one]) => one === name).map(([, page]) => page))].sort(),
    }))
    .filter((one) => one.pages.length > 0);
  const lock = readLock(root);
  if (lock && !lock.old && lock.path === current?.path)
    plan.changed = changedIn(root, lock).map((one) => one.path);
  const usedParts = new Set(parts.map((one) => one.part));
  plan.places = content.uses.places.flatMap(({ decision, name, part }) => {
    const [before, says] = [
      current?.manifest.decisions?.[decision],
      manifest.decisions?.[decision],
    ];
    if (!says || before === says || (current && !usedParts.has(part))) return [];
    return [{ name, says }];
  });
  plan.dropped = readDropped(root)
    .filter((one) => !one.back)
    .map((one) => {
      const can = one.needs ? canOf(manifest, one.needs, read) : undefined;
      return {
        ...one,
        can: can === undefined ? "see" : typeof can === "object" && "has-not" in can ? "no" : "yes",
      };
    });
  return plan;
}

/** "/loans and /objects at 1440 and 390", from single pages at single widths. */
export function placesText(seen: Seen[], most = 4): string {
  const byWidth = new Map<string, string[]>();
  for (const address of [...new Set(seen.map((one) => one.address))]) {
    const widths = seen
      .filter((one) => one.address === address)
      .map((one) => one.width)
      .sort((one, other) => other - one);
    const key = list([...new Set(widths)].map(String));
    byWidth.set(key, [...(byWidth.get(key) ?? []), address]);
  }
  return [...byWidth]
    .map(
      ([widths, all]) =>
        `${list(all.length > most ? [...all.slice(0, most), `${all.length - most} more`] : all)} at ${widths}`,
    )
    .join("; ");
}

function whereText({ seen, files }: Used): string {
  const pages = seen.length > 0 ? `On ${placesText(seen)}. ` : "";
  const more = files.length > 3 ? ` and ${files.length - 3} more` : "";
  return `${pages}${files.length > 0 ? `In the source: ${files.slice(0, 3).join(", ")}${more}.` : ""}`.trim();
}

const itemText = (one: PlanItem, to: string) => [
  `  ${one.id}  ${one.what}`,
  `      ${whereText(one)}`,
  ...(one.says ? [`      ${to.split(" ")[0]}: ${one.says}`] : []),
];

/** The question that a person is asked, in words that need no list of names. */
const questionOf = ({ lost, to }: Plan) =>
  `With ${to.split(" ")[0]} ${lost.length === 1 ? "one thing" : `${lost.length} things`} would no longer be possible: ${lost
    .map((one) => `"${short(one.what.replace(/\.$/, ""), 90)}"`)
    .join(
      "; ",
    )}. Is that all right, or has the project to build ${lost.length === 1 ? "it" : "one of them"} itself?`;

export function planText(plan: Plan, style: string): string {
  const { from, to, lost, otherwise, unknown, has, parts, places, dropped, pages, blind } = plan;
  const name = to.split(" ")[0];
  const looked = blind
    ? `The pages were not opened (${blind}), so this comes from the source alone.`
    : `${count(pages.length, "page")} were opened at 1440 and at 390${plan.notLooked > 0 ? `, and ${count(plan.notLooked, "place")} could not be reached` : ""}.`;
  const brought = dropped.filter((one) => one.can !== "no");
  const lines = [
    `From ${from} to ${to}. ${looked} Nothing was changed.`,
    ...(lost.length > 0
      ? [
          "",
          `This project uses it, and ${name} does not have it:`,
          ...lost.flatMap((one) => itemText(one, to)),
        ]
      : ["", `Nothing was found here that ${name} does not have.`]),
    ...(otherwise.length > 0
      ? ["", `${name} has another way to it:`, ...otherwise.flatMap((one) => itemText(one, to))]
      : []),
    ...(parts.length > 0
      ? [
          "",
          `Parts that only the style of now has. Show the same with a part of ${name}:`,
          ...parts.map(
            (one) =>
              `  ${one.part}  ${one.what} ${one.files.slice(0, 3).join(", ")}${one.files.length > 3 ? ` and ${one.files.length - 3} more` : ""}`,
          ),
        ]
      : []),
    ...(brought.length > 0
      ? [
          "",
          "An earlier change of style left this out. Bring it back:",
          ...brought.flatMap((one) => [
            `  ${one.what} (${one.where.slice(0, 3).join(", ")}; ${one.from} to ${one.to}, ${one.on}: ${one.why})`,
            ...(one.can === "see" ? [`      See whether ${name} has a place for it.`] : []),
          ]),
        ]
      : []),
    ...(plan.compose.length > 0
      ? [
          "",
          `Compose each page anew from a recipe of ${name}. This is a proposal, from what the pages are now:`,
          ...plan.compose.map(
            (one) =>
              `  ${one.recipe}  ${one.pages.length > 8 ? `${one.pages.slice(0, 8).join(", ")} and ${one.pages.length - 8} more` : one.pages.join(", ")}${one.recipe === "empty" ? ", and the recipe of the page as it is once something stands there" : ""}`,
          ),
        ]
      : []),
    ...(plan.changed.length > 0
      ? [
          "",
          `The project has changed ${count(plan.changed.length, "file")} of its copy of ${from.split(" ")[0]}: ${plan.changed.length > 6 ? `${plan.changed.slice(0, 6).join(", ")} and ${plan.changed.length - 6} more` : plan.changed.join(", ")}. Each change had a reason, and the new pages have to meet it too: ${self} changes`,
        ]
      : []),
    ...(places.length > 0
      ? ["", `Where things stand in ${name}:`, ...places.map((one) => `  ${one.name}: ${one.says}`)]
      : []),
    ...(unknown.length > 0
      ? ["", `${name} does not say whether it has this: ${list(unknown.map((one) => one.id))}.`]
      : []),
    "",
    ...(has > 0
      ? [
          `${name} has ${has === 1 ? "one other thing" : `${has} other things`} that ${has === 1 ? "was" : "were"} found here.`,
        ]
      : ["Nothing else was found here that a style has or has not."]),
    ...(heldText(plan.held).length > 0 ? ["", ...heldText(plan.held)] : []),
    "",
    ...nextText(plan, style),
  ];
  return lines.join("\n");
}

function nextText(plan: Plan, style: string): string[] {
  if (plan.lost.length > 0)
    return [
      `Ask the person this one question before you go on: ${questionOf(plan)}`,
      `When they agree: ${self} switch ${style} --agreed`,
    ];
  if (plan.blind)
    return [
      `Nobody has seen the pages. When the application can run, let it be looked at: ${self} switch ${style} --plan --url <address>. To go on without that: ${self} switch ${style} --agreed`,
    ];
  return [`Next: ${self} switch ${style}`];
}

export const codeOf = ({ lost, blind }: Plan) => (lost.length > 0 ? 1 : blind ? 2 : 0);
