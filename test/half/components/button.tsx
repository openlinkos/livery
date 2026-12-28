import type { ReactNode } from "react";

export function Button({ press, children }: { press: () => void; children: ReactNode }) {
  return (
    <button type="button" className="half-button" onClick={press}>
      {children}
    </button>
  );
}
