import type { OnePicked } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const tabs = {
  name: "Tabs",
  summary: "Switches between views of one thing.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What the views are of, as a noun: “api-gateway”, “Example request”. It is spoken, not shown.",
    },
    items: {
      type: "items",
      required: true,
      part: "entry",
      description:
        "The views, two to seven. Either every entry has `children`, and the views change in their place, or every entry has an `href`, and each view is a page of its own.",
      fields: {
        id: {
          type: "string",
          required: true,
          description: "Tells the entry apart. It is the `value` while its view is shown.",
        },
        label: {
          type: "text",
          required: true,
          description: "What the view shows, as a noun in one or two words: “Checks”.",
        },
        count: {
          type: "number",
          description: "How many there are in the view, when it is a list. Zero is shown as well.",
        },
        children: {
          type: "node",
          description:
            "The view. It is taken off the page while another one is shown, and what was typed into it is gone.",
        },
        href: {
          type: "string",
          description:
            "The address of the view, for the pages of one object. The project's router shows the page. Without `children`.",
        },
      },
    },
    value: {
      type: "string",
      controlled: true,
      description:
        "The `id` of the view that is shown, when the project keeps it. With addresses always give it: the address decides.",
    },
    defaultValue: {
      type: "string",
      description:
        "The `id` of the view that is shown at the start, when the tabs keep it themselves. Left out, it is the first.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description:
        "Called with the `id` of the view that was chosen. Entries with an address lead there instead.",
    },
  },
  parts: {
    root: { description: "The entries and the view under them." },
    list: { description: "Holds the entries, in as many lines as it takes." },
    entry: { description: "Stands for one view.", in: "list", many: true, interactive: "focus" },
    label: { description: "Holds the name of the view.", in: "entry", many: true },
    count: {
      description: "Holds the count.",
      in: "entry",
      many: true,
      when: "the entry has a `count`",
    },
    panel: { description: "Holds the view.", when: "the entries have no `href`" },
  },
  states: {
    current: {
      description: "Its view is shown.",
      on: "entry",
      when: "it is the entry that `value` names, or that was chosen last",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof tabs>;

/** One tab of `Tabs`. */
export interface TabsItem<Id extends string = string> extends Omit<Given["items"][number], "id"> {
  readonly id: Id;
}

export interface TabsProps<Id extends string = string, Value extends string = Id>
  extends Omit<Given, "items" | keyof OnePicked<Id, Value>>,
    OnePicked<Id, Value, never> {
  readonly items: readonly TabsItem<Id>[];
}
