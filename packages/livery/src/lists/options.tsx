import {
  type ComponentDefinition,
  partAttributes,
  type SelectProps,
} from "@openlinkos/livery-spec/runtime";
import type { ReactNode } from "react";
import { Icon } from "../components/icon/Icon.tsx";
import { useArrange } from "../foundation/index.ts";

/** An entry of a list to pick from. All components with such a list take the same one. */
export type OptionItem = SelectProps["items"][number];

/** A definition with an `option` that holds these parts. */
type WithOptions = ComponentDefinition & {
  readonly parts: Readonly<Record<"option" | "icon" | "label" | "description", object>>;
};

/** What stands in an option. All of it is read out as its name. */
export function useOptionContent(
  definition: WithOptions,
  { label, description, icon }: OptionItem,
  check: ReactNode,
) {
  const arrange = useArrange(definition);
  return arrange("option", {
    icon: icon && (
      <span {...partAttributes(definition, "icon")}>
        <Icon name={icon} />
      </span>
    ),
    label: <span {...partAttributes(definition, "label")}>{label}</span>,
    // Without the space the two run into each other when they are read out.
    description: description && (
      <>
        {" "}
        <span {...partAttributes(definition, "description")}>{description}</span>
      </>
    ),
    check,
  });
}
