import type { ReactNode } from "react";

interface SoonProps {
  readonly className: string;
  /** Fetches what the control in it opens. */
  readonly load: () => unknown;
  readonly children: ReactNode;
}

/** Fetches something as soon as a pointer or the focus comes near, so that it is there on the press. */
export const Soon = ({ className, load, children }: SoonProps) => (
  // biome-ignore lint/a11y/noStaticElementInteractions: nothing happens here that a person asked for.
  <div className={className} onPointerOver={load} onFocus={load}>
    {children}
  </div>
);
