import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const section = {
  name: "Section",
  summary: "A named part of a page or a form.",
  props: {
    children: {
      type: "node",
      description:
        "What belongs under the title: `Field`s, a table, text, further `Section`s. The section keeps the distance between them. Leave it out where `description` and `actions` say all, as for deleting something in the settings.",
    },
    title: {
      type: "text",
      required: true,
      description:
        "What the part is about, as a noun: “Notifications”. It is a heading, one level below the section or page around it.",
    },
    description: {
      type: "node",
      description:
        "One line under the title: what the settings in it are for, or the figure that sums the content up.",
    },
    actions: {
      type: "node",
      description:
        "What can be done with the whole section, as `Button`s or `IconButton`s, such as adding an entry, or what the section shows: a period, a `SegmentedControl`. What sends a form stands at the end of the form instead.",
    },
  },
  parts: {
    root: { description: "The whole section." },
    head: {
      description:
        "Holds the words and, at the end, the actions. The title has a line as high as a control, so that sections beside each other begin alike, with and without actions.",
    },
    words: { description: "Holds the title and the line under it.", in: "head" },
    title: { description: "The heading.", in: "words" },
    description: {
      description: "Holds the line under the title.",
      in: "words",
      when: { description: true },
    },
    actions: { description: "Holds the actions.", in: "head", when: { actions: true } },
    content: { description: "Holds what belongs under the title.", when: { children: true } },
  },
  states: {
    nested: {
      description:
        "It stands in another `Section`, in a `Card` or in a dialog, so its title is smaller than the one above it.",
      when: "a title that is not that of the page stands above it",
    },
  },
  ref: { part: "root", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

export interface SectionProps extends PropsOf<typeof section> {}
