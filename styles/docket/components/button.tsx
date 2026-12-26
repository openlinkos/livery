import type { Icon } from "@phosphor-icons/react";
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { join } from "../lib/join";
import { hrefOf, navigate } from "../lib/route";
import { Tooltip } from "./tooltip";

type Native = Omit<ComponentProps<"button">, "className" | "children" | "style" | "color">;

export interface ButtonProps extends Native {
  /** `main` is the answer of a page and stands at the end of the foot, `danger` takes something away. */
  kind?: "main" | "plain" | "quiet" | "danger";
  /** The height for a row, a head or a menu. */
  small?: boolean;
  /** It is being done. The button keeps its words and its width, and cannot be pressed again. */
  busy?: boolean;
  /** An address. The button is then a link. */
  to?: string;
  /** A verb and what it is done to. No icon stands in a button with words. */
  children: ReactNode;
}

export function Button({
  kind = "plain",
  small,
  busy,
  to,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const look = {
    className: "docket-button",
    "data-kind": kind,
    "data-small": small || undefined,
    "aria-busy": busy || undefined,
  };
  if (to !== undefined)
    return (
      <a
        {...look}
        href={hrefOf(to)}
        onClick={(event: MouseEvent) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate(to);
        }}
      >
        <span>{children}</span>
      </a>
    );
  return (
    <button type="button" {...rest} {...look} disabled={disabled || busy}>
      <span>{children}</span>
    </button>
  );
}

export interface IconButtonProps extends Native {
  /** What it does. It is read aloud, and shown when the button is pointed at. */
  label: string;
  /** A solid sign. */
  icon: Icon;
  /** The height for a row, a head or a menu. */
  small?: boolean;
  /** Without a ground until it is pointed at, for a place where many of them stand. */
  quiet?: boolean;
  /** Where its name appears. */
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}

export function IconButton({
  label,
  icon: Sign,
  small,
  quiet,
  side = "top",
  className,
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip words={label} side={side}>
      <button
        type="button"
        {...rest}
        aria-label={label}
        className={join("docket-button", className)}
        data-kind={quiet ? "quiet" : "plain"}
        data-small={small || undefined}
        data-sign
      >
        <Sign weight="fill" className="docket-icon" aria-hidden />
      </button>
    </Tooltip>
  );
}
