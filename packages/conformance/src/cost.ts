import type { ComponentDefinition } from "@openlinkos/livery-spec";
import { components, type Moment, movements, partSelector } from "@openlinkos/livery-spec";

/**
 * What can change in every frame without the browser having to work out again where everything on
 * the page is. Whatever is not here makes it do that.
 */
const cheap = [
  /^(opacity|visibility|display|overlay|content-visibility|pointer-events|z-index)$/,
  /^(translate|scale|rotate|transform|transform-origin|perspective|offset(-.+)?)$/,
  /^(clip-path|filter|backdrop-filter|mask(-.+)?|box-shadow|text-shadow|mix-blend-mode)$/,
  /^(color|background(-.+)?|.*-color|accent-color|caret-color|border-image(-.+)?)$/,
  /^outline(-.+)?$/,
  /^border(-(start|end|top|bottom)-(start|end|left|right))?-radius$/,
  /^text-(decoration|underline-offset|emphasis)(-.+)?$/,
  /^(fill|stroke|stop|flood|lighting)(-(opacity|dasharray|dashoffset|color))?$/,
  /^(d|r|cx|cy|x|y|stroke-width)$/,
  /^(animation|transition)(-.+)?$/,
  /^(none|--.+)$/,
];
export const costly = (property: string) => !cheap.some((pattern) => pattern.test(property));

/** The words of a value that are not in brackets, for each of its entries. */
function entriesOf(value: string): string[][] {
  let flat = value;
  for (let before = ""; before !== flat; ) {
    before = flat;
    flat = flat.replaceAll(/[\w-]*\([^()]*\)/g, " ");
  }
  return flat.split(",").map((entry) => entry.trim().split(/\s+/).filter(Boolean));
}

const notNames =
  /^(-?[\d.]+m?s|ease(-in)?(-out)?|linear|step-(start|end)|allow-discrete|normal|!important)$/;

/** The properties that a rule lets move, however it says so. */
export function movesIn({ style }: CSSStyleRule): readonly string[] {
  // With a variable in it, the browser does not take the short form apart.
  const short =
    style.getPropertyValue("transition") || style.getPropertyValue("-webkit-transition");
  const long = style.getPropertyValue("transition-property");
  if (long) return long.split(",").map((name) => name.trim());
  if (!short) return [];
  return entriesOf(short).map((words) => words.find((word) => !notNames.test(word)) ?? "all");
}

/**
 * What a rule lets a part move that goes on to everything in the part. A registered property that
 * inherits is one: while it moves, all that stands in the part has another style in every frame.
 * One that jumps from value to value, or has only one, does that once.
 */
export function handedOn(
  rule: CSSStyleRule,
  inheriting: ReadonlySet<string>,
  frames: readonly CSSKeyframesRule[],
): readonly string[] {
  const { style } = rule;
  const text = style.getPropertyValue("animation");
  const names = style.getPropertyValue("animation-name").split(",");
  const timings = style.getPropertyValue("animation-timing-function");
  // A curve has commas of its own, so only one for all is read beside a list of names.
  const animations = text ? text.split(/,(?![^(]*\))/) : names.map((name) => `${name} ${timings}`);
  const running = animations.flatMap((animation) => {
    if (/\bstep(s\(|-start|-end)/.test(animation)) return [];
    const words = animation.split(/[\s,]+/);
    return frames
      .filter(({ name }) => words.includes(name))
      .flatMap(({ cssRules }) => {
        const set = [...cssRules].flatMap((frame) =>
          frame instanceof CSSKeyframeRule ? [frame] : [],
        );
        return [...inheriting].filter((name) => {
          const own = set.filter((frame) => frame.style.getPropertyValue(name));
          const at = own.flatMap(({ keyText }) => keyText.split(/,\s*/));
          const values = new Set(own.map((frame) => frame.style.getPropertyValue(name)));
          const isStill = values.size === 1 && at.includes("0%") && at.includes("100%");
          return own.length > 0 && !isStill;
        });
      });
  });
  return [...movesIn(rule).filter((name) => inheriting.has(name)), ...running];
}

const openers = Object.values(components).flatMap((definition: ComponentDefinition) => {
  const moves = (movements as Readonly<Record<string, Partial<Record<Moment, readonly string[]>>>>)[
    definition.name
  ];
  return (moves?.open ?? []).map((part) => partSelector(definition, part));
});

/** Whether a rule is for a part that opens to its height, or for what is drawn beside everything. */
export const heightsMayMove = (selector: string) =>
  /::(before|after|details-content)/.test(selector) ||
  openers.some((opener) => selector.includes(opener));
