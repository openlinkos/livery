import type { Functions, Implementation, TerminalSettings } from "@openlinkos/livery-spec";
import type { ComponentType, ReactNode } from "react";

/** What the suite is run against. The style sheets to test must already be in the document. */
export interface ConformanceTarget {
  /** Shown in the report. */
  readonly name: string;
  readonly components: Implementation;
  /** The functions that are exported beside the components, such as `toast`. */
  readonly functions: Functions;
  /**
   * Goes around every component that is rendered: `LiveryProvider` with the style. It gets what a
   * person has chosen for terminals and has to pass it on. Without a provider the checks fail of
   * what it does for all, such as finding a place for the focus.
   */
  readonly wrapper?: ComponentType<Wrapped>;
  /** The style's built `manifest.json`. */
  readonly manifest?: unknown;
  /** The layer whose values and rules are under test. Only the neutral base names another one. */
  readonly layer?: "livery.style" | "livery.tokens";
}

export interface Wrapped {
  readonly children: ReactNode;
  readonly terminal?: TerminalSettings | undefined;
}

/** One requirement. It throws when the target does not meet it. */
export interface Check {
  /** Stable name, such as `Button/press`. */
  readonly id: string;
  /** Follows “has to”: “calls onPress once for Enter”. */
  readonly requires: string;
  run(target: ConformanceTarget): Promise<void>;
}
