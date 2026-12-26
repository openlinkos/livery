import type { ReactNode } from "react";
import { EmptyState } from "../components/empty-state/EmptyState.tsx";

/**
 * Stands in the place of content that is not there. A text of the project is the title of an
 * `EmptyState`; anything else, such as an `EmptyState` with a button, is shown as it is.
 */
export function Nothing({
  words,
  children,
}: {
  /** What is said when the project says nothing. */
  readonly words: string;
  readonly children: ReactNode;
}) {
  const own = typeof children !== "string" && children !== undefined && children !== null;
  return own ? children : <EmptyState reason="nothing-yet" title={children || words} />;
}
