import { useSyncExternalStore } from "react";

/**
 * Whether the window is as narrow as that of a phone, for a part that has another anatomy there.
 * `most` is the widest window that counts as narrow, for a part that needs more room.
 */
export const useNarrow = (most = 760) => {
  const narrow = `(max-width: ${most}px)`;
  return useSyncExternalStore(
    (tell) => {
      const list = window.matchMedia(narrow);
      list.addEventListener("change", tell);
      return () => list.removeEventListener("change", tell);
    },
    () => window.matchMedia(narrow).matches,
    () => false,
  );
};
