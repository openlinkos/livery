import type {
  MessageDefinition,
  PartDefinition,
  PropDefinition,
  VariableDefinition,
} from "../definition.ts";
import { vocabulary } from "../vocabulary.ts";
import { measured } from "./measure.ts";
import { statusMessages } from "./status-messages.ts";

/** What `Meter` and `Progress` have in common: a figure, and a track that shows how far it is. */
export const gaugeProps = {
  max: {
    type: "number",
    description:
      "What the value can reach. Left out, the value is a share of a hundred, and written as a percentage.",
  },
  ...measured,
  status: {
    type: "enum",
    values: vocabulary.status.values,
    description: "What the project makes of it. Left out, it is just a figure.",
  },
  labelPosition: {
    type: "enum",
    values: {
      above: "The label stands above the track, with the figure at the end of the line.",
      hidden:
        "The label is only spoken, because something beside it says the same: the head of a column. The figure stands beside the track.",
    },
    default: "above",
    description: "Where the label is.",
  },
} as const satisfies Record<string, PropDefinition>;

export const gaugeParts = {
  label: { description: "Holds the label.", when: { labelPosition: "above" } },
  value: {
    description: "The figure, with what it can reach.",
    when: "there is a figure, or it is not being loaded",
  },
  mark: {
    description: "Holds the icon of the status, before the figure.",
    in: "value",
    when: { status: true, value: true },
  },
  track: { description: "The whole length." },
  description: { description: "Holds the description.", when: { description: true } },
} as const satisfies Record<string, PartDefinition>;

export const gaugeVariables = {
  share: {
    description: "How much of the track is filled, from 0 to 1. Not set while that is not known.",
    on: "fill",
  },
} as const satisfies Record<string, VariableDefinition>;

export const gaugeMessages = {
  of: {
    description: "The figure with what it can reach.",
    en: "{value} of {max}",
    "zh-CN": "{value} / {max}",
  },
  ...statusMessages,
} as const satisfies Record<string, MessageDefinition>;
