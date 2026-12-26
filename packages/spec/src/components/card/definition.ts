import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const card = {
  name: "Card",
  summary: "One object among others of its kind, as a tile.",
  props: {
    title: {
      type: "text",
      required: true,
      description: "The name of the object. It is a heading, one level below what is around it.",
    },
    href: {
      type: "string",
      description:
        "The address of the object's page. A press anywhere on the card then leads there, except on what can be pressed by itself.",
    },
    description: {
      type: "node",
      description: "One line that identifies the object: what it is, where it is.",
    },
    icon: {
      type: "icon",
      description:
        "What kind of object it is. Only where the cards beside each other differ in kind.",
    },
    statusLabel: {
      type: "text",
      description: "The condition of the object in a word: “Up”. Left out, it has no condition.",
    },
    status: {
      type: "enum",
      values: vocabulary.status.values,
      default: "neutral",
      description: "In what condition the object is. Shown together with `statusLabel` only.",
    },
    children: {
      type: "node",
      description:
        "What one compares the objects by: a figure, a small chart, two or three facts. The same on every card.",
    },
    actions: {
      type: "node",
      description:
        "What can be done with the object without going to its page: one or two `IconButton`s or a `Menu`. Their labels name the object.",
    },
  },
  parts: {
    root: { description: "The whole card.", family: "panel" },
    head: { description: "Holds the icon, the words and, at the end, the actions." },
    icon: { description: "Holds the icon.", in: "head", when: { icon: true } },
    words: { description: "Holds the name and what stands beside and under it.", in: "head" },
    title: { description: "The heading.", in: "words" },
    link: {
      description:
        "The name as a link. Its `::after` lies over the whole card, so that the card can be pressed anywhere.",
      in: "title",
      when: { href: true },
      interactive: "focus",
    },
    badge: {
      description: "Says in what condition the object is, in a mark and a word.",
      in: "words",
      when: { statusLabel: true },
    },
    description: {
      description: "Holds the line under the name.",
      in: "words",
      when: { description: true },
    },
    actions: { description: "Holds the actions.", in: "head", when: { actions: true } },
    content: { description: "Holds what the objects are compared by.", when: { children: true } },
  },
  states: {},
  ref: { part: "root", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

export interface CardProps extends PropsOf<typeof card> {}
