import type { ScreenProps } from "../page-set.ts";
import { Around } from "./around.tsx";
import type { ScreenId } from "./manifest.ts";
import { screens } from "./screens.tsx";

const isThere = (screen: string): screen is ScreenId => Object.hasOwn(screens, screen);

/** One screen of the set, in one language. */
export function ConsoleScreen({ screen, locale }: ScreenProps) {
  if (!isThere(screen)) throw new Error(`The console has no screen "${screen}".`);
  return <Around locale={locale}>{screens[screen]()}</Around>;
}
