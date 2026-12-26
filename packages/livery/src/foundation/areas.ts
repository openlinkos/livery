import { createContext } from "react";

/**
 * Whether something stands among the areas of a product, and where these are: beside each other in
 * the bar, or under each other in the drawer of a narrow window.
 */
export const InAreas = createContext<"bar" | "drawer" | undefined>(undefined);
