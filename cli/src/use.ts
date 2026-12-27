import {
  type Brought,
  bring,
  browserLine,
  installs,
  keepTool,
  legacyOf,
  mustBeReact,
  parted,
  releaseOf,
  settle,
  whereSkill,
} from "./bring.ts";
import { content } from "./content.ts";
import { type Interface, interfaceOf, readLock, self, sourceOf } from "./project.ts";
import { count, list } from "./say.ts";
import { isDev, order, type Store } from "./store.ts";
import { partsOf } from "./styles.ts";

export interface UseOptions {
  to?: string | undefined;
  /** The project has an interface, or it has none, whatever it looks like. */
  as?: "new" | "existing" | undefined;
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

function forNew(root: string, brought: Brought, found: Interface): string {
  const { lock, manifest, files } = brought;
  const recipes = partsOf(manifest)
    .filter((one) => one.kind === "recipe")
    .map((one) => one.name);
  const lines = installs(root, files);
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

function forExisting(root: string, brought: Brought, found: Interface): string {
  const { lock, manifest, files } = brought;
  const lines = installs(root, files);
  const kits = found.kits.length > 0 ? `, ${list(found.kits)}` : "";
  return [
    `${manifest.name} ${lock.version} is in ${lock.path}, beside the interface that this project has (${count(found.files.length, "file")}${kits}). The interface itself was not changed.`,
    "Do this next, in this order:",
    numbered([
      `Read ${whereSkill("livery-switch-style")} and ${whereSkill("livery-build-ui")}.`,
      [
        "Before you change a page, write down what there is. Afterwards nothing can show what was lost:",
        `${self} switch ${lock.style} --plan`,
        `${self} record`,
        `Both open the application in a browser. When the project has no Playwright: ${browserLine(root)}`,
      ],
      lines.length > 0 && ["Install what the components are built on:", ...lines],
      `Set the style up as this says: ${self} guide start`,
      "Compose every page anew from a recipe, then remove the old interface and its packages.",
      `${self} compare, then ${self} check, until both end with 0.`,
    ]),
    added(brought),
  ].join("\n\n");
}

/** Brings a style into a project, whatever is there, and says what to do next. */
export async function use(
  root: string,
  wanted: string,
  store: Store,
  { to, as }: UseOptions = {},
): Promise<string> {
  mustBeReact(root);
  const release = await releaseOf(store, wanted);
  const lock = readLock(root);
  if (lock) {
    const files = await store
      .files(lock.style, lock.version, lock.sha256 || undefined)
      .catch(() => undefined);
    // The newest command takes over, with its skills. The style stays as it is.
    if (files) settle(root, { ...lock, livery: content.version }, files);
    else keepTool(root);
    if (lock.style !== release.id)
      return [
        `This project has the style ${lock.style} ${lock.version}, in ${lock.path}. Another style is a change of the whole interface. Nothing was copied yet.`,
        "Do this next, in this order:",
        numbered([
          `Read ${whereSkill("livery-switch-style")}.`,
          `${self} switch ${wanted} --plan says what the new style does not do.`,
          `${self} record writes down what there is, before you change it.`,
          `${self} switch ${wanted} copies the new style.`,
        ]),
      ].join("\n\n");
    if (order(lock.version, release.version) < 0 || (isDev(lock.version) && lock.sha256 !== release.sha256))
      return `This project has ${lock.style} ${lock.version} already, in ${lock.path}, and ${release.version} is there. Bring it in with: ${self} update. It keeps what the project has changed.`;
    return `This project has ${lock.style} ${lock.version} already, in ${lock.path}. Nothing was copied. Go on with the skill livery-build-ui (${whereSkill("livery-build-ui")}).`;
  }
  const legacy = legacyOf(root);
  const old = legacy && legacy.style !== release.id ? legacy : undefined;
  const found = interfaceOf(root, sourceOf(root), old ? [old.path] : []);
  const isThere = as ? as === "existing" : found.is === "there";
  const files = await store.files(release.id, release.version, release.sha256 || undefined);
  const brought = await bring(root, {
    store,
    release,
    to,
    ...(isThere && {
      replaces: old
        ? parted(root, old, files).only
        : found.packages.map((one) => `"${one}"`),
    }),
    ...(old && { old: old.path }),
  });
  return isThere ? forExisting(root, brought, found) : forNew(root, brought, found);
}

