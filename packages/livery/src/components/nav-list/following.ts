import { createContext } from "react";

/** Called when a link of the list is followed. What the list stands in closes then. */
export const Following = createContext<(() => void) | undefined>(undefined);
