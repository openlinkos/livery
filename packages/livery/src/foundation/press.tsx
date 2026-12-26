import { Button } from "@base-ui/react/button";
import { mergeProps } from "@base-ui/react/merge-props";
import type { Attributes } from "@openlinkos/livery-spec/runtime";
import { type ComponentProps, type MouseEvent, type ReactNode, type Ref, useContext } from "react";
import { useAddress } from "./address.ts";
import { SubmitContext } from "./form-context.ts";
import { report } from "./report.ts";
import { useTrigger } from "./trigger.tsx";

interface PressProps {
  readonly attributes: Attributes;
  readonly children: ReactNode;
  readonly disabled: boolean;
  readonly busy: boolean;
  readonly label?: string;
  readonly pressed?: boolean | undefined;
  readonly submit?: boolean;
  readonly href?: string | undefined;
  readonly onPress?: (() => void) | undefined;
  readonly ref?: Ref<HTMLElement> | undefined;
}

/** The root of everything that is pressed: a button, or a link when it has an address. */
export function Press({ href, ...props }: PressProps) {
  return href === undefined ? <PressButton {...props} /> : <PressLink {...props} href={href} />;
}

function PressButton({
  attributes,
  children,
  disabled,
  busy,
  label,
  pressed,
  submit = false,
  onPress,
  ref: given,
}: Omit<PressProps, "href">) {
  const { ref, ...trigger } = useTrigger(given, !(disabled || busy));
  const form = useContext(SubmitContext);
  const press = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    if (submit && !currentTarget.form) {
      report(
        `The button “${currentTarget.textContent}” has \`submit\` and there is no form that it could send. Put a \`Form\` around the fields: the button stands in its \`actions\`, or in those of the dialog that holds it.`,
      );
    }
    onPress?.();
  };
  return (
    <Button
      {...mergeProps<"button">(trigger, { onClick: press })}
      {...attributes}
      ref={ref}
      type={submit ? "submit" : "button"}
      form={submit ? form : undefined}
      aria-busy={busy || undefined}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled || busy}
      focusableWhenDisabled={busy && !disabled}
    >
      {children}
    </Button>
  );
}

function PressLink({
  attributes,
  children,
  disabled,
  busy,
  label,
  href,
  onPress,
  ref: given,
}: PressProps & { readonly href: string }) {
  const address = useAddress(href, { onPress });
  const off = disabled || busy;
  const { ref, type: _, ...trigger } = useTrigger(given, !off);
  const own: ComponentProps<"a"> = off
    ? {
        // Without an address an `<a>` is nothing to a browser: role and focus have to be said.
        role: "link",
        "aria-disabled": "true",
        "aria-busy": busy || undefined,
        tabIndex: busy && !disabled ? 0 : undefined,
      }
    : address;
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: an address or a role is always spread in
    <a
      {...mergeProps<"a">(trigger as ComponentProps<"a">, own)}
      {...attributes}
      ref={ref}
      aria-label={label}
    >
      {children}
    </a>
  );
}
