import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const secretInput = {
  name: "SecretInput",
  summary: "Takes or shows a secret: reveal, copy, generate, strength.",
  props: {
    value: {
      type: "string",
      controlled: true,
      description: "The secret, when the project keeps it.",
    },
    defaultValue: {
      type: "string",
      description: "The secret at the start, when the input keeps it itself.",
    },
    onValueChange: {
      type: "event",
      gives: "string",
      description: "Called with the new secret at every change, also when it was generated.",
    },
    type: {
      type: "enum",
      alike: "It decides what the browser does with it. Hidden letters look alike.",
      values: {
        password:
          "What a person knows by heart or keeps in a password manager. The browser may fill it in and offer to save it.",
        token:
          "What a machine uses: a key, a token. The browser leaves it alone, and it stands in letters of one width.",
      },
      default: "password",
      description: "What kind of secret it is.",
    },
    generate: {
      type: "boolean",
      description:
        "Offers a button that fills in a strong new one, shows it, and lets it be copied. For a secret that is made here, not for one that is typed again.",
    },
    strength: {
      type: "enum",
      values: {
        weak: "It will be guessed. Do not accept it.",
        fair: "It holds, and a longer one would be better.",
        strong: "Nobody will guess it.",
      },
      description:
        "How hard it is to guess what is in it, for a new secret. The project judges it, because it knows the rules. Leave it out while the input is empty, and wherever nothing is chosen.",
    },
    label: {
      type: "text",
      description: "Its name when it does not stand in a `Field`. It is spoken, not shown.",
    },
    placeholder: {
      type: "text",
      description:
        "What applies when nothing is entered: “Unchanged” for a secret that is stored and not shown. Never the label.",
    },
    name: { type: "string", description: "Its name in the data of a form." },
    autoComplete: {
      type: "string",
      description:
        "What a browser may fill in: `current-password` to sign in, which it is when left out, `new-password` where one is set.",
    },
    disabled: {
      type: "boolean",
      description: "It cannot be used now, and is not sent with a form.",
    },
    readOnly: {
      type: "boolean",
      description:
        "It is only shown: it can be revealed and copied, and not changed. For a key that was just made.",
    },
  },
  parts: {
    root: { description: "The frame. Pressing it leads to the control.", family: "field" },
    control: { description: "Where one types.", interactive: "focus" },
    strength: {
      description: "Says how hard it is to guess.",
      when: [{ strength: "weak" }, { strength: "fair" }, { strength: "strong" }],
    },
    buttons: { description: "Holds the buttons that generate, copy and reveal it." },
    copy: {
      description: "Holds the button that copies it.",
      in: "buttons",
      when: "there is something in it, and it is `readOnly` or can be generated",
    },
  },
  states: {
    revealed: { description: "The secret can be read.", when: "the person has asked to see it" },
    disabled: { description: "It cannot be used.", when: { disabled: true } },
    readonly: { description: "It cannot be changed.", when: { readOnly: true } },
    required: {
      description: "It has to be filled in.",
      when: "it stands in a `Field` with `required`",
    },
    invalid: {
      description: "Its value was not accepted.",
      when: "it stands in a `Field` with an `error`",
    },
  },
  ref: { part: "control", element: "HTMLInputElement" },
  messages: {
    reveal: {
      description: "The name of the button that shows the secret. It is pressed while it is shown.",
      en: "Show",
      "zh-CN": "显示",
    },
    generate: {
      description: "The name of the button that makes a new secret.",
      en: "Generate",
      "zh-CN": "生成",
    },
    copy: { description: "The name of the button that copies it.", en: "Copy", "zh-CN": "复制" },
    strength: {
      description: "Read out when the strength changes.",
      en: "Strength: {strength}",
      "zh-CN": "强度：{strength}",
    },
    weak: { description: "The strength `weak`.", en: "weak", "zh-CN": "弱" },
    fair: { description: "The strength `fair`.", en: "fair", "zh-CN": "中" },
    strong: { description: "The strength `strong`.", en: "strong", "zh-CN": "强" },
  },
} as const satisfies ComponentDefinition;

export interface SecretInputProps extends PropsOf<typeof secretInput> {}
