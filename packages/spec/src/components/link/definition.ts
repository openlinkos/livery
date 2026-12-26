import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const link = {
  name: "Link",
  summary: "Leads to another page or another place.",
  props: {
    children: {
      type: "node",
      required: true,
      description: "Where it leads. It has to make sense without the sentence around it.",
    },
    href: { type: "string", required: true, description: "The address." },
    emphasis: {
      type: "enum",
      values: vocabulary.emphasis.values,
      default: "normal",
      description:
        "`quiet` is for places where everything is a link, such as the names in a table. In a sentence a link is always `normal`.",
    },
    external: {
      type: "boolean",
      description: "It leaves the product: opens in a new tab, and says so.",
    },
  },
  parts: {
    root: { description: "The link itself.", interactive: "inline" },
    mark: { description: "Shows that it leaves the product.", when: { external: true } },
  },
  states: {
    external: { description: "It leaves the product.", when: { external: true } },
  },
  ownWidth: true,
  ref: { part: "root", element: "HTMLAnchorElement" },
  messages: {
    newTab: {
      description: "Spoken after the words of an external link.",
      en: "(opens in a new tab)",
      "zh-CN": "（在新标签页打开）",
    },
  },
} as const satisfies ComponentDefinition;

export interface LinkProps extends PropsOf<typeof link> {}
