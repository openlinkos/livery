import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const form = {
  name: "Form",
  summary: "Holds fields, sends them, and sums up what is wrong.",
  props: {
    children: {
      type: "node",
      required: true,
      description:
        "The fields, each a `Field` with its control. Layout components and texts may stand between them.",
    },
    actions: {
      type: "node",
      description:
        "The buttons under the fields. The one that sends the form is a `Button` with `submit`; it shows with `busy` that the sending is under way.",
    },
    error: {
      type: "text",
      description:
        "What is wrong with the whole, when no single field is to blame: “The server cannot be reached. Try again.” What concerns one field is the `error` of its `Field`.",
    },
    onSubmit: {
      type: "event",
      gives: { typescript: "FormData" },
      awaited: true,
      description:
        "Called when a person sends the form, with the value of every control that has a `name`. It is also called when something is still missing: check the values here, and give every wrong `Field` its `error`. The focus then goes to the first of them. When a server answers, return the promise, or show the button `busy`: the form waits for the end of it.",
    },
  },
  parts: {
    root: { description: "The form." },
    problem: {
      description: "Holds the `Callout` that says what is wrong, above the fields.",
      when: "it was sent and a field has an error, or it has an `error` itself",
    },
    list: {
      description: "The names of these fields, as a list of buttons that lead there.",
      in: "problem",
      when: "it was sent and a field has an error",
    },
    fields: { description: "Holds the fields." },
    actions: { description: "Holds the buttons.", when: { actions: true } },
  },
  states: {},
  ref: { part: "root", element: "HTMLFormElement" },
  messages: {
    problems: {
      description: "Stands above the names of the fields that are wrong.",
      en: "To be corrected: {count}",
      "zh-CN": "需要修正：{count} 项",
    },
  },
} as const satisfies ComponentDefinition;

/** What it returns is waited for, so it can be an `async` function. */
export type FormProps = Omit<PropsOf<typeof form>, "onSubmit"> & {
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing, or a promise
  readonly onSubmit?: ((data: FormData) => void | Promise<unknown>) | undefined;
};
