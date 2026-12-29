import { readFileSync } from "node:fs";
import { join } from "node:path";
import { mustBeReact, releaseOf } from "./bring.ts";
import { codeOf, type Plan, planOf, planText, stylesOf } from "./plan.ts";
import { interfaceOf, self } from "./project.ts";
import { UserError } from "./say.ts";
import type { Store } from "./store.ts";
import { manifestIn, textIn } from "./styles.ts";
import { use } from "./use.ts";

export interface SwitchOptions {
  /** Only say what would come of it. */
  plan?: boolean | undefined;
  /** The person was asked, or nothing has to be asked. */
  agreed?: boolean | undefined;
  to?: string | undefined;
  url?: string | undefined;
  files?: boolean | undefined;
  most?: number | undefined;
}

export interface Switched {
  words: string;
  plan?: Plan;
  code: number;
}

/** Says what a project would lose with another style, and copies the style when nothing is lost or when it was agreed. */
export async function switchTo(
  root: string,
  wanted: string,
  store: Store,
  { plan: only, agreed, to, url, files, most }: SwitchOptions,
): Promise<Switched> {
  mustBeReact(root, `switch ${wanted}`);
  const { current, beside, source, folders } = stylesOf(root);
  const ready = beside?.manifest.id === wanted.split("@")[0] ? beside : undefined;
  if (current && current.manifest.id === wanted.split("@")[0])
    throw new UserError(
      `The pages of this project are built with ${current.manifest.name} ${current.manifest.version} already, in ${current.path}. For a newer version of it: ${self} update.`,
    );
  // A page of recipes has few tags, and it counts as an interface too.
  if (!current && interfaceOf(root, source, folders).is === "none")
    throw new UserError(
      `This project has no interface yet, so there is nothing to change. ${beside && !ready ? `Remove ${beside.path} and .livery/lock.json, then bring` : "Bring"} the style in: livery use ${wanted}.`,
    );
  if (beside && !ready)
    throw new UserError(
      `${beside.manifest.name} is in ${beside.path} already, beside ${current?.path ?? "the interface that is there"}. Go on with it, or remove ${beside.path} and set "path" and "style" in .livery/lock.json back. Nothing was changed.`,
    );
  let target: Parameters<typeof planOf>[1];
  if (ready)
    target = {
      manifest: ready.manifest,
      read: (path) => readFileSync(join(root, ready.path, path), "utf8"),
    };
  else {
    const release = await releaseOf(store, wanted);
    const all = await store.files(release.id, release.version, release.sha256 || undefined);
    target = { manifest: manifestIn(all), read: (path) => textIn(all, path) };
  }
  const plan = agreed && !only ? undefined : await planOf(root, target, { url, files, most });
  const code = plan ? codeOf(plan) : 0;
  const words = plan ? planText(plan, wanted) : "";
  if (plan && (only || code !== 0)) return { words, plan, code };
  const copied = ready
    ? `${ready.manifest.name} ${ready.manifest.version} is in ${ready.path} already. Next, before you change a page: ${self} record`
    : await use(root, wanted, store, { to, as: "existing", planned: true });
  return {
    words: plan ? `${words.split("\n").slice(0, -1).join("\n").trimEnd()}\n\n${copied}` : copied,
    ...(plan && { plan }),
    code,
  };
}
