import type { BooleanProp } from "../definition.ts";

const without =
  "Without it `onValueChange` only gives values, so a project that always has one can keep it as it is.";

/** For what is typed. */
export const canBeEmptied = {
  type: "boolean",
  description: `It can be emptied again, and \`onValueChange\` then gives \`null\`. ${without} When a person empties the input all the same and leaves it, the value of the project comes back.`,
} as const satisfies BooleanProp;

/** For what is picked, with a button that takes it back. */
export const canBeTakenBack = {
  type: "boolean",
  description: `What is picked can be taken back: there is a button for it, and \`onValueChange\` then gives \`null\`. ${without}`,
} as const satisfies BooleanProp;
