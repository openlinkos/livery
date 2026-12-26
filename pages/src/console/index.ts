import type { PageSet } from "../page-set.ts";
import { manifest } from "./manifest.ts";
import { ConsoleScreen } from "./screen.tsx";

export const consolePages: PageSet = { manifest, Show: ConsoleScreen };
