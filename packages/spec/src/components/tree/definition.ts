import type { ReactNode } from "react";
import type { OnePicked } from "../../choice.ts";
import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { vocabulary } from "../../vocabulary.ts";

export const tree = {
  name: "Tree",
  summary: "Shows things that contain things, to pick one or to choose several.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "What the things are: “Folders”, “Clusters”. Spoken, not shown.",
    },
    items: {
      type: "items",
      part: "entry",
      required: true,
      description:
        "All entries in one list, each with the ID of the one that contains it. Those with the same `parent` are shown in the order of the list.",
      fields: {
        id: { type: "string", required: true, description: "Its ID, unique in the whole tree." },
        label: { type: "text", required: true, description: "Its name." },
        parent: {
          type: "string",
          description:
            "The ID of the entry that contains it. Left out, or not in the list, it stands at the top.",
        },
        icon: { type: "icon", description: "What kind of thing it is." },
        count: {
          type: "number",
          description:
            "How many things are in it. Say in `label` of the tree or on the page which.",
        },
        status: {
          type: "enum",
          values: vocabulary.status.values,
          description: "In what condition it is. Shown together with `statusLabel` only.",
        },
        statusLabel: {
          type: "text",
          description:
            "The condition in one or two words: “Terminal open”. Give it to those that are not as usual, and not to all.",
        },
        container: {
          type: "boolean",
          description:
            "It can contain others, although none of them is in the list: it is empty, or they are loaded when it is opened.",
        },
        busy: {
          type: "boolean",
          description: "What it contains is being loaded. Shown while it is open.",
        },
        disabled: {
          type: "boolean",
          description: "It cannot be picked or chosen. It can still be opened.",
        },
      },
    },
    value: {
      type: "string",
      nullable: true,
      controlled: true,
      description: "The ID of the entry that is picked, or `null` for none.",
    },
    defaultValue: {
      type: "string",
      nullable: true,
      description: "The ID of the entry that is picked at first, when the component keeps it.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description: "Another entry was picked. Gives its ID.",
    },
    selectable: {
      type: "boolean",
      description:
        "Entries have a box and can be chosen, to do something with several at once. The box of an entry that contains others stands for all that is in it. A press then chooses and does not pick.",
    },
    selected: {
      type: "strings",
      controlled: true,
      description:
        "The IDs of what is chosen, when the project keeps them. It gives those that contain nothing in the list; the ID of one that does means all in it. Those that are not in the list, because they are not loaded yet, stay chosen.",
    },
    defaultSelected: {
      type: "strings",
      description: "The IDs of what is chosen at the start, when the tree keeps them itself.",
    },
    onSelectedChange: {
      type: "event",
      gives: "strings",
      description:
        "Something was chosen, or is no longer. Gives the IDs of all that is chosen and contains nothing itself.",
    },
    itemActions: {
      type: "typed",
      typescript: "(item: TreeItem) => ReactNode",
      description:
        "What can be done with one entry: up to two `IconButton`, one of which may open a `Menu`. They stand at its end and name it: “Rename Invoices”.",
    },
    openItems: {
      type: "strings",
      controlled: true,
      description: "The IDs of the entries that show what they contain.",
    },
    defaultOpenItems: {
      type: "strings",
      description:
        "The IDs of the entries that are open at first, when the component keeps them. Without it, those that lead to the picked entry.",
    },
    onOpenItemsChange: {
      type: "event",
      gives: "strings",
      description:
        "An entry was opened or closed. Gives the IDs of all that are open. The place to load what one contains.",
    },
    busy: {
      type: "boolean",
      description:
        "The entries at the top are being loaded. Without entries it keeps their place; with entries they stay.",
    },
    empty: {
      type: "node",
      description:
        "Says that there are no entries, when there are none: a sentence, or an `EmptyState`. Left out, it says that there is nothing.",
    },
  },
  parts: {
    root: { description: "Holds the entries, one under the other, whatever contains them." },
    entry: {
      description: "One entry. A press picks it and opens it, or chooses it.",
      when: { items: true },
      many: true,
      family: "option",
      interactive: "focus",
    },
    guide: {
      description: "Moves an entry in. There is one for each entry that it stands in.",
      many: true,
      when: "an entry stands in an open one",
    },
    toggle: {
      description: "Opens and closes the entry, without picking it.",
      in: "entry",
      many: true,
      when: "the entry contains others, or could",
      interactive: "pointer",
    },
    picker: {
      description:
        "Holds the box of an entry that can be chosen. It looks like that of a `Checkbox`, and is none: the entry says itself that it is chosen.",
      in: "entry",
      many: true,
      when: { selectable: true, items: true },
      interactive: "pointer",
    },
    icon: { description: "Holds the icon.", in: "entry", many: true, when: "it has an `icon`" },
    label: { description: "Holds the name.", in: "entry", many: true },
    badge: {
      description: "Holds the `StatusBadge`.",
      in: "entry",
      many: true,
      when: "it has a `statusLabel`",
    },
    count: { description: "Holds the number.", in: "entry", many: true, when: "it has a `count`" },
    actions: {
      description: "Holds what can be done with the entry, at its end.",
      in: "entry",
      many: true,
      when: "`itemActions` gives something for it",
    },
    empty: {
      description: "A line in an open entry that says that it contains nothing.",
      many: true,
      when: "an open entry contains none, and none are being loaded",
    },
    loading: {
      description: "The same line while they are being loaded. Holds a `Skeleton`.",
      many: true,
      when: "an open entry is `busy` and contains none yet",
    },
  },
  states: {
    busy: {
      shownBy: "A skeleton takes the place of what is not there yet.",
      description: "The entries at the top are being loaded.",
      when: { busy: true },
    },
    open: {
      description: "Shows what it contains.",
      on: "entry",
      when: "it was opened, or its ID is in `openItems`",
    },
    selected: {
      description: "The entry that is picked.",
      on: "entry",
      when: "its ID is the `value`",
    },
    checked: {
      shownBy: "The box looks as that of a `Checkbox` does.",
      description: "It is chosen, and with it all that it contains.",
      on: "picker",
      when: "`selected` has its ID, or those of all that is in it",
    },
    mixed: {
      shownBy: "The box looks as that of a `Checkbox` does.",
      description: "Some of what it contains is chosen.",
      on: "picker",
      when: "`selected` has the IDs of some of what is in it",
    },
    disabled: {
      description: "It cannot be picked or chosen.",
      on: "entry",
      when: "the entry is `disabled`",
    },
  },
  variables: {
    depth: {
      description: "In how many entries the deepest one that is shown stands, and at least 1.",
      on: "root",
    },
  },
  ref: { part: "root", element: "HTMLDivElement" },
  messages: {
    nothing: { description: "Stands where there are no entries.", en: "Empty", "zh-CN": "空" },
  },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof tree>;

/** One entry of a `Tree`. */
export interface TreeItem<Id extends string = string> extends Omit<Given["items"][number], "id"> {
  readonly id: Id;
}

export interface TreeProps<Id extends string = string, Value extends string = Id>
  extends Omit<Given, "items" | "itemActions" | keyof OnePicked<Id, Value>>,
    OnePicked<Id, Value> {
  readonly items: readonly TreeItem<Id>[];
  readonly itemActions?: ((item: TreeItem<Id>) => ReactNode) | undefined;
}
