import type { StyleFont, StyleManifest } from "@openlinkos/livery-spec";
import {
  type ComponentDefinition,
  constants,
  type Family,
  families,
  hyphenate,
  motionAttributes,
  motionVariables,
  partName,
  roleProperties,
  seriesRoles,
  statesOf,
  type TokenRole,
  type TokenRoleName,
  terminal,
  tokenRoleNames,
  tokenRoles,
  transitionAttributes,
  variableName,
} from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { contrast, difference, eyes, over, type Rgb } from "./color.ts";
import { costly, handedOn, heightsMayMove, movesIn } from "./cost.ts";
import { expectNone } from "./findings.ts";
import { manifestProblems } from "./manifest-problems.ts";
import { inEach } from "./mount.ts";
import { costlyBlur, farReaching, holdingParts, isAboutMuch } from "./reach.ts";
import { fontFaces, keyframes, type LayeredRule, registered, styleRules } from "./sheets.ts";
import type { Check, ConformanceTarget } from "./target.ts";

const roles = Object.entries(tokenRoles) as [TokenRoleName, TokenRole][];
/** The roles that every style has to give a value. Those of movement have one from the base. */
const asked = roles.filter(([, { optional }]) => !optional).map(([role]) => role);
const layerOf = (target: ConformanceTarget) => target.layer ?? "livery.style";

/** The value of a role on the document, with references followed. */
function tokenValue(role: TokenRoleName, member = ""): string {
  const property = `--lv-${role.replaceAll(".", "-")}${member}`;
  return getComputedStyle(document.documentElement).getPropertyValue(property).trim();
}

const elsewhere = Object.entries(terminal.parts.root.choices.palette).map(
  ([palette]) => palette as keyof typeof terminal.parts.root.choices.palette,
);
const terminalFonts = [
  "system",
  "legible",
  "narrow",
] as const satisfies readonly (keyof typeof terminal.parts.root.choices.font)[];
const terminalColours = tokenRoleNames.filter((role) => role.startsWith("color.terminal."));

/** Runs the callback with an element that has a choice of a person for terminals. */
function withChoice<Result>(
  choice: "palette" | "font",
  value: string,
  callback: (element: HTMLElement) => Result,
): Result {
  const element = document.createElement("div");
  element.setAttribute(`data-${choice}`, value);
  document.body.append(element);
  try {
    return callback(element);
  } finally {
    element.remove();
  }
}

/** The colours of a terminal with one of the palettes. */
function coloursWith(palette: string): ReadonlyMap<TokenRoleName, Rgb> {
  return withChoice("palette", palette, (element) => {
    const style = getComputedStyle(element);
    const value = (role: TokenRoleName) =>
      style.getPropertyValue(`--lv-${role.replaceAll(".", "-")}`).trim();
    const ground = over(value("color.terminal.background"), [0, 0, 0]);
    return new Map(terminalColours.map((role) => [role, over(value(role), ground)]));
  });
}

const familiesOf = (value: string) =>
  value.split(",").map((name) => name.trim().replaceAll('"', ""));

/** How wide a letter of a terminal is with one of the fonts, as a part of the size of the text. */
async function widthWith(font: string | undefined): Promise<number> {
  const measure = (element: HTMLElement) => {
    const text = element.appendChild(document.createElement("span"));
    text.textContent = "0".repeat(100);
    text.style.cssText =
      "font: 100px var(--lv-font-terminal); white-space: pre; position: absolute";
    return text;
  };
  const element = document.createElement("div");
  if (font) element.setAttribute("data-font", font);
  document.body.append(element);
  try {
    const text = measure(element);
    // It is laid out with what stands in for the font until its file is here.
    text.getBoundingClientRect();
    await document.fonts.ready;
    return text.getBoundingClientRect().width / 10_000;
  } finally {
    element.remove();
  }
}

/** A colour role as it is seen: translucent ones are laid over the panel, and that over the page. */
function seen(role: TokenRoleName): Rgb {
  const page = over(tokenValue("color.surface.page"), [255, 255, 255]);
  if (role === "color.surface.page") return page;
  const panel = over(tokenValue("color.surface.panel"), page);
  return role === "color.surface.panel" ? panel : over(tokenValue(role), panel);
}

/** CSS pixels or milliseconds. */
function amount(value: string): number {
  const number = Number.parseFloat(value);
  if (/\d(rem|s)$/.test(value) && !value.endsWith("ms")) {
    return number * (value.endsWith("rem") ? 16 : 1000);
  }
  return number;
}

const layersOf = (target: ConformanceTarget) =>
  layerOf(target) === "livery.tokens" ? ["livery.tokens", "livery.components"] : ["livery.style"];

/** The rules under test: those of the style, or of the base with its components. */
function rulesOf(target: ConformanceTarget): LayeredRule[] {
  const layers = layersOf(target);
  return styleRules().filter(({ layer }) => layers.includes(layer));
}

/** The requirements on a style as a whole. */
export function styleChecks(components: readonly ComponentDefinition[]): readonly Check[] {
  return [
    {
      id: "tokens/roles",
      requires:
        "gives every token role a value of its own, and leaves only those to the base that may be left out",
      async run(target) {
        const own = new Set(
          rulesOf(target)
            .filter(({ rule }) => rule.selectorText.includes(":root"))
            .flatMap(({ rule }) => [...rule.style]),
        );
        const missing = asked.flatMap(roleProperties).filter((name) => !own.has(name));
        expectNone(missing, `properties missing in ${layerOf(target)}`);
        await inEach("mode", async (mode) => {
          const style = getComputedStyle(document.documentElement);
          const empty = tokenRoleNames
            .flatMap(roleProperties)
            .filter((name) => style.getPropertyValue(name).trim() === "");
          expectNone(empty, `properties without a value in ${mode}`);
        });
      },
    },
    {
      id: "tokens/contrast",
      requires: "keeps the contrast that each colour role asks for, in light and dark",
      async run() {
        await inEach("mode", async (mode) => {
          const weak = roles.flatMap(([role, { contrast: rules = [] }]) =>
            rules.flatMap(({ against, min }) =>
              (against as readonly TokenRoleName[]).flatMap((other) => {
                const ground = seen(other);
                const found = contrast(over(tokenValue(role), ground), ground);
                return found < min ? [`${role} on ${other}: ${found}:1, needs ${min}:1`] : [];
              }),
            ),
          );
          expectNone(weak, mode);
        });
      },
    },
    {
      id: "tokens/palettes",
      requires:
        "has every palette that a person can choose for terminals, with its contrast, on the ground that its name says, and the same in light and dark",
      async run() {
        const found: Record<string, ReadonlyMap<TokenRoleName, Rgb>>[] = [];
        await inEach("mode", async (mode) => {
          const palettes = Object.fromEntries(
            elsewhere.map((palette) => [palette, coloursWith(palette)]),
          );
          found.push(palettes);
          const problems = elsewhere.flatMap((palette) => {
            const colours = palettes[palette] as ReadonlyMap<TokenRoleName, Rgb>;
            const between = (one: TokenRoleName, other: TokenRoleName) =>
              contrast(colours.get(one) ?? [0, 0, 0], colours.get(other) ?? [0, 0, 0]);
            return terminalColours.flatMap((role) =>
              ((tokenRoles[role] as TokenRole).contrast ?? []).flatMap(({ against, min }) =>
                (against as readonly TokenRoleName[]).flatMap((other) => {
                  // Whoever chooses it wants more than what is enough for most.
                  const needed = palette === "contrast" && min >= 4.5 ? Math.max(min, 7) : min;
                  const is = between(role, other);
                  return is < needed
                    ? [`${palette}, ${role} on ${other}: ${is}:1, needs ${needed}:1`]
                    : [];
                }),
              ),
            );
          });
          expectNone(problems, mode);
          const lightness = (palette: string, role: TokenRoleName) =>
            (palettes[palette]?.get(role) ?? []).reduce((sum, part) => sum + part, 0);
          const turned = elsewhere.filter((palette) => {
            const isLight =
              lightness(palette, "color.terminal.background") >
              lightness(palette, "color.terminal.foreground");
            return isLight !== palette.endsWith("light");
          });
          expectNone(turned, "palettes on a ground that their name does not say");
          const text = (palette: string) => {
            const colours = palettes[palette];
            return contrast(
              colours?.get("color.terminal.foreground") ?? [0, 0, 0],
              colours?.get("color.terminal.background") ?? [0, 0, 0],
            );
          };
          const order = [
            ["contrast", "dark"],
            ["contrast", "light"],
            ["dark", "soft-dark"],
            ["light", "soft-light"],
          ] as const;
          expectNone(
            order.flatMap(([more, less]) =>
              text(more) > text(less)
                ? []
                : [`${more} with ${text(more)}:1, ${less} with ${text(less)}:1`],
            ),
            "palettes that should have more contrast than another",
          );
        });
        const [light, dark] = found;
        const changed = elsewhere.filter(
          (palette) =>
            JSON.stringify([...(light?.[palette] ?? [])]) !==
            JSON.stringify([...(dark?.[palette] ?? [])]),
        );
        expectNone(changed, "palettes that follow the mode of the page");
      },
    },
    {
      id: "tokens/fonts",
      requires:
        "has every font that a person can choose for terminals: all with letters of one width, and `narrow` with more of them in a line",
      async run(target) {
        const value = (font: string) =>
          withChoice("font", font, (element) =>
            getComputedStyle(element).getPropertyValue("--lv-font-terminal").trim(),
          );
        const usual = tokenValue("font.terminal");
        const missing = terminalFonts.filter((font) => value(font) === usual || !value(font));
        expectNone(missing, "fonts that are the usual one");
        // The neutral base brings no files, and takes what a computer happens to have.
        if (layerOf(target) === "livery.tokens") return;
        const own = await widthWith(undefined);
        const narrow = await widthWith("narrow");
        expect(narrow, "width of a letter of `narrow`").toBeLessThan(own * 0.9);
      },
    },
    {
      id: "tokens/limits",
      requires: "keeps sizes, line heights and durations within the limits of each role",
      async run() {
        await inEach("density", async (density) => {
          const outside = roles.flatMap(([role, { type, min, max, minLineHeight }]) => {
            const value = tokenValue(role, type === "typography" ? "-font-size" : "");
            const found = amount(value);
            const height = Number(tokenValue(role, "-line-height"));
            return [
              min !== undefined && !(found >= min) ? `${role}: ${value}, at least ${min}` : "",
              max !== undefined && !(found <= max) ? `${role}: ${value}, at most ${max}` : "",
              minLineHeight !== undefined && !(height >= minLineHeight)
                ? `${role}: line height ${height}, at least ${minLineHeight}`
                : "",
            ].filter(Boolean);
          });
          expectNone(outside, density);
        });
      },
    },
    {
      id: "tokens/density",
      requires: "changes with the density only the roles that follow it",
      async run() {
        const fixed = roles.filter(([, { density }]) => !density).map(([role]) => role);
        const values: string[][] = [];
        const names = fixed.flatMap(roleProperties);
        await inEach("density", async () => {
          const style = getComputedStyle(document.documentElement);
          values.push(names.map((name) => style.getPropertyValue(name)));
        });
        const [normal, compact] = values;
        const changed = names.filter((_, index) => normal?.[index] !== compact?.[index]);
        expectNone(changed, "properties that change and should not");
      },
    },
    {
      id: "tokens/series",
      requires:
        "has chart series that can be told apart from the next one, also without red or green cones",
      async run() {
        await inEach("mode", async (mode) => {
          const alike = seriesRoles.slice(1).flatMap((role, index) => {
            const before = seriesRoles[index] ?? role;
            return Object.entries(eyes).flatMap(([name, eye]) => {
              const found = difference(seen(before), seen(role), eye);
              const needed = name === "all cones" ? 0.15 : 0.08;
              return found < needed
                ? [`${before} and ${role}, ${name}: ${found.toFixed(3)}, needs ${needed}`]
                : [];
            });
          });
          expectNone(alike, mode);
        });
      },
    },
    {
      id: "style/layers",
      requires: "puts every rule for a component into a layer, and none into another one's",
      async run() {
        const allowed = /^livery\.(reset|own|tokens|components|style|brand|project)$/;
        const outside = styleRules()
          .filter(({ layer, rule }) => rule.cssText.includes("--lv-") && !allowed.test(layer))
          .concat(
            styleRules().filter(
              ({ layer, rule }) =>
                /\[data-(livery|family)/.test(rule.selectorText) && !allowed.test(layer),
            ),
          )
          .map(({ layer, rule }) => `${rule.selectorText} in ${layer || "no layer"}`);
        expectNone(outside, "rules in the wrong place");
      },
    },
    {
      id: "style/selectors",
      requires:
        "selects only on parts, choices, states and families that the interface has, with their values, on what the style added itself, and not by a count that changes",
      async run(target) {
        // A style marks the elements that it adds with its own name.
        const own = `data-${(target.manifest as StyleManifest | undefined)?.name}`;
        const strange = rulesOf(target).flatMap(({ rule }) =>
          strangersIn(rule.selectorText, components, own).map(
            (what) => `${what} in ${rule.selectorText}`,
          ),
        );
        expectNone(strange, "names that the interface does not have");
        const counted = rulesOf(target).flatMap(({ rule }) =>
          countedIn(rule.selectorText, components),
        );
        expectNone(counted, "entries that are counted while only those in view are there");
      },
    },
    {
      id: "style/reach",
      requires:
        "asks with `:has()` only on behalf of the part itself where that can hold a page or a long list, and lets only one part with its name follow after `+` and `~`",
      async run(target) {
        const holding = holdingParts(components);
        const far = rulesOf(target).flatMap(({ rule }) => farReaching(rule, holding));
        expectNone(far, "selectors that make the browser look at the whole page for one new row");
      },
    },
    {
      id: "style/blur",
      requires:
        "blurs what is behind a part only where there is one of it, and by 32 pixels at most",
      async run(target) {
        const blurs = rulesOf(target).flatMap(({ rule }) => costlyBlur(rule, components));
        expectNone(blurs, "blurs that are drawn anew for every frame in many places, or far");
      },
    },
    {
      id: "style/values",
      requires:
        "takes every colour from a token that exists, loads nothing from elsewhere, changes with the window at the breakpoints only, and works from right to left",
      async run(target) {
        const variables = new Set(
          [motionVariables, ...components.map(({ variables = {} }) => variables)].flatMap((given) =>
            Object.keys(given).map((name) => variableName(name)),
          ),
        );
        expectNone(
          rulesOf(target).flatMap((rule) => badValues(rule, variables)),
          "values that break",
        );
        const remote = fontFaces()
          .map((face) => face.style.getPropertyValue("src"))
          .filter((source) => isRemote(source));
        expectNone(remote, "fonts from elsewhere");
      },
    },
    {
      id: "motion/cheap",
      requires:
        "moves only what the browser can move without laying out the page again for every frame",
      async run(target) {
        const rules = rulesOf(target).map(({ rule }) => rule);
        const lets = rules.flatMap((rule) =>
          heightsMayMove(rule.selectorText)
            ? []
            : movesIn(rule)
                .filter(costly)
                .map((name) => `${rule.selectorText}: ${name}`),
        );
        const layers = layersOf(target);
        const frames = keyframes().flatMap(({ layer, rule: { name, cssRules } }) => {
          if (!layers.includes(layer)) return [];
          const users = rules.filter(({ style }) =>
            style.cssText
              .match(/animation(-name)?:[^;]*/g)
              ?.some((text) => text.split(/[\s,;:]+/).includes(name)),
          );
          const mayGrow =
            users.length > 0 && users.every((rule) => heightsMayMove(rule.selectorText));
          return mayGrow
            ? []
            : [...cssRules]
                .flatMap((frame) => (frame instanceof CSSKeyframeRule ? [...frame.style] : []))
                .filter(costly)
                .map((property) => `@keyframes ${name}: ${property}`);
        });
        expectNone([...lets, ...frames], "movements that lay out the page for every frame");
      },
    },
    {
      id: "motion/inherited",
      requires:
        "moves a property that everything in a part inherits only on what is drawn beside it, or on a part that holds little",
      async run(target) {
        const inheriting = new Set(
          registered().flatMap(({ name, inherits, syntax }) =>
            inherits && syntax !== "*" ? [name] : [],
          ),
        );
        const holding = holdingParts(components);
        const layers = layersOf(target);
        const frames = keyframes()
          .filter(({ layer }) => layers.includes(layer))
          .map(({ rule }) => rule);
        const found = rulesOf(target).flatMap(({ rule }) =>
          isAboutMuch(rule.selectorText, holding)
            ? handedOn(rule, inheriting, frames).map((name) => `${rule.selectorText}: ${name}`)
            : [],
        );
        expectNone(found, "movements that give everything in a part another style in every frame");
      },
    },
    {
      id: "manifest/valid",
      requires: "has a manifest that follows the schema, with an icon for every name",
      async run(target) {
        if (layerOf(target) === "livery.tokens") return;
        expectNone(manifestProblems(target.manifest), "manifest.json");
      },
    },
    {
      id: "manifest/agrees",
      requires: "has a manifest that says the same as the style sheets: fonts and values",
      async run(target) {
        if (layerOf(target) === "livery.tokens") return;
        const manifest = target.manifest as StyleManifest;
        const written = manifest.values?.base ?? {};
        const missing = asked.flatMap(roleProperties).filter((name) => !written[name]);
        expectNone(missing, "values that the build did not write");
        const agree = (name: string, value: string, { family, cjk }: StyleFont) => {
          const families = familiesOf(value);
          expect(families[0], `first family of ${name}`).toBe(family);
          const without = cjk.filter((name) => !families.includes(name));
          expectNone(without, `families missing in ${name}`);
        };
        for (const face of ["sans", "mono"] as const) {
          agree(`font.${face}`, tokenValue(`font.${face}`), manifest.fonts[face]);
        }
        for (const font of ["legible", "narrow"] as const) {
          const value = withChoice("font", font, (element) =>
            getComputedStyle(element).getPropertyValue("--lv-font-terminal"),
          );
          agree(`font.terminal as ${font}`, value, manifest.fonts.terminal[font]);
        }
      },
    },
  ];
}

const isRemote = (value: string) =>
  [...value.matchAll(/url\("?([^")]+)/g)].some(
    ([, address = ""]) =>
      /^(https?:)?\/\//.test(address) && new URL(address, location.href).origin !== location.origin,
  );

/** What a rule contains that breaks in dark, under a policy, or from right to left. */
function badValues({ rule, conditions }: LayeredRule, variables: ReadonlySet<string>): string[] {
  const text = [...rule.style].length > 0 ? ownText(rule) : "";
  // The values of the tokens themselves are the one place for literal colours.
  const used = text.replaceAll(/--lv-[\w-]+:[^;]*;/g, "");
  const forced = conditions.some((condition) => condition.includes("forced-colors: active"));
  const reasons = {
    // One that is made `from` a token follows it.
    "a literal colour":
      /#[\da-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?!\s*from\s+(var\(|currentcolor))/i.test(
        used,
      ),
    "a named colour": namedColours(used).some((name) => !(forced && isOfSystem(name))),
    "an address elsewhere": isRemote(text),
    "a side that does not turn around":
      /(^|[;{]\s*)((margin|padding|border)-(left|right)[\w-]*|left|right|border-(top|bottom)-(left|right)-radius)\s*:/.test(
        used,
      ) || /(text-align|float|clear):\s*(left|right)/.test(used),
    "a movement that does not turn around":
      movesAside(used) && !/:dir\(|\[dir/.test(rule.selectorText),
  };
  const unknown = [...text.matchAll(/--lv-[\w-]+/g)]
    .filter(([name]) => !properties.has(name))
    .map(([name]) => `${name}, which is no token`)
    .concat(
      [...text.matchAll(/--livery-[\w-]+/g)]
        .filter(([name]) => !variables.has(name))
        .map(([name]) => `${name}, which no component gives`),
    );
  // A component can stand in anything, so a container may have any width.
  const lengths = conditions
    .filter((condition) => condition.startsWith("@media"))
    .flatMap((condition) => condition.match(/[\d.]+(px|rem|em)\b/g) ?? []);
  const strange = lengths
    .filter((length) => !breakpoints.includes(length))
    .map((length) => `a change at ${length}, which is no breakpoint`);
  return Object.entries(reasons)
    .filter(([, found]) => found)
    .map(([reason]) => reason)
    .concat(unknown, strange)
    .map((reason) => `${rule.selectorText}: ${reason}`);
}

/** The names of colours in the values of some declarations, also behind a private property. */
function namedColours(text: string): string[] {
  const words = text
    .replaceAll(/"[^"]*"|'[^']*'|url\([^)]*\)/g, "")
    // The names of properties, and of functions such as `tan()`.
    .replaceAll(/(^|[;{])\s*[\w-]+\s*:/g, "$1 ")
    .replaceAll(/--[\w-]+|[\w-]+\(/g, " ")
    .match(/(?<![\w-])[a-z]+(?![\w-])/gi);
  const general = /^(transparent|currentcolor|inherit|initial|unset|revert)$/i;
  return (words ?? []).filter((word) => !general.test(word) && CSS.supports("color", word));
}

/** Whether a name stands for a colour that the system or its reader has chosen. */
const isOfSystem = (name: string) => !webColours.has(name.toLowerCase());
const webColours = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue " +
    "blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk " +
    "crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki " +
    "darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue " +
    "dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite " +
    "gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki " +
    "lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen " +
    "lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen " +
    "magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen " +
    "mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream " +
    "mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid " +
    "palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum " +
    "powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown " +
    "seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen " +
    "steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen"
  ).split(" "),
);

/** Whether something is moved to the left or the right by a fixed amount. */
function movesAside(text: string): boolean {
  const zero = /^[+-]?0(\.0+)?[a-z%]*$/;
  const amounts = [
    ...text.matchAll(/(?:^|[;{])\s*translate:\s*([^\s;]+)/g),
    ...text.matchAll(/\btranslate(?:X|3d)?\(\s*([^,)]+)/g),
  ].map(([, amount = ""]) => amount.trim());
  // Half of itself to either side only puts something into the middle.
  return amounts.some((amount) => !zero.test(amount) && !/^(none|-?50%|var\()/.test(amount));
}

const properties = new Set([
  ...tokenRoleNames.flatMap(roleProperties),
  ...Object.keys(constants.layers).map((name) => `--lv-layer-${name}`),
]);
const breakpoints = Object.values(constants.breakpoints).map(({ value }): string => value);

/** The declarations of a rule without those of the rules nested in it. */
const ownText = (rule: CSSStyleRule) => rule.style.cssText;

const pageAttributes = ["data-mode", "data-density", "dir", "lang"];

/**
 * Entries of which only those in view are in the document, selected by their number. That number
 * changes while one scrolls, and the look of an entry with it.
 */
function countedIn(selector: string, components: readonly ComponentDefinition[]): string[] {
  return components.flatMap((definition) =>
    Object.entries(definition.parts).flatMap(([part, { many }]) => {
      const name = `[data-livery="${partName(definition, part)}"]`;
      const isCounted = selector
        .split(/[\s>+~,]+/)
        .some((piece) => piece.includes(name) && piece.includes(":nth-"));
      return many === "in view" && isCounted ? [`${selector}: use the state for it`] : [];
    }),
  );
}

/** The names in a selector that the interface does not have. */
function strangersIn(
  selector: string,
  components: readonly ComponentDefinition[],
  own: string,
): string[] {
  const parts = new Map<string, ComponentDefinition>();
  for (const definition of components) {
    for (const part of Object.keys(definition.parts)) {
      parts.set(partName(definition, part), definition);
    }
  }
  const strangers: string[] = [];
  const attributes = [...selector.matchAll(/\[([\w-]+)(?:([~|^$*]?=)"?([^"\]]*)"?)?[^\]]*\]/g)].map(
    ([, name = "", , value]) => ({ name, value }),
  );
  const named = attributes.flatMap(({ name, value }) =>
    name === "data-livery" && value !== undefined ? (parts.get(value) ?? []) : [],
  );
  const ofFamilies = attributes.flatMap(({ name, value = "" }): readonly string[] =>
    name === "data-family" && Object.hasOwn(families, value)
      ? families[value as Family].states
      : [],
  );
  for (const { name, value } of attributes) {
    if (name === own) continue;
    if (name === "data-livery") {
      if (value !== undefined && !parts.has(value)) strangers.push(`no part "${value}"`);
    } else if (name === "data-family") {
      if (value !== undefined && !Object.hasOwn(families, value)) {
        strangers.push(`no family "${value}"`);
      }
    } else if (
      !pageAttributes.includes(name) &&
      !(transitionAttributes as readonly string[]).includes(name) &&
      !(motionAttributes as readonly string[]).includes(name)
    ) {
      // A selector on a family is judged by what the family has, not by what any component has.
      const ofFamily = attributes.some((other) => other.name === "data-family");
      const among = named.length > 0 || ofFamily ? named : components;
      const known =
        among.some((definition) => shows(definition, name, value)) ||
        (value === undefined && ofFamilies.includes(name.replace("data-", "")));
      if (!known) {
        strangers.push(
          `no ${value === undefined ? "state" : "choice"} [${name}${value === undefined ? "" : `="${value}"`}]`,
        );
      }
    }
  }
  const rest = selector
    .replaceAll(/\[[^\]]*\]/g, "")
    // What stands in the brackets of these is a selector again. In those of others it is a word.
    .replaceAll(/:(is|where|not|has)\(/g, "(")
    .replaceAll(/::?[\w-]+(\([^()]*\))?/g, "");
  for (const [found] of rest.matchAll(/[.#]?[a-z][\w-]*/gi)) strangers.push(`"${found}"`);
  return strangers;
}

/** Whether a component can carry an attribute, and with this value. */
function shows(definition: ComponentDefinition, name: string, value: string | undefined): boolean {
  const key = name.replace("data-", "");
  const ofPart = value === undefined && statesOf(definition).some(([state]) => state === key);
  if (ofPart) return true;
  const inPart = Object.values(definition.parts).some(
    ({ family, choices = {} }) =>
      (value === undefined &&
        family &&
        (families[family].states as readonly string[]).includes(key)) ||
      Object.entries(choices).some(
        ([choice, words]) =>
          hyphenate(choice) === key && (value === undefined || Object.hasOwn(words, value)),
      ),
  );
  if (inPart) return true;
  return Object.entries(definition.props).some(([prop, type]) => {
    if (type.type === "enum" && hyphenate(prop) === key) {
      return value === undefined || Object.hasOwn(type.values, value);
    }
    if (type.type !== "items") return false;
    return Object.entries(type.fields).some(
      ([field, inner]) =>
        inner.type === "enum" &&
        hyphenate(field) === key &&
        (value === undefined || Object.hasOwn(inner.values, value)),
    );
  });
}
