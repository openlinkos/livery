// Which pictures of the screens and of the components there are, and where. scripts/shots.ts takes
// them, and the site shows them, so both read this file. Every page has it: it needs nothing else.

export interface Picture {
  /** The window that the screen is shown in. */
  readonly width: number;
  readonly height: number;
  /** The picture is this many times as large as the window. One file for each. */
  readonly scales: readonly number[];
  readonly quality: number;
  /** The screens of which there is such a picture, when it is not all. */
  readonly only?: readonly string[];
  /** It shows a component, and no screen. */
  readonly isOfPart?: true;
  /** What is not as usual in it. */
  readonly extra?: { readonly density?: "compact"; readonly direction?: "rtl" };
}

/** The screens on which a style shows most of what it is, the most telling one first. */
export const keyScreens = [
  "overview",
  "monitor.down",
  "machines",
  "alerts.open",
  "run.failed",
  "terminal",
  "vault.item",
  "sign-in",
] as const;

/** What needs more room to be itself, or opens over a page. */
const roomy: Readonly<Record<string, "middle" | "wide" | "frame">> = {
  "empty-state": "middle",
  "filter-bar": "middle",
  "line-chart": "middle",
  "log-viewer": "middle",
  page: "middle",
  "page-header": "middle",
  "qr-code": "middle",
  table: "middle",
  "bulk-bar": "wide",
  "command-palette": "wide",
  "confirm-dialog": "wide",
  dialog: "wide",
  drawer: "wide",
  grid: "wide",
  "list-detail": "wide",
  split: "wide",
  "app-shell": "frame",
};

/** The kind of the picture that there is of a component. */
export const kindOfPart = (id: string) => roomy[id] ?? "part";

export const kinds = {
  /** A large picture in a row of others. */
  view: { width: 1440, height: 900, scales: [0.75], quality: 80, only: keyScreens },
  /** One of many. */
  small: { width: 1280, height: 800, scales: [0.5], quality: 76 },
  /** On a phone. */
  phone: {
    width: 390,
    height: 780,
    scales: [2],
    quality: 78,
    only: ["overview", "monitor.down", "alerts", "machines"],
  },
  /** The same screen with less room for everything, and in the other direction. */
  compact: {
    width: 1440,
    height: 900,
    scales: [0.5],
    quality: 78,
    only: ["machines"],
    extra: { density: "compact" },
  },
  rtl: {
    width: 1440,
    height: 900,
    scales: [0.5],
    quality: 78,
    only: ["overview"],
    extra: { direction: "rtl" },
  },
  /** A component at work, as large as it is on a page. What needs more room is smaller in it. */
  part: { width: 320, height: 200, scales: [2], quality: 80, isOfPart: true },
  middle: { width: 480, height: 300, scales: [4 / 3], quality: 80, isOfPart: true },
  wide: { width: 680, height: 425, scales: [16 / 17], quality: 80, isOfPart: true },
  frame: { width: 1080, height: 675, scales: [16 / 27], quality: 80, isOfPart: true },
} as const satisfies Record<string, Picture>;

export type Kind = keyof typeof kinds;

/** The file of a picture, in the folder of its version. */
export const nameOf = (
  kind: Kind,
  look: {
    readonly screen: string;
    readonly style: string;
    readonly mode: string;
    readonly language: string;
  },
  width: number,
): string => `${look.language}/${look.style}-${look.mode}/${kind}-${look.screen}-${width}.webp`;
