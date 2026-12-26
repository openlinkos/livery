import { functions, implementation, LiveryProvider } from "@openlinkos/livery";
import type { ConformanceTarget, Wrapped } from "@openlinkos/livery-conformance";
import { StrictMode } from "react";

/** The official implementation without a style. It has to conform as well. */
export const base: ConformanceTarget = {
  name: "@openlinkos/livery without a style",
  components: implementation,
  functions,
  // Strict mode runs every effect twice, which finds what is not cleaned up.
  wrapper: ({ children, terminal }: Wrapped) => (
    <StrictMode>
      <LiveryProvider terminal={terminal}>{children}</LiveryProvider>
    </StrictMode>
  ),
  layer: "livery.tokens",
};
