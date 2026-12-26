import { consolePages } from "./console/index.ts";
import type { PageSet } from "./page-set.ts";

export type { PageManifest, PageSet, Screen, ScreenProps } from "./page-set.ts";

/** Every page set. */
export const pageSets: readonly PageSet[] = [consolePages];
