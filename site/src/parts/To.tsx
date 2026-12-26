import { type MouseEvent, type ReactNode, startTransition } from "react";
import { useLooks } from "../looks.ts";

interface ToProps {
  readonly href: string;
  readonly children: ReactNode;
  readonly className?: string;
  /** This is where one is. */
  readonly current?: "page" | "true" | undefined;
  /** For screen readers, when the words in it do not say where it leads. */
  readonly label?: string;
}

/**
 * A link that has its look from the place that it stands in: a row of the navigation, a card with a
 * picture. In a text it is the `Link` of Livery.
 */
export function To({ href, children, className, current, label }: ToProps) {
  const { go } = useLooks();
  const follow = (event: MouseEvent) => {
    const isPlain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey);
    if (!isPlain || event.altKey || /^\w+:/.test(href) || href.endsWith(".md")) return;
    event.preventDefault();
    // The page that one leaves stays until the next one is there.
    startTransition(() => go(href));
  };
  return (
    <a href={href} className={className} aria-current={current} aria-label={label} onClick={follow}>
      {children}
    </a>
  );
}
