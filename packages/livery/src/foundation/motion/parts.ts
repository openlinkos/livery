import { hyphenate, type Moment, movements } from "@openlinkos/livery-spec/runtime";

/** The names of all parts that have a moment, as they stand in `data-livery`. */
function partsWith(moment: Moment): ReadonlySet<string> {
  return new Set(
    Object.entries(movements).flatMap(([component, given]) =>
      ((given as Partial<Record<Moment, readonly string[]>>)[moment] ?? [])
        .filter((part) => part !== "children")
        .map((part) =>
          part === "root" ? hyphenate(component) : `${hyphenate(component)}.${part}`,
        ),
    ),
  );
}

export const enters = partsWith("enter");
export const follows = partsWith("follow");
export const exits = partsWith("exit");
export const arrives = partsWith("arrive");
export const selects = partsWith("select");
export const changes = partsWith("change");
export const presses = partsWith("press");
export const points = new Set([...partsWith("hover"), ...presses]);

export const nameOf = (element: Element): string => element.getAttribute("data-livery") ?? "";

/** The nearest part around an element, or the element itself, that has a moment. */
export function nearest(names: ReadonlySet<string>, element: Element | null): Element | null {
  let one = element?.closest("[data-livery]") ?? null;
  while (one && !names.has(nameOf(one))) one = one.parentElement?.closest("[data-livery]") ?? null;
  return one;
}
