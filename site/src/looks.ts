import { createContext, useContext } from "react";
import type { Place, View } from "./place.ts";

/** Where a person is, how they look at it, and how they change either. */
export interface Looks {
  readonly place: Place;
  /**
   * How the document looks. It is `place.view`, except in the first render of a page that came as
   * HTML: that one has to write what the server has written, and must not change the look for it.
   */
  readonly worn: View;
  /** Goes to an address of the site. What it does not say about the look stays as it is. */
  readonly go: (href: string) => void;
  /** Changes how the site looks. The page stays. */
  readonly choose: (change: Partial<View>) => void;
  /** The style that was chosen, until it is worn. It may have to be fetched first. */
  readonly fetching: string | undefined;
}

export const LooksContext = createContext<Looks | undefined>(undefined);

export function useLooks(): Looks {
  const looks = useContext(LooksContext);
  if (!looks) throw new Error("This stands in the application.");
  return looks;
}
