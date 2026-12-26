import type { MouseEvent } from "react";
import { useLivery } from "./provider.tsx";

interface Click {
  readonly button: number;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

/** Whether a click on a link stays in this window. The others open a tab, a window or a file. */
export const staysHere = (event: Click): boolean =>
  event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/**
 * The attributes of an `<a>`. A plain click on an address within the product goes to the project's
 * router. Everything else is left to the browser: new tabs, other sites, places on the same page.
 * `onPress` is for what else happens on this page, so a click that opens a tab does not call it.
 */
export function useAddress(
  href: string,
  { external = false, onPress }: { external?: boolean; onPress?: (() => void) | undefined } = {},
) {
  const { navigate } = useLivery();
  return {
    href,
    target: external ? "_blank" : undefined,
    rel: external ? "noopener noreferrer" : undefined,
    onClick: (event: MouseEvent) => {
      if (!staysHere(event)) return;
      onPress?.();
      if (!navigate || external || href.startsWith("#")) return;
      if (new URL(href, location.href).origin !== location.origin) return;
      event.preventDefault();
      navigate(href);
    },
  };
}
