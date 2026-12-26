import { useEffect } from "react";

const written = (title: string) => (title === "Livery" ? title : `${title} · Livery`);

/** On the server: the title of the page that is being rendered, for the head of its HTML. */
let noted: string | undefined;
export const notedTitle = (): string | undefined => noted;

/** Says in the tab of the browser what the page is. */
export function useTitle(title: string): void {
  if (import.meta.env.SSR) noted = written(title);
  useEffect(() => {
    document.title = written(title);
  }, [title]);
}
