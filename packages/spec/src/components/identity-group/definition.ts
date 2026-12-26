import type { ComponentDefinition, PropsOf } from "../../definition.ts";
import { identity } from "../identity/definition.ts";

const { person, agent, machine, thing } = identity.props.kind.values;

export const identityGroup = {
  name: "IdentityGroup",
  summary: "Several people or things in little room.",
  props: {
    items: {
      type: "items",
      part: "entry",
      required: true,
      description:
        "Who or what they are, the most important first. Up to five are shown; of more, the first four and how many are left.",
      fields: {
        id: { type: "string", required: true, description: "Its ID, unique in the list." },
        label: { type: "text", required: true, description: "The name." },
        kind: {
          type: "enum",
          values: { person, agent, machine, thing },
          default: "person",
          description: "What has this name. Decides the mark, as in `Identity`.",
        },
        picture: { type: "string", description: "The address of a square picture." },
        icon: { type: "icon", description: "For a `thing`: what kind of thing it is." },
      },
    },
    count: {
      type: "number",
      description:
        "How many there are in all, when the project has not loaded all of them. Without it, as many as there are entries.",
    },
    label: {
      type: "text",
      description:
        "What they have in common: “People with access”. Spoken before the names. Leave it out when a heading or the head of the column says it.",
    },
  },
  parts: {
    root: {
      description: "The marks beside each other. One stop for the keyboard, which shows the names.",
      interactive: "focus",
    },
    entry: { description: "Holds the mark of one of them.", when: { items: true }, many: true },
    rest: {
      description: "How many are not shown: “+7”.",
      when: "there are more than five, or `count` is more than the entries",
    },
  },
  states: {
    empty: { description: "There is nobody. It says so in words.", when: "`items` is empty" },
  },
  ownWidth: true,
  ref: { part: "root", element: "HTMLSpanElement" },
  messages: {
    names: {
      description: "What is spoken when there is a `label`.",
      en: "{label}: {names}",
      "zh-CN": "{label}：{names}",
    },
    rest: {
      description: "The end of the list of names, when there are too many.",
      en: "{count} more",
      "zh-CN": "另外 {count} 个",
    },
    none: { description: "Stands there when there is nobody.", en: "None", "zh-CN": "无" },
  },
} as const satisfies ComponentDefinition;

export interface IdentityGroupProps extends PropsOf<typeof identityGroup> {}
