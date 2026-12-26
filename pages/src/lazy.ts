import { consolePages } from "./console/lazy.tsx";
import type { LazyPageSet } from "./page-set.ts";

export type { LazyPageSet, PageManifest, Screen, ScreenProps } from "./page-set.ts";

/** Every page set, of which only the page that is shown is loaded. */
export const pageSets: readonly LazyPageSet[] = [consolePages];
