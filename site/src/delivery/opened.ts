import { build } from "virtual:build";
import { useAlive } from "./alive.ts";

const opened = Date.now();

/**
 * When the page was opened, for examples that are about now. In the HTML it is when the site was
 * built, because the browser has to begin with the same words.
 */
export const useOpened = (): number => (useAlive() ? opened : Date.parse(build.at));
