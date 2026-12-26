import {
  type CatalogueEntry,
  type ComponentDefinition,
  catalogue,
  partName,
} from "@openlinkos/livery-spec";

// A browser finds what a change can concern by the names of attributes, and all parts have the same
// one, `data-livery`. So a selector that says something about others than the part itself makes it
// look at all of them again, whatever value it asks for. In a frame, on a page and around a long
// table that is the whole window, in every frame in which a person scrolls.

/** One compound of a selector, with the sign before it. */
interface Step {
  readonly sign: "" | " " | ">" | "+" | "~";
  readonly compound: string;
}

/** Where brackets and strings end, for whoever goes through a selector letter by letter. */
function* atTop(text: string): Generator<readonly [letter: string, isOutside: boolean]> {
  let depth = 0;
  let quote = "";
  for (const letter of text) {
    if (quote) {
      if (letter === quote) quote = "";
      yield [letter, false];
      continue;
    }
    if (letter === '"' || letter === "'") quote = letter;
    if (letter === ")" || letter === "]") depth--;
    yield [letter, depth === 0 && !quote && !/[()[\]]/.test(letter)];
    if (letter === "(" || letter === "[") depth++;
  }
}

/** The selectors of a list, without those of a list inside brackets. */
function listOf(text: string): string[] {
  const found = [""];
  for (const [letter, isOutside] of atTop(text)) {
    if (isOutside && letter === ",") found.push("");
    else found.push(`${found.pop()}${letter}`);
  }
  return found.map((one) => one.trim()).filter(Boolean);
}

function stepsOf(selector: string): Step[] {
  const steps: Step[] = [];
  let sign: Step["sign"] = "";
  let compound = "";
  for (const [letter, isOutside] of atTop(selector.trim())) {
    if (!isOutside || !/[\s>+~]/.test(letter)) {
      compound += letter;
      continue;
    }
    if (compound) steps.push({ sign, compound });
    if (compound) sign = " ";
    compound = "";
    if (letter === ">" || letter === "+" || letter === "~") sign = letter;
  }
  return compound ? [...steps, { sign, compound }] : steps;
}

/** What stands in the brackets of some functions of a compound, and the compound without them. */
function open(compound: string, functions: RegExp): { inside: string[]; without: string } {
  const inside: string[] = [];
  let without = compound;
  for (let match = functions.exec(without); match; match = functions.exec(without)) {
    let depth = 1;
    let end = match.index + match[0].length;
    while (end < without.length && depth > 0) {
      if (without[end] === "(") depth++;
      if (without[end] === ")") depth--;
      end++;
    }
    inside.push(...listOf(without.slice(match.index + match[0].length, end - 1)));
    without = without.slice(0, match.index) + without.slice(end);
  }
  return { inside, without };
}

/** The parts and families that a compound is about, and not those that it asks for or leaves out. */
const namesIn = (compound: string): string[] =>
  [...open(compound, /:(?:has|not)\(/).without.matchAll(/data-(?:livery|family)="?([\w.-]+)/g)].map(
    ([, name = ""]) => name,
  );

const goesDown = ({ sign }: Step) => sign === " " || sign === ">";

function problemsOf(steps: readonly Step[], holding: ReadonlySet<string>): string[] {
  return steps.flatMap(({ sign, compound }, index) => {
    const after = steps.slice(index + 1);
    const names = namesIn(compound);
    const problems: string[] = [];
    // The colours of marked text go on from parent to child.
    if (/^(\*|:root)?::selection/.test(compound) && index === 0) {
      problems.push(`"${compound}" also holds for the root, from where it goes on to everything`);
    }
    const holdsMuch = names.length === 0 || names.some((name) => holding.has(name));
    if (compound.includes(":has(") && holdsMuch && after.some(goesDown)) {
      problems.push(`"${compound}" is asked what is in it on behalf of something below it`);
    }
    if (sign === "+" || sign === "~") {
      if (names.length === 0) problems.push(`"${compound}" after "${sign}" has no name`);
      if (after.some(goesDown)) problems.push(`"${sign} ${compound}" stands above something else`);
    }
    // What stands in `:not()` goes on where the compound goes on.
    const inner = open(compound, /:(?:is|where|not)\(/).inside.map(stepsOf);
    const further = inner
      .filter((own) => own.length > 1)
      .flatMap((own) => problemsOf([...own, ...after], holding));
    return [...problems, ...further];
  });
}

/** The whole selectors of a rule, with those of the rules that it is nested in. */
function selectorsOf(rule: CSSStyleRule): string[] {
  let outer = rule.parentRule;
  while (outer && !(outer instanceof CSSStyleRule)) outer = outer.parentRule;
  const own = listOf(rule.selectorText);
  if (!outer) return own;
  return selectorsOf(outer).flatMap((around) =>
    own.map((one) => (one.includes("&") ? one.replaceAll("&", around) : `${around} ${one}`)),
  );
}

/** What a rule says about others than its own part, where that makes the browser look at many. */
export function farReaching(rule: CSSStyleRule, holding: ReadonlySet<string>): string[] {
  const found = selectorsOf(rule).flatMap((selector) =>
    problemsOf(stepsOf(selector), holding).map((problem) => `${problem}, in ${selector}`),
  );
  return [...new Set(found)];
}

/** Whether a selector is about something with much in it, and not about what is drawn beside it. */
export const isAboutMuch = (selector: string, holding: ReadonlySet<string>): boolean =>
  listOf(selector).some((one) => {
    const last = stepsOf(one).at(-1)?.compound ?? "";
    if (last.includes("::")) return false;
    const names = namesIn(last);
    return names.length === 0 || names.some((name) => holding.has(name));
  });

/** The parts in which a whole page can stand, or a list of which only what is in view is drawn. */
export function holdingParts(components: readonly ComponentDefinition[]): ReadonlySet<string> {
  const groupOf = (name: string) =>
    (catalogue as Readonly<Record<string, CatalogueEntry>>)[name]?.group;
  return new Set(
    components.flatMap((definition) => {
      const parts = Object.entries(definition.parts);
      const around = (part: string) => definition.parts[part]?.in ?? "root";
      const containers = new Set(parts.map(([part]) => around(part)));
      // A button, a link and a field hold words, or one control.
      const takesAll =
        definition.props.children?.type === "node" && groupOf(definition.name) !== "foundation";
      const holding = takesAll
        ? parts.map(([part]) => part).filter((part) => part === "root" || !containers.has(part))
        : [];
      for (const [part, { many }] of parts) {
        if (many !== "in view") continue;
        let one = part;
        while (one !== "root" && one !== "document") {
          one = around(one);
          holding.push(one);
        }
      }
      return holding.map((part) => partName(definition, part));
    }),
  );
}

/** Where a rule blurs what is behind something of which there can be many, or blurs it far. */
export function costlyBlur(
  { selectorText, style }: CSSStyleRule,
  components: readonly ComponentDefinition[],
): string[] {
  const value =
    style.getPropertyValue("backdrop-filter") || style.getPropertyValue("-webkit-backdrop-filter");
  const [, radius] = /blur\(\s*([\d.]+)px/.exec(value) ?? [];
  if (!value || value === "none") return [];
  const ofFamily = new Map<string, boolean[]>();
  const many = new Set<string>();
  for (const definition of components) {
    for (const [part, { many: isMany, family }] of Object.entries(definition.parts)) {
      if (isMany) many.add(partName(definition, part));
      if (family) ofFamily.set(family, [...(ofFamily.get(family) ?? []), Boolean(isMany)]);
    }
  }
  for (const [family, each] of ofFamily) if (each.every(Boolean)) many.add(family);
  const repeated = listOf(selectorText)
    .flatMap((one) => namesIn(stepsOf(one).at(-1)?.compound ?? ""))
    .filter((name) => many.has(name));
  return [
    ...repeated.map((name) => `${selectorText}: there can be many "${name}"`),
    ...(Number(radius) > farthest ? [`${selectorText}: ${radius}px, at most ${farthest}px`] : []),
  ];
}
/** The browser reads this many pixels to every side of each one that it draws. */
const farthest = 32;
