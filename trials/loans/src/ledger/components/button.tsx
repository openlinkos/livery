import { Button as Base } from "@base-ui/react/button";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { join } from "../lib/join";
import { Link } from "./link";
import { Tooltip } from "./tooltip";

/**
 * `main` is the one action of a page or a dialog. `plain` is any other. `quiet` has no edge until it is
 * pointed at. `danger` takes something away.
 */
export type ButtonKind = "main" | "plain" | "quiet" | "danger";

export interface ButtonProps extends Omit<ComponentProps<typeof Base>, "className" | "render"> {
  kind?: ButtonKind;
  small?: boolean;
  icon?: LucideIcon;
  /** Something is under way. The button keeps its width and takes no second press. */
  busy?: boolean;
  /** The words are hidden where the page has little room. The icon stays, and the words are still read aloud. */
  shrinks?: boolean;
  className?: string;
  children: ReactNode;
}

export function Button({
  kind = "plain",
  small,
  icon: Icon,
  busy,
  shrinks,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <Base
      {...rest}
      disabled={disabled || busy}
      focusableWhenDisabled={busy}
      aria-busy={busy || undefined}
      className={join("ledger-button", className)}
      data-kind={kind}
      data-small={small || undefined}
      data-shrinks={(shrinks && Icon && true) || undefined}
    >
      {Icon && <Icon className="ledger-icon" aria-hidden />}
      <span>{children}</span>
      {busy && <i className="ledger-button-busy" aria-hidden="true" />}
    </Base>
  );
}

export interface ButtonLinkProps
  extends Pick<ButtonProps, "kind" | "small" | "icon" | "shrinks" | "className" | "children"> {
  to: string;
}

/** An action that opens a place: it looks like a button and is a link. */
export function ButtonLink({
  to,
  kind = "plain",
  small,
  icon: Icon,
  shrinks,
  className,
  children,
}: ButtonLinkProps) {
  return (
    <Link
      to={to}
      className={join("ledger-button", className)}
      data-kind={kind}
      data-small={small || undefined}
      data-shrinks={(shrinks && Icon && true) || undefined}
    >
      {Icon && <Icon className="ledger-icon" aria-hidden />}
      <span>{children}</span>
    </Link>
  );
}

export interface IconButtonProps
  extends Omit<ComponentProps<typeof Base>, "className" | "render" | "children"> {
  /** What it does, in the words of a button. It is read aloud and shown when the button is pointed at. */
  label: string;
  icon: LucideIcon;
  /** With an edge, beside buttons with words. */
  edged?: boolean;
  className?: string;
}

export function IconButton({ label, icon: Icon, edged, className, ...rest }: IconButtonProps) {
  return (
    <Tooltip words={label}>
      <Base
        {...rest}
        aria-label={label}
        className={join("ledger-icon-button", className)}
        data-edged={edged || undefined}
      >
        <Icon className="ledger-icon" aria-hidden />
      </Base>
    </Tooltip>
  );
}
