import { mergeProps } from "@base-ui/react/merge-props";
import { type ComponentProps, createContext, type ReactNode, type Ref, useContext } from "react";
import { useBothRefs } from "./refs.ts";

type TriggerProps = Omit<ComponentProps<"button">, "children" | "ref"> & {
  readonly ref?: Ref<HTMLElement> | undefined;
};

const TriggerContext = createContext<TriggerProps>({});

/** Around what does not belong to the trigger although it stands in it. */
export const NoTrigger = ({ children }: { readonly children: ReactNode }) => (
  <TriggerContext value={{}}>{children}</TriggerContext>
);

/**
 * Makes the button or link inside open something: a menu, a popover, a tooltip. Components do not
 * take foreign props, so what a Base UI trigger has to put on the element goes around them:
 *
 *     <Menu.Trigger render={(props) => <Trigger {...props}>{trigger}</Trigger>} />
 *
 * `Press` and `Link` pick it up. Triggers can stand in each other. A component also uses it to say
 * something of a button in it that `Button` has no prop for, such as `aria-current` of a page number
 * or `aria-expanded` of a fold.
 */
export function Trigger({
  children,
  ...props
}: Omit<ComponentProps<"button">, "ref"> & {
  readonly children: ReactNode;
  readonly ref?: Ref<HTMLElement> | undefined;
}) {
  const { ref: outer, ...others } = useContext(TriggerContext);
  const { ref: inner, ...own } = props;
  const merged = mergeProps<"button">(others, own);
  return (
    <TriggerContext value={{ ...merged, ref: useBothRefs(outer, inner) }}>
      {children}
    </TriggerContext>
  );
}

/** Whether what this element opens is there. Its trigger says so for screen readers. */
export function useOpens(): boolean {
  const expanded = useContext(TriggerContext)["aria-expanded"];
  return expanded === true || expanded === "true";
}

const pressing = ["onClick", "onMouseDown", "onPointerDown", "onKeyDown", "onKeyUp"] as const;

/** What the triggers around this element want on it. One that is not `active` cannot be pressed. */
export function useTrigger<Target extends HTMLElement>(
  ref: Ref<Target> | undefined,
  active = true,
) {
  const { ref: outer, ...props } = useContext(TriggerContext);
  if (!active) for (const name of pressing) delete props[name];
  return { ...props, ref: useBothRefs(outer, ref as Ref<HTMLElement> | undefined) };
}
