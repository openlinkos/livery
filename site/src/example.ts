import type { ComponentType } from "react";

/** One thing to look at on the page of a component. */
export interface Example {
  /** What to look at: “Every intent”, “In a row that is too narrow”. */
  readonly title: string;
  readonly Show: ComponentType;
}
