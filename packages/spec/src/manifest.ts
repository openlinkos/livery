import type { TerminalSettings } from "./components/terminal/definition.ts";
import { type IconSet, iconNames } from "./icons.ts";
import { tokenRoleNames } from "./tokens.ts";

/** The major version of the specification. A style says which one it was made for. */
export const specVersion = 1;

export interface StyleFont {
  /** As in `@font-face`, and first in the token. */
  readonly family: string;
  /** Font files in the package. None for a font that systems have. */
  readonly files: readonly string[];
  readonly licence: string;
  /** Families for Chinese, Japanese and Korean, in the order in which they are tried. */
  readonly cjk: readonly string[];
}

/** What a project does so that the style looks as it was meant. */
export interface StyleAsk {
  /**
   * One word for it, the same in every version, and in other styles that ask the same. So a program
   * can say what a project that changes its style has to do anew.
   */
  readonly id: string;
  /** What to do, as one sentence: “Put your pages in an `AppShell`.” */
  readonly what: string;
  /** What it is good for, or what one sees without it. */
  readonly why: string;
}

/** The accent of a project, over that of the style. */
export interface StyleBrand {
  /** The token roles that are changed together. */
  readonly roles: readonly string[];
  /** What their values have to keep, in words. */
  readonly limits: string;
}

/** What a program needs to know about a style and cannot read from CSS. */
export interface StyleManifest {
  /** The end of the package's name: `paper` for `@openlinkos/livery-style-paper`. */
  readonly name: string;
  readonly title: string;
  /** What it is for, in one or two sentences, so that a person or an agent can choose. */
  readonly description: string;
  readonly spec: typeof specVersion;
  readonly fonts: {
    readonly sans: StyleFont;
    readonly mono: StyleFont;
    /** What a person can choose for terminals. The third, `system`, comes with the machine. */
    readonly terminal: Readonly<Record<Exclude<TerminalFont, "system">, StyleFont>>;
  };
  readonly icons: IconSet;
  /** Left out when a project cannot give it an accent of its own. */
  readonly brand?: StyleBrand;
  /** Empty when there is nothing to do but to load it. */
  readonly asks?: readonly StyleAsk[];
  /**
   * The value of every custom property, with references followed: chart colours, terminal colours and
   * sizes for programs that draw without CSS. The build adds it from the tokens. Nobody writes it.
   */
  readonly values?: StyleValues;
}

export interface StyleValues {
  /** Light and comfortable: every property. */
  readonly base: Readonly<Record<string, string>>;
  /** Only what differs in dark. */
  readonly dark: Readonly<Record<string, string>>;
  /** Only what differs when compact. */
  readonly compact: Readonly<Record<string, string>>;
  /** Only what differs in a terminal for which a person has chosen a palette. */
  readonly palette: Readonly<Record<TerminalPalette, Readonly<Record<string, string>>>>;
  /** Only what differs in a terminal for which a person has chosen a font. */
  readonly font: Readonly<Record<TerminalFont, Readonly<Record<string, string>>>>;
}

type TerminalFont = NonNullable<TerminalSettings["font"]>;
type TerminalPalette = NonNullable<TerminalSettings["palette"]>;

const words = { type: "string", minLength: 1 } as const;
const values = {
  type: "object",
  additionalProperties: { type: "string", minLength: 1 },
} as const;

const font = {
  type: "object",
  required: ["family", "files", "licence", "cjk"],
  additionalProperties: false,
  properties: {
    family: words,
    files: { type: "array", items: { type: "string", pattern: "^(?!/|\\w+:).+\\.woff2$" } },
    licence: words,
    cjk: { type: "array", minItems: 1, items: words },
  },
} as const;

const path = { type: "string", pattern: "^[Mm][\\d\\s,.eE+\\-MmZzLlHhVvCcSsQqTtAa]+$" } as const;

const glyph = {
  type: "array",
  minItems: 1,
  items: {
    anyOf: [
      path,
      {
        type: "object",
        required: ["d"],
        additionalProperties: false,
        properties: {
          d: path,
          draw: { enum: ["stroke", "fill"] },
          opacity: { type: "number", exclusiveMinimum: 0, maximum: 1 },
        },
      },
    ],
  },
} as const;

/** JSON Schema of `manifest.json`, for editors and for the conformance suite. */
export const manifestSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Manifest of a Livery style",
  type: "object",
  required: ["name", "title", "description", "spec", "fonts", "icons"],
  additionalProperties: false,
  properties: {
    $schema: { type: "string" },
    name: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$" },
    title: words,
    description: words,
    spec: { const: specVersion },
    fonts: {
      type: "object",
      required: ["sans", "mono", "terminal"],
      additionalProperties: false,
      properties: {
        sans: font,
        mono: font,
        terminal: {
          type: "object",
          required: ["legible", "narrow"],
          additionalProperties: false,
          properties: { legible: font, narrow: font },
        },
      },
    },
    icons: {
      type: "object",
      required: ["source", "licence", "grid", "draw", "glyphs"],
      additionalProperties: false,
      properties: {
        source: words,
        licence: words,
        grid: { type: "number", exclusiveMinimum: 0 },
        draw: { enum: ["stroke", "fill"] },
        glyphs: {
          type: "object",
          required: iconNames,
          additionalProperties: false,
          properties: Object.fromEntries(iconNames.map((name) => [name, glyph])),
        },
      },
    },
    brand: {
      type: "object",
      required: ["roles", "limits"],
      additionalProperties: false,
      properties: {
        roles: {
          type: "array",
          minItems: 1,
          uniqueItems: true,
          items: { enum: tokenRoleNames.filter((name) => name.startsWith("color.")) },
        },
        limits: words,
      },
    },
    asks: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "what", "why"],
        additionalProperties: false,
        properties: {
          id: { type: "string", pattern: "^[a-z]+(-[a-z]+)*$" },
          what: words,
          why: words,
        },
      },
    },
    values: {
      type: "object",
      required: ["base", "dark", "compact", "palette", "font"],
      additionalProperties: false,
      properties: {
        base: values,
        dark: values,
        compact: values,
        palette: { type: "object", additionalProperties: values },
        font: { type: "object", additionalProperties: values },
      },
    },
  },
} as const;
