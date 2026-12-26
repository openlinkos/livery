import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const identity = {
  name: "Identity",
  summary: "Says who or what: a person, an agent or a machine, with a mark and a second line.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "The name: “Ada Lin”, “db-primary”. For `nobody`, what is missing: “No owner”, “Not assigned”.",
    },
    kind: {
      type: "enum",
      values: {
        person: "A human being. The mark is the picture, or the initials.",
        agent:
          "A program that acts by itself. Its mark says so, so that nobody takes it for a person.",
        machine: "A computer or a server.",
        thing: "Anything else with a name: a workspace, a cluster, a monitor. `icon` says what.",
        nobody: "There is none, and there could be one.",
      },
      default: "person",
      description: "What has this name. Decides the mark.",
    },
    description: {
      type: "node",
      description:
        "The line under the name, which tells two with the same name apart: an e-mail address, a role, an address in `Code`.",
    },
    picture: {
      type: "string",
      description:
        "The address of a square picture. As long as it is not loaded, and when it cannot be, the mark is what it is without one.",
    },
    icon: {
      type: "icon",
      description: "For a `thing`: what kind of thing it is. The other kinds have their own mark.",
    },
    href: {
      type: "string",
      description: "The page of whoever or whatever it is. The name is then a link.",
    },
    markOnly: {
      type: "boolean",
      description:
        "Only the mark is shown, and the name is spoken. For a place without room where the name stands nearby or one press away.",
    },
  },
  parts: {
    root: { description: "The mark and the two lines." },
    mark: { description: "The picture, the icon or the initials. Empty for `nobody`." },
    picture: {
      description: "The picture. Fills the mark.",
      in: "mark",
      when: "`picture` is given and has loaded",
    },
    words: { description: "Holds the name and the second line.", when: { markOnly: false } },
    label: { description: "Holds the name.", in: "words", when: { markOnly: false } },
    description: {
      description: "Holds the second line.",
      in: "words",
      when: { description: true, markOnly: false },
    },
  },
  states: {
    collapsed: { description: "Only the mark is shown.", when: { markOnly: true } },
  },
  ownWidth: true,
  ref: { part: "root", element: "HTMLSpanElement" },
  messages: {
    agent: { description: "What the mark of an agent says.", en: "Agent", "zh-CN": "智能体" },
    machine: { description: "What the mark of a machine says.", en: "Machine", "zh-CN": "机器" },
  },
} as const satisfies ComponentDefinition;

export interface IdentityProps extends PropsOf<typeof identity> {}
