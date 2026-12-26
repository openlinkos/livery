import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { identity } from "../identity/definition.ts";

const opened = "it is open";

const { person, agent, machine, thing } = identity.props.kind.values;

export const objectSwitcher = {
  name: "ObjectSwitcher",
  summary: "Shows which workspace, machine or cluster the page is about, and changes it.",
  props: {
    label: {
      type: "text",
      required: true,
      description: "What is changed: “Workspace”, “Cluster”. Spoken before the name of the object.",
    },
    items: {
      type: "items",
      part: "option",
      required: true,
      description:
        "All objects that this person can go to. The component finds them by what is typed. At most 100 are shown at a time.",
      fields: {
        id: { type: "string", required: true, description: "Its ID, unique in the list." },
        label: { type: "text", required: true, description: "Its name." },
        kind: {
          type: "enum",
          values: { person, agent, machine, thing },
          default: "thing",
          description: "What has this name. Decides the mark, as in `Identity`.",
        },
        icon: {
          type: "icon",
          description:
            "For a `thing`: what kind of thing it is, such as `cluster`. Without it and without a picture, the mark has the initials.",
        },
        picture: {
          type: "string",
          description: "The address of a square picture, such as a logo.",
        },
        description: {
          type: "text",
          description:
            "The line under the name, in the list only, which tells two with the same name apart. It is searched too.",
        },
        group: {
          type: "text",
          description:
            "The heading that it stands under: “Production”. Entries with the same one stand together, where the first of them is.",
        },
        keywords: {
          type: "strings",
          description: "Other words that people type for it. Not shown.",
        },
        href: {
          type: "string",
          description:
            "The address of the same page for this object. The entry is then a link, and can be opened in another tab.",
        },
        disabled: {
          type: "boolean",
          description: "It cannot be gone to now. Say why in the `description`.",
        },
      },
    },
    value: {
      type: "string",
      nullable: true,
      controlled: true,
      description:
        "The ID of the object that the page is about, or `null` for none. When it is not in the list, the ID is shown.",
    },
    defaultValue: {
      type: "string",
      nullable: true,
      description: "The ID of the object at first, when the component keeps it.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description: "Another object was picked. Gives its ID.",
    },
    actions: {
      type: "node",
      description:
        "What else one can do about these objects, under the list: a quiet `Button` “Create workspace”, a link to all of them. A press on one closes the list.",
    },
    busy: {
      type: "boolean",
      description:
        "The objects are being loaded. Without them it keeps their place; with them they stay.",
    },
  },
  parts: {
    root: {
      description: "Shows the object. A button that opens the list.",
      interactive: "focus",
    },
    value: {
      description: "Holds the `Identity` of the object, or says that there is none.",
      when: "it is known which one it is, or that there is none",
    },
    loading: {
      description: "Holds a `Skeleton` in the place of the name while it is being loaded.",
      when: "`busy`, and the object is not in the list yet",
    },
    mark: { description: "Holds the icon that says that it opens." },
    popup: {
      description: "Holds the list.",
      in: "document",
      family: "overlay",
      when: opened,
    },
    field: { description: "The line at the top where one types.", in: "popup", when: opened },
    icon: { description: "Holds the icon of the search.", in: "field", when: opened },
    control: {
      description: "Where one types what to find. It has the focus while the list is open.",
      in: "field",
      when: opened,
      interactive: "focus",
    },
    list: { description: "Holds the entries. Scrolls.", in: "popup", when: opened },
    group: {
      description: "Entries that belong together.",
      in: "list",
      many: true,
      when: "it is open, and entries have a `group`",
    },
    heading: {
      description: "Holds the name of a group.",
      in: "group",
      many: true,
      when: "it is open, and entries have a `group`",
    },
    option: {
      description: "One object: its `Identity`.",
      in: "list",
      many: true,
      when: "it is open, and something was found",
      family: "option",
      interactive: "pointer",
    },
    check: {
      description: "Marks the object that the page is about.",
      in: "option",
      many: true,
      when: "it is open, and that object is in the list",
    },
    empty: {
      description: "Says that nothing was found.",
      in: "popup",
      when: "it is open, and nothing was found",
    },
    rest: {
      description: "Says that there is more than what is shown.",
      in: "popup",
      when: "it is open, and more than 100 were found",
    },
    actions: {
      description: "Holds what the project puts under the list.",
      in: "popup",
      when: "it is open, and there are `actions`",
    },
  },
  states: {
    open: { description: "The list is shown.", when: opened },
    busy: {
      shownBy: "A skeleton takes the place of what is not there yet.",
      description: "The objects are being loaded.",
      when: { busy: true },
    },
    highlighted: {
      description: "Enter would pick this one.",
      on: "option",
      when: "it is the one of the page, or the first one found, or the arrows or the pointer moved to it",
    },
    selected: {
      shownBy: "check",
      description: "The object that the page is about.",
      on: "option",
      when: "its ID is the `value`",
    },
    disabled: {
      description: "It cannot be gone to now.",
      on: "option",
      when: "the entry is `disabled`",
    },
  },
  ownWidth: true,
  ref: { part: "root", element: "HTMLButtonElement" },
  messages: {
    name: {
      description: "Spoken before the name of the object, on the button.",
      en: "{label}:",
      "zh-CN": "{label}：",
    },
    choose: {
      description: "Stands there when the page is about none of them.",
      en: "Choose one",
      "zh-CN": "请选择",
    },
    loading: {
      description: "Spoken while the name is not known.",
      en: "Loading",
      "zh-CN": "正在加载",
    },
    find: { description: "Stands in the empty field.", en: "Find", "zh-CN": "查找" },
    count: {
      description: "Spoken when other entries are shown.",
      en: "Results: {count}",
      "zh-CN": "{count} 条结果",
    },
    noMatch: {
      description: "Stands there when nothing was found.",
      en: "Nothing found for “{text}”.",
      "zh-CN": "没有找到“{text}”。",
    },
    nothing: {
      description: "Stands there when there are no objects at all.",
      en: "There are none yet.",
      "zh-CN": "还没有任何条目。",
    },
    rest: {
      description: "Stands under the entries when more were found than are shown.",
      en: "The first {shown} of {count}. Type more to find the others.",
      "zh-CN": "共 {count} 条，显示前 {shown} 条。继续输入可缩小范围。",
    },
  },
} as const satisfies ComponentDefinition;

type Given = PropsOf<typeof objectSwitcher>;

/** One object of an `ObjectSwitcher`. */
export interface ObjectSwitcherItem<Id extends string = string>
  extends Omit<Given["items"][number], "id"> {
  readonly id: Id;
}

/** The object that the page is about can be another than those in `items`, so `value` is not checked. */
export interface ObjectSwitcherProps<Id extends string = string>
  extends Omit<Given, "items" | "onValueChange"> {
  readonly items: readonly ObjectSwitcherItem<Id>[];
  readonly onValueChange?: ((id: Id) => void) | undefined;
}
