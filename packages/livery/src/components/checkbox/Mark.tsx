import { checkbox, partAttributes } from "@openlinkos/livery-spec/runtime";
import { Icon } from "../icon/Icon.tsx";

interface Ticked {
  readonly checked: boolean | undefined;
  readonly mixed: boolean | undefined;
}

/** What stands in a box that is ticked, or of which some is. */
export function Mark({ checked, mixed }: Ticked) {
  if (!checked && !mixed) return null;
  return (
    <span {...partAttributes(checkbox, "mark")}>
      <Icon name={mixed ? "mixed" : "check"} />
    </span>
  );
}

/**
 * A box as a `Checkbox` has it, without a role and without the focus. For what can be ticked and is
 * something else already, such as an entry of a `Tree`. A style dresses both with the same rules.
 */
export function Box({ checked, mixed, disabled }: Ticked & { readonly disabled: boolean }) {
  return (
    <span {...partAttributes(checkbox, "option", { disabled })}>
      <span {...partAttributes(checkbox, "box", { checked, mixed })}>
        <Mark checked={checked} mixed={mixed} />
      </span>
    </span>
  );
}
