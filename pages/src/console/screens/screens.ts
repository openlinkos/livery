import type { ReactNode } from "react";
import type { ScreenId } from "../manifest.ts";

/** What some screens of the manifest show. There is one file for each page, or for a few small ones. */
export type Screens = { readonly [Id in ScreenId]?: () => ReactNode };
