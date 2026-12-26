import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const page = {
  name: "Page",
  summary: "Holds everything on one page and gives it a width.",
  props: {
    children: {
      type: "node",
      required: true,
      description:
        "What is on the page, from top to bottom: `Section`s, a table, a `Grid`. The page keeps the distance of sections between them.",
    },
    header: {
      type: "node",
      description:
        "The `PageHeader`. Every page has one, except one that shows only an `EmptyState`: its title is then that of the page.",
    },
    brand: {
      type: "node",
      description:
        "The name of the product, for a page without an `AppShell` around it: sign-in, setup, an invitation. The page then fills the window and is the main part of the document.",
    },
    width: {
      type: "enum",
      values: vocabulary.width.values,
      default: "wide",
      description:
        "How much room the content needs. With `full`, the last thing on the page also takes the height that is left.",
    },
  },
  parts: {
    root: { description: "The page, with the room at its sides." },
    brand: {
      description: "Holds the name of the product, above everything else.",
      when: { brand: true },
    },
    header: { description: "Holds the head of the page.", when: { header: true } },
  },
  states: {},
  ref: { part: "root", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

export interface PageProps extends PropsOf<typeof page> {}
