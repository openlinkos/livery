import type { ComponentDefinition, ComponentName } from "@openlinkos/livery-spec/runtime";
import { Fragment, type ReactNode } from "react";
import { useLivery } from "./provider.tsx";

/** The parts that are there, finished, under their names. */
export type Parts = Readonly<Record<string, ReactNode>>;

/** Puts finished parts into another order or around each other. It may add plain elements. */
export type Arrangement = (parts: Parts) => ReactNode;

/**
 * Other arrangements for some components, by component and by the part that contains what is
 * arranged: `{ Button: { root: ({ icon, label }) => <>{label}{icon}</> } }`.
 */
export type Structure = {
  readonly [Name in ComponentName]?: Readonly<Record<string, Arrangement>>;
};

/**
 * Every component puts its parts together with this, so that a style can do it in another way
 * without touching what the parts do. Without a style's arrangement they stand in the order given.
 */
export function useArrange(definition: ComponentDefinition) {
  const { structure } = useLivery();
  const arrangements = structure[definition.name as ComponentName];
  return (container: string, parts: Parts): ReactNode => {
    const arrangement = arrangements?.[container];
    if (arrangement) return arrangement(parts);
    return Object.entries(parts).map(([name, part]) => <Fragment key={name}>{part}</Fragment>);
  };
}
