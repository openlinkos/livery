import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const pageHeader = {
  name: "PageHeader",
  summary: "Head of a page: title, one line of facts, state, actions.",
  props: {
    title: {
      type: "text",
      required: true,
      description:
        "What the page is about, as a noun: “Machines”, or the name of the object: “api-gateway”. It is the main heading.",
    },
    description: {
      type: "node",
      description:
        "One line of facts about what is on the page: how many, how much, since when. Text, with a `Link` where a fact has a page, or a `FactList`. Not an explanation of what the page is for.",
    },
    icon: {
      type: "icon",
      description:
        "What kind of thing the page is about. For the page of one object, not for a list.",
    },
    statusLabel: {
      type: "text",
      description:
        "The condition of the object in a word: “Up”, “Paused”. Left out, the page has no condition.",
    },
    status: {
      type: "enum",
      values: vocabulary.status.values,
      default: "neutral",
      description: "In what condition the object is. Shown together with `statusLabel` only.",
    },
    breadcrumb: {
      type: "node",
      description:
        "A `Breadcrumb` with the pages above this one. Leave it out on a page that the navigation leads to.",
    },
    actions: {
      type: "node",
      description:
        "What can be done with the whole page or the object: up to three `Button`s, the main one last, before them an `IconButton` or a `Menu` for the rest. What holds for the whole page stands before these: a `LiveIndicator`, a period.",
    },
    tabs: {
      type: "node",
      description:
        "`Tabs` whose entries have addresses, when the object has several pages. The page below shows the current one.",
    },
  },
  parts: {
    root: { description: "The whole head." },
    breadcrumb: { description: "Holds the pages above this one.", when: { breadcrumb: true } },
    head: { description: "Holds the icon, the words and, at the end, the actions." },
    icon: { description: "Holds the icon.", in: "head", when: { icon: true } },
    words: { description: "Holds the title and what stands beside and under it.", in: "head" },
    title: { description: "The main heading.", in: "words" },
    badge: {
      description: "Says in what condition the object is, in a mark and a word.",
      in: "words",
      when: { statusLabel: true },
    },
    description: {
      description: "Holds the line of facts.",
      in: "words",
      when: { description: true },
    },
    actions: { description: "Holds the actions.", in: "head", when: { actions: true } },
    tabs: { description: "Holds the tabs.", when: { tabs: true } },
  },
  states: {},
  ref: { part: "root", element: "HTMLElement" },
} as const satisfies ComponentDefinition;

export interface PageHeaderProps extends PropsOf<typeof pageHeader> {}
