import { manifest as console } from "./console/manifest.ts";
import type { PageManifest } from "./page-set.ts";

export type { PageManifest, Screen } from "./page-set.ts";

/** What every page set has, as data alone: for programs that take pictures or compare them. */
export const manifests: readonly PageManifest[] = [console];
