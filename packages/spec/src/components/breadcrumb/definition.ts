import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const breadcrumb = {
  name: "Breadcrumb",
  summary: "Shows the pages above this one.",
  props: {
    items: {
      type: "items",
      required: true,
      part: "entry",
      description:
        "The pages above this one, the highest first. The page itself is not among them: its title stands right below. Without any, there is nothing.",
      fields: {
        id: { type: "string", required: true, description: "Tells the entry apart." },
        label: {
          type: "text",
          required: true,
          description: "What the page is called, in the same words as its title.",
        },
        href: { type: "string", required: true, description: "The address of the page." },
      },
    },
  },
  parts: {
    root: { description: "The whole path." },
    list: { description: "Holds the entries, in as many lines as it takes." },
    entry: {
      description: "Holds the link to one page and what separates it from the next one.",
      in: "list",
      many: true,
    },
    separator: {
      description: "Stands between two entries.",
      in: "entry",
      many: true,
      when: "there is more than one entry",
    },
  },
  states: {},
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    label: {
      description: "The name of the landmark. Spoken, not shown.",
      en: "Pages above this one",
      "zh-CN": "上级页面",
    },
  },
} as const satisfies ComponentDefinition;

export interface BreadcrumbProps extends PropsOf<typeof breadcrumb> {}
