import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { iconNames, icons } from "../../icons.ts";

export const icon = {
  name: "Icon",
  summary: "A picture that stands for a thing or an action, by name.",
  props: {
    name: {
      type: "icon",
      required: true,
      description: "What it stands for. The style decides how it looks.",
    },
    label: {
      type: "text",
      description:
        "What it says when no words beside it say the same. Without a label it is hidden from assistive technology.",
    },
  },
  parts: {
    root: { description: "The drawing. It has the size and the colour of what is around it." },
  },
  states: {
    directional: {
      description: "Points along the text, and is mirrored where text runs from right to left.",
      when: iconNames.filter((name) => "directional" in icons[name]).map((name) => ({ name })),
    },
  },
  ownWidth: true,
  ref: { part: "root", element: "SVGSVGElement" },
} as const satisfies ComponentDefinition;

export interface IconProps extends PropsOf<typeof icon> {}
