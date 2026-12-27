import { CopyCode } from "@openlinkos/livery-style-ledger/components/code.tsx";
import type { ComponentProps } from "react";
import { CopyText } from "./copy.tsx";
import { Demo, Paints } from "./demo.tsx";
import { Showcase } from "./showcase.tsx";

/** The parts of a page that a person can operate. Everything else on it is HTML alone. */
export const islands = {
  demo: Demo,
  showcase: Showcase,
  copy: CopyCode,
  "copy-text": CopyText,
  paints: Paints,
};
export type Islands = { [Name in keyof typeof islands]: ComponentProps<(typeof islands)[Name]> };
