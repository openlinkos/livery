import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const qrCode = {
  name: "QrCode",
  summary: "A text as a picture that the camera of a phone reads.",
  props: {
    label: {
      type: "text",
      required: true,
      description:
        "What it is for, such as “Code for the authenticator app”. It is read to those who do not see the picture, and is not shown.",
    },
    value: {
      type: "text",
      required: true,
      description:
        "What the phone reads: an address, or the text that an app expects. Keep it short: the longer it is, the finer the picture. At most 2,000 characters.",
    },
  },
  parts: {
    root: {
      description:
        "The picture, a square with the quiet edge that a camera needs. It is dark on light in every mode, because many cameras read nothing else.",
    },
  },
  states: {},
  variables: {
    modules: {
      description: "How many squares stand beside each other, with the quiet edge.",
      on: "root",
    },
  },
  ownWidth: true,
  ref: { part: "root", element: "SVGSVGElement" },
} as const satisfies ComponentDefinition;

export interface QrCodeProps extends PropsOf<typeof qrCode> {}
