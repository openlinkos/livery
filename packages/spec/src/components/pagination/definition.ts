import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const pagination = {
  name: "Pagination",
  summary: "Says where in a long list one is and leads on: pages, or more of the same.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "What it leads through: “Pages of sign-ins”. It is spoken, not shown.",
    },
    count: {
      type: "number",
      description:
        "How many entries there are, with the filters that are set. Pages need it. For more of the same, leave it out when nobody knows.",
    },
    pageSize: {
      type: "number",
      description: "For pages: how many entries stand on one.",
    },
    page: {
      type: "number",
      controlled: true,
      description: "For pages: the one that is shown, when the project keeps it. The first is 1.",
    },
    defaultPage: {
      type: "number",
      description:
        "For pages: the one at the start, when the component keeps it. It is 1 if left out.",
    },
    onPageChange: {
      type: "event",
      gives: "number",
      description: "For pages: called with the page that a person wants to see.",
    },
    pageHref: {
      type: "typed",
      typescript: "(page: number) => string",
      description:
        "For pages: the address of each. They are then links, and `page` comes from the address. `onPageChange` is not called.",
    },
    shown: {
      type: "number",
      description: "For more of the same: how many entries the list has now.",
    },
    onLoadMore: {
      type: "event",
      description:
        "For more of the same: called when a person wants the next entries under those that are there. Leave it out when there are no more.",
    },
    busy: {
      type: "boolean",
      description: "For more of the same: the next entries are on their way.",
    },
  },
  parts: {
    root: { description: "The line under the list." },
    range: { description: "Says what is shown of how many." },
    pages: {
      mayHide: "there is little room, where the words say on which page one is",
      description:
        "The numbers of the pages, between the buttons to the previous and the next one.",
      when: "there is more than one page",
    },
    page: {
      description: "Holds the button of one page.",
      in: "pages",
      many: true,
      when: "there is more than one page",
    },
    gap: {
      description: "Stands for pages that are left out.",
      in: "pages",
      many: true,
      when: "there are more than seven pages",
    },
  },
  states: {
    current: {
      description: "It is the page that is shown.",
      on: "page",
      when: "`page` is its number",
    },
  },
  ref: { part: "root", element: "HTMLElement" },
  messages: {
    range: {
      description: "Which entries of how many are shown.",
      en: "{from}–{to} of {count}",
      "zh-CN": "第 {from}–{to} 项，共 {count} 项",
    },
    nothing: { description: "There are no entries.", en: "No entries", "zh-CN": "没有条目" },
    previous: {
      description: "The button to the page before.",
      en: "Previous page",
      "zh-CN": "上一页",
    },
    next: { description: "The button to the page after.", en: "Next page", "zh-CN": "下一页" },
    page: {
      description: "Name of the button of a page.",
      en: "Page {page}",
      "zh-CN": "第 {page} 页",
    },
    someShown: {
      description: "How many entries are there already.",
      en: "{shown} of {count} shown",
      "zh-CN": "已显示 {shown} 项，共 {count} 项",
    },
    shown: {
      description: "How many entries are there already, when nobody knows how many there are.",
      en: "{shown} shown",
      "zh-CN": "已显示 {shown} 项",
    },
    allShown: {
      description: "There are no more.",
      en: "All {shown} shown",
      "zh-CN": "已显示全部 {shown} 项",
    },
    more: {
      description: "The button that fetches the next entries.",
      en: "Show more",
      "zh-CN": "显示更多",
    },
  },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof pagination>;
type Never<Keys extends string> = { readonly [Key in Keys]?: undefined };

/** Pages that take the place of each other. */
type Pages = Never<"shown" | "onLoadMore" | "busy"> & {
  readonly count: number;
  readonly pageSize: number;
} & (
    | (Pick<Given, "page" | "defaultPage" | "onPageChange"> & Never<"pageHref">)
    | ({
        readonly page: number;
        readonly pageHref: (page: number) => string;
      } & Never<"defaultPage" | "onPageChange">)
  );

/** One list that grows. */
type More = Never<"pageSize" | "page" | "defaultPage" | "onPageChange" | "pageHref"> &
  Pick<Given, "count" | "onLoadMore" | "busy"> & { readonly shown: number };

export type PaginationProps = Pick<Given, "label" | "ref"> & (Pages | More);
