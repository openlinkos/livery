import type { LiveryStyle } from "@openlinkos/livery";
import manifest from "../manifest.json" with { type: "json" };

/** The name and the icons of Nacre, for `LiveryProvider`. Its look is in `style.css`. */
export const style = { name: manifest.name, icons: manifest.icons } as LiveryStyle;
