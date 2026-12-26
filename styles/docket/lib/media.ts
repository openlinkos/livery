import { useSyncExternalStore } from "react";

const narrow = "(max-width: 760px)";

/** Whether the window is as narrow as that of a phone, for a part that has another anatomy there. */
export const useNarrow = () =>
  useSyncExternalStore(
    (tell) => {
      const list = window.matchMedia(narrow);
      list.addEventListener("change", tell);
      return () => list.removeEventListener("change", tell);
    },
    () => window.matchMedia(narrow).matches,
    () => false,
  );
