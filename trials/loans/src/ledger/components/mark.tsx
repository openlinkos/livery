import type { LucideIcon } from "lucide-react";
import { hueStyle } from "../lib/hue";
import { join } from "../lib/join";

export interface MarkProps {
  icon: LucideIcon;
  /** The hue of the kind. Without one the mark is ink. */
  hue?: number;
  size?: "small" | "large";
  /** Only the drawing in its colour, without a ground, for a dense row. */
  bare?: boolean;
  /** The kind in words, when nothing beside the mark says it. */
  label?: string;
}

/** What kind of thing it is. The drawing says it, and the colour repeats it. */
export function Mark({ icon: Icon, hue, size, bare, label }: MarkProps) {
  return (
    <span
      className={join("ledger-mark", hue !== undefined && "ledger-hue")}
      style={hue === undefined ? undefined : hueStyle(hue)}
      data-size={size}
      data-bare={bare || undefined}
      data-hue={hue === undefined ? undefined : ""}
      {...(label ? { role: "img", "aria-label": label, title: label } : { "aria-hidden": true })}
    >
      <Icon className="ledger-icon" aria-hidden />
    </span>
  );
}
