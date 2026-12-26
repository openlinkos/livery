import { roleProperties, type TokenRoleName } from "@openlinkos/livery-spec/runtime";
import { type RefObject, useEffect, useState } from "react";
import { useLivery } from "./provider.tsx";

type Values<Role extends TokenRoleName> = Readonly<Record<Role, string>>;

/** The values that hold at an element now, as CSS writes them. */
export function readTokens<Role extends TokenRoleName>(
  element: Element,
  roles: readonly Role[],
): Values<Role> {
  const style = getComputedStyle(element);
  const read = (role: Role) => style.getPropertyValue(roleProperties(role)[0] ?? "").trim();
  return Object.fromEntries(roles.map((role) => [role, read(role)])) as Values<Role>;
}

/**
 * Token values for what is not drawn with CSS, such as a canvas or a list that computes its height.
 * They are read again when the mode, the density or the style changes. Undefined until the
 * element is there. Anything that CSS can do uses the custom property instead.
 *
 * `roles` has to be a constant outside the component. `own` is what the component itself has set on
 * the element that gives them other values, such as the palette of a terminal.
 */
export function useTokens<Role extends TokenRoleName>(
  element: RefObject<Element | null>,
  roles: readonly Role[],
  own?: string,
): Values<Role> | undefined {
  const { style } = useLivery();
  const [values, setValues] = useState<Values<Role>>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: another style has other values, and what is set on the element too
  useEffect(() => {
    const update = () => {
      if (!element.current) return;
      const next = readTokens(element.current, roles);
      setValues((now) => (now && roles.every((role) => now[role] === next[role]) ? now : next));
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributeFilter: ["data-mode", "data-density"],
    });
    const system = matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", update);
    return () => {
      observer.disconnect();
      system.removeEventListener("change", update);
    };
  }, [element, roles, style, own]);
  return values;
}

/** A length of a token in CSS pixels. */
export function toPixels(length: string): number {
  const amount = Number.parseFloat(length);
  if (!length.endsWith("rem")) return amount;
  return amount * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
}
