import { TokenError } from "./error.ts";
import { isObject, type Json, referenceTarget, type Token, type TokenType } from "./tokens.ts";

/** Turns a reference into CSS: either `var(--name)` or the value it stands for. */
export type Refer = (target: string, type: TokenType, suffix: string) => string;

/** Color spaces with a CSS function of their own. */
const colorFunctions = new Set(["hsl", "hwb", "lab", "lch", "oklab", "oklch"]);

/** Color spaces written as `color(<space> …)`. */
const predefinedSpaces = new Set([
  "srgb",
  "srgb-linear",
  "display-p3",
  "a98-rgb",
  "prophoto-rgb",
  "rec2020",
  "xyz-d65",
  "xyz-d50",
]);

const fontWeights: Readonly<Record<string, number>> = {
  thin: 100,
  hairline: 100,
  "extra-light": 200,
  "ultra-light": 200,
  light: 300,
  normal: 400,
  regular: 400,
  book: 400,
  medium: 500,
  "semi-bold": 600,
  "demi-bold": 600,
  bold: 700,
  "extra-bold": 800,
  "ultra-bold": 800,
  black: 900,
  heavy: 900,
  "extra-black": 950,
  "ultra-black": 950,
};

const genericFamilies = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "math",
  "emoji",
]);

const lineStyles = new Set([
  "solid",
  "dashed",
  "dotted",
  "double",
  "groove",
  "ridge",
  "outset",
  "inset",
]);

/**
 * The way of something that is let go and comes to rest, as a CSS `linear()`: a cubic Bézier can go
 * past its end once, and not swing. `bounce` is what is missing to a movement that only slows down.
 */
function springCurve(bounce: number): string {
  const steps = 28;
  const damping = 1 - bounce;
  // At the end, less than a two hundredth of the way is left to swing.
  const speed = 5.6 / damping;
  const swing = speed * Math.sqrt(1 - damping ** 2);
  const at = (time: number) => {
    const left = Math.exp(-damping * speed * time);
    return swing === 0
      ? 1 - left * (1 + speed * time)
      : 1 - left * (Math.cos(swing * time) + ((damping * speed) / swing) * Math.sin(swing * time));
  };
  const points = Array.from({ length: steps - 1 }, (_, index) =>
    Number(at((index + 1) / steps).toFixed(3)),
  );
  return `linear(0, ${points.join(", ")}, 1)`;
}

/** The members of a typography token. Each becomes its own custom property. */
const typographyMembers = {
  "font-family": ["fontFamily", "fontFamily"],
  "font-size": ["fontSize", "dimension"],
  "font-weight": ["fontWeight", "fontWeight"],
  "letter-spacing": ["letterSpacing", "dimension"],
  "line-height": ["lineHeight", "number"],
} as const;

/**
 * The CSS for one token, as pairs of name suffix and value. Every type gives one pair with an empty
 * suffix, except typography, which gives one pair for each member.
 */
export function cssValues(token: Token, refer: Refer): readonly (readonly [string, string])[] {
  const fail = (reason: string): never => {
    throw new TokenError(`${token.name}: ${reason}`);
  };

  const number = (value: unknown, what: string): number =>
    typeof value === "number" && Number.isFinite(value) ? value : fail(`${what} must be a number`);

  const object = (value: unknown, what: string): Json =>
    isObject(value) ? value : fail(`${what} must be an object`);

  const quantity = (value: unknown, what: string, units: readonly string[]): string => {
    const { value: amount, unit } = object(value, what);
    if (typeof unit !== "string" || !units.includes(unit)) {
      return fail(`${what} needs a unit: ${units.join(" or ")}`);
    }
    return `${number(amount, what)}${unit}`;
  };

  const list = (value: unknown, type: TokenType): string => {
    const items = Array.isArray(value) ? value : [value];
    if (items.length === 0) return fail(`a ${type} needs at least one entry`);
    return items.map((item) => css(type, item, true)).join(", ");
  };

  const css = (type: TokenType, value: unknown, item = false): string => {
    const target = referenceTarget(value);
    if (target !== undefined) return refer(target, type, "");
    switch (type) {
      case "color":
        return color(value);
      case "dimension":
        return quantity(value, "a dimension", ["px", "rem"]);
      case "duration":
        return quantity(value, "a duration", ["ms", "s"]);
      case "number":
        return String(number(value, "a number"));
      case "fontWeight": {
        const weight = typeof value === "string" ? fontWeights[value] : value;
        if (typeof weight !== "number" || weight < 1 || weight > 1000) {
          return fail(`${JSON.stringify(value)} is not a font weight`);
        }
        return String(weight);
      }
      case "fontFamily":
        return (Array.isArray(value) ? value : [value]).map(family).join(", ");
      case "cubicBezier": {
        if (!Array.isArray(value) || value.length !== 4) return fail("needs four numbers");
        const points = value.map((point) => number(point, "a cubic Bézier point"));
        if ([points[0], points[2]].some((x) => x === undefined || x < 0 || x > 1)) {
          return fail("the x values of a cubic Bézier must be from 0 to 1");
        }
        return `cubic-bezier(${points.join(", ")})`;
      }
      case "strokeStyle":
        // The object form (dash array and line cap) has no CSS equivalent.
        return typeof value === "string" && lineStyles.has(value)
          ? value
          : fail("only the named stroke styles can be written as CSS");
      case "border": {
        const { width, style, color: ink } = object(value, "a border");
        return `${css("dimension", width)} ${css("strokeStyle", style)} ${css("color", ink)}`;
      }
      case "transition": {
        const { duration, delay, timingFunction } = object(value, "a transition");
        const timing = css("cubicBezier", timingFunction);
        return `${css("duration", duration)} ${timing} ${css("duration", delay)}`;
      }
      case "shadow": {
        if (!item) return list(value, "shadow");
        const shadow = object(value, "a shadow");
        const lengths = ["offsetX", "offsetY", "blur", "spread"].map((key) =>
          css("dimension", shadow[key]),
        );
        const inset = shadow.inset === true ? "inset " : "";
        return `${inset}${lengths.join(" ")} ${css("color", shadow.color)}`;
      }
      case "gradient": {
        if (!item) return list(value, "gradient");
        const stop = object(value, "a gradient stop");
        const position = referenceTarget(stop.position)
          ? `calc(${css("number", stop.position)} * 100%)`
          : `${Math.min(1, Math.max(0, number(stop.position, "a stop's position"))) * 100}%`;
        return `${css("color", stop.color)} ${position}`;
      }
      case "typography":
        return fail("a typography token cannot be used inside another value");
    }
  };

  const color = (value: unknown): string => {
    const { colorSpace, components, alpha } = object(value, "a color");
    if (!Array.isArray(components) || components.length !== 3) {
      return fail("a color needs three components");
    }
    const numbers = components.map((component) =>
      component === "none" ? "none" : number(component, "a color component"),
    );
    const opacity = alpha === undefined ? 1 : number(alpha, "alpha");
    if (opacity < 0 || opacity > 1) return fail("alpha must be from 0 to 1");
    const body = numbers.join(" ") + (opacity === 1 ? "" : ` / ${opacity}`);
    if (typeof colorSpace === "string") {
      if (colorFunctions.has(colorSpace)) return `${colorSpace}(${body})`;
      if (predefinedSpaces.has(colorSpace)) return `color(${colorSpace} ${body})`;
    }
    return fail(`${JSON.stringify(colorSpace)} is not a color space`);
  };

  const family = (name: unknown): string => {
    if (typeof name !== "string" || name === "" || /["\\\n]/.test(name)) {
      return fail(`${JSON.stringify(name)} is not a font family`);
    }
    return genericFamilies.has(name) ? name : `"${name}"`;
  };

  if (token.bounce !== undefined) {
    css(token.type, token.value);
    return [["", springCurve(token.bounce)]];
  }
  if (token.type !== "typography") return [["", css(token.type, token.value)]];

  const target = referenceTarget(token.value);
  const members = target === undefined ? object(token.value, "a typography") : undefined;
  return Object.entries(typographyMembers).map(([suffix, [key, type]]) => [
    suffix,
    target === undefined ? css(type, members?.[key]) : refer(target, "typography", suffix),
  ]);
}
