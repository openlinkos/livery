import type { ComponentDefinition } from "@openlinkos/livery-spec";

/** Not a component of Livery: it has one of everything that the general checks look at. */
export const sample = {
  name: "Sample",
  summary: "Exists to prove that the general checks can fail.",
  props: {
    children: { type: "node", required: true, description: "The words on the action." },
    intent: {
      type: "enum",
      values: { neutral: "An ordinary action.", danger: "It deletes something." },
      default: "neutral",
      description: "What the action means.",
    },
    note: { type: "text", description: "A line under the action." },
    busy: { type: "boolean", description: "It is at work." },
    onRemove: { type: "event", description: "Called by a button that is there only with this." },
    items: {
      type: "items",
      part: "entry",
      fields: {
        label: { type: "text", required: true, description: "Its name." },
        status: {
          type: "enum",
          values: { neutral: "Nothing to judge.", danger: "Broken." },
          default: "neutral",
          description: "Its condition.",
        },
        selected: { type: "boolean", description: "It is picked." },
      },
      description: "A list.",
    },
  },
  parts: {
    root: { description: "Everything.", family: "panel" },
    action: { description: "What is pressed.", interactive: "focus", edge: true },
    dot: { description: "A dot before the action." },
    note: { description: "The note.", when: { note: true } },
    entry: { description: "One entry.", when: { items: true }, many: true, family: "option" },
    hint: {
      description: "A hint above the page.",
      in: "document",
      when: "the action was pressed",
      mayHide: "the window is narrow",
      family: "tip",
      choices: { tone: { quiet: "Nothing happened.", loud: "It was pressed." } },
    },
  },
  states: {
    busy: [
      { description: "It is at work.", when: { busy: true } },
      { description: "It waits for what is at work.", when: { busy: true }, on: "action" },
    ],
    selected: { description: "It is picked.", when: "an entry is `selected`", on: "entry" },
    highlighted: { description: "Enter takes it.", when: "the action was pressed", on: "entry" },
    stale: { description: "The note may be old.", when: { note: true }, shownBy: "note" },
    open: { description: "The hint is shown.", when: "the action was pressed", on: "action" },
  },
  ref: {
    part: "action",
    element: "HTMLButtonElement",
    functions: { shake: { description: "shakes it.", typescript: "() => void" } },
  },
} as const satisfies ComponentDefinition;
