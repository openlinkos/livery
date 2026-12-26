import { memo, type ReactNode } from "react";

interface HoldProps {
  readonly children: ReactNode;
  /** It is about to leave. */
  readonly still: boolean;
}

/**
 * Keeps showing what it showed while the surface around it leaves. The project has often dropped
 * the data by then, and the words would vanish or change before the eyes of the person.
 */
export const Hold = memo(
  ({ children }: HoldProps) => children,
  (_, next) => next.still,
);
