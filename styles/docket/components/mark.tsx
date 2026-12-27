import type { Icon } from "@phosphor-icons/react";

export interface MarkProps {
  /** A solid sign for the kind of the thing. */
  icon: Icon;
  /** The kind in words, when it is not written beside the mark. */
  label?: string;
}

/** Of what kind a thing is. It has no colour of its own, because colour says how a thing stands. */
export function Mark({ icon: Sign, label }: MarkProps) {
  return (
    <span className="docket-mark" title={label}>
      <Sign weight="fill" className="docket-icon" aria-hidden />
      {label && <span className="docket-unseen">{label}</span>}
    </span>
  );
}
