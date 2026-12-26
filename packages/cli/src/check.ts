// Finds what a page may not do when every style has to fit it. Reads code, runs nothing.

import { iconMistake, iconsMeantBy } from "@openlinkos/livery-spec";
import {
  type JSXAttribute,
  type JSXOpeningElement,
  type Node,
  type ObjectExpression,
  Visitor,
} from "oxc-parser";
import { componentFor, componentsFor, controls } from "./elements.ts";
import { rewritten } from "./rewrite.ts";
import {
  type Edit,
  edited,
  importing,
  importsIn,
  nameOf,
  ourNames,
  parse,
  placesIn,
} from "./source.ts";

/** What `checkCode` looks for, and what to do about it. */
export const rules = {
  "no-class-name":
    "`className` ties a page to one look. Say what is meant with a prop, or use another component.",
  "no-style": "`style` ties a page to one look. The layout components have words for distances.",
  "use-component": "There is a component for this element, which every style knows.",
  "no-raw-html":
    "Code from elsewhere looks like nothing here, and can run. Use `Code` or `CodeBlock`.",
  "no-css": "A page has no style sheet of its own.",
  "no-dead-control": "Pressing it does nothing. Give it `onPress` or `href`, or leave it out.",
  "no-lost-answer":
    "What a person enters goes nowhere. Give it a `name` in a `Form`, or `onValueChange`.",
  "no-such-icon": "A style draws only the icons of the specification.",
  syntax: "The file cannot be read.",
} as const;
export type Rule = keyof typeof rules;

/** What takes the place of something, when there is no doubt that the page does the same with it. */
export interface Fix {
  readonly edits: readonly Edit[];
  /** The components that the file has to import for it. */
  readonly needs: readonly string[];
}

export interface Finding {
  readonly file: string;
  /** Counted from 1, as editors do. */
  readonly line: number;
  readonly column: number;
  readonly rule: Rule;
  /** What was found, and what to use instead. */
  readonly message: string;
  /** What stands there, such as `<div>` or `className`. */
  readonly what: string;
  /** The components that can take its place. The first one is the likeliest. */
  readonly use?: readonly string[];
  readonly fix?: Fix;
}

export interface CheckOptions {
  /** The file is a component of the project's own, which may have elements, classes and a sheet. */
  readonly own?: boolean;
}

const styleSheet = /\.(css|scss|sass|less)$/;
/** What a component of the project's own is made with, where the components of Livery are not enough. */
const allowedInOwn: ReadonlySet<Rule> = new Set([
  "no-class-name",
  "no-style",
  "use-component",
  "no-css",
]);

/** Their links are elements without a look, and `LiveryProvider` can call them for every address. */
const routers = new Set([
  "next/link",
  "react-router",
  "react-router-dom",
  "@tanstack/react-router",
  "wouter",
]);
const routed = (name: string) =>
  `${name} of the router: use Link with \`href\`, and NavList in a menu. Give \`navigate\` to \`LiveryProvider\`.`;

/** What gives a control something to do. One that is always `disabled` says why in its place. */
const doing = new Set(["onPress", "href", "submit", "disabled"]);
/** What makes something of an answer. One that is only shown has none. */
const listening = new Set(["name", "onValueChange", "onValueCommit", "readOnly", "disabled"]);
const acts = ({ properties }: ObjectExpression) =>
  properties.some(
    (property) =>
      property.type === "SpreadElement" ||
      (property.key.type === "Identifier" && doing.has(property.key.name)),
  );

/**
 * Checks the code of one file. The end of its name says what it is written in: `.tsx`, `.jsx`, `.ts`.
 * An element that no component covers, such as `p` or `iframe`, is no finding.
 */
export function checkCode(
  code: string,
  file: string,
  { own = false }: CheckOptions = {},
): readonly Finding[] {
  const findings: Finding[] = [];
  const placeOf = placesIn(code);
  const report = (
    offset: number,
    rule: Rule,
    what: string,
    { says = `${what}:`, ...more }: Pick<Finding, "use" | "fix"> & { readonly says?: string } = {},
  ) => {
    if (own && allowedInOwn.has(rule)) return;
    const message = `${says} ${rules[rule]}`;
    findings.push({ file, ...placeOf(offset), rule, message, what, ...more });
  };

  if (styleSheet.test(file)) {
    report(0, "no-css", "A style sheet");
    return findings;
  }

  const { program, errors } = parse(file, code);
  const [broken] = errors;
  if (broken) {
    report(broken.labels[0]?.start ?? 0, "syntax", "syntax", { says: broken.message });
    return findings;
  }

  /** Names that come from elsewhere, such as a `Button` of the project itself. */
  const foreign = new Set<string>();
  const isOurs = (from: string) => from.startsWith("@openlinkos/livery");
  const imports = importsIn(program);
  const usesLivery = imports.some(({ source }) => isOurs(source.value));
  // The one file that names the style also loads what the project puts in the place of its tokens.
  const loadsBase = imports.some(({ source }) => source.value === "@openlinkos/livery/base.css");
  for (const { source, specifiers } of imports) {
    const ours = isOurs(source.value);
    if (!ours) for (const { local } of specifiers) foreign.add(local.name);
    const isBrand = loadsBase && /^\.\.?\/(?:.*\/)?brand\.css$/.test(source.value);
    if (routers.has(source.value)) {
      for (const one of specifiers) {
        const name = one.type === "ImportDefaultSpecifier" ? "Link" : one.local.name;
        if (!/^(Nav)?Link$/.test(name)) continue;
        report(one.start, "use-component", name, { says: routed(name), use: ["Link", "NavList"] });
      }
    }
    if (styleSheet.test(source.value) && !ours && !isBrand) {
      report(source.start, "no-css", `“${source.value}”`);
    }
  }
  const ours = ourNames(program);

  /** Where the triggers stand: a menu or a dialog gives them something to do. */
  const triggers: Node[] = [];
  const useful = (node: JSXOpeningElement) => {
    const { start, attributes } = node;
    const name = nameOf(node);
    if (name === undefined || foreign.has(name)) return;
    if (name === "Menu") {
      for (const { value } of attributes.filter((one) => one.type === "JSXAttribute")) {
        if (value?.type !== "JSXExpressionContainer") continue;
        if (value.expression.type !== "ArrayExpression") continue;
        for (const entry of value.expression.elements) {
          if (entry?.type === "ObjectExpression" && !acts(entry)) {
            report(entry.start, "no-dead-control", "An entry of a `Menu`");
          }
        }
      }
    }
    const has = (names: ReadonlySet<string>) =>
      attributes.some(
        (one) =>
          one.type === "JSXSpreadAttribute" ||
          (one.name.type === "JSXIdentifier" && names.has(one.name.name)),
      );
    if (controls.has(name) && !has(listening)) report(start, "no-lost-answer", `<${name}>`);
    if (name !== "Button" && name !== "IconButton") return;
    if (triggers.some((one) => one.start < start && start < one.end)) return;
    if (!has(doing)) report(start, "no-dead-control", `<${name}>`);
  };
  const icon = (value: Node | null | undefined) => {
    if (!usesLivery || value?.type !== "Literal" || typeof value.value !== "string") return;
    const says = iconMistake(value.value);
    if (!says) return;
    const [meant, other] = iconsMeantBy(value.value);
    const quote = code[value.start] ?? '"';
    const edits = [{ start: value.start, end: value.end, text: `${quote}${meant}${quote}` }];
    const certain = meant !== undefined && other === undefined;
    report(value.start, "no-such-icon", `“${value.value}”`, {
      says,
      ...(certain && { fix: { edits, needs: [] } }),
    });
  };
  /** Where the one component gets its style that has a prop with this name: the package, not a look. */
  const chosen = new Set<number>();
  /** The attributes of a component of Livery. It takes no look, so they do nothing there. */
  const idle = new Set<number>();
  const attribute = (node: JSXAttribute) => {
    const { name } = node.name;
    // With the space before it.
    const start = node.start - (/\s*$/.exec(code.slice(0, node.start))?.[0].length ?? 0);
    const gone = idle.has(node.start) && {
      fix: { edits: [{ start, end: node.end, text: "" }], needs: [] },
    };
    if (name === "icon") icon(node.value);
    if (name === "trigger") triggers.push(node);
    if (name === "className" || name === "class") {
      report(node.start, "no-class-name", `${name}`, gone || {});
    }
    if (name === "style" && !chosen.has(node.start)) {
      report(node.start, "no-style", "style", gone || {});
    }
    if (name === "dangerouslySetInnerHTML") report(node.start, "no-raw-html", `${name}`);
  };
  new Visitor({
    JSXElement(node) {
      const { openingElement } = node;
      const element = nameOf(openingElement);
      // A small letter is an element. `<motion.div>` and `<Row>` come from somewhere.
      if (element === undefined || !/^[a-z]/.test(element)) return;
      const use = componentFor(openingElement) ?? componentsFor[element];
      if (!use || !Object.hasOwn(componentsFor, element)) return;
      const fix = rewritten(node, code, (name) => !foreign.has(name) && !declared(code, name));
      report(openingElement.name.start, "use-component", `<${element}>`, {
        says: `<${element}>: use ${use.join(", ")}.`,
        use,
        ...(fix && { fix }),
      });
    },
    JSXOpeningElement(node) {
      useful(node);
      const name = nameOf(node);
      if (name === "LiveryProvider") {
        for (const { start } of node.attributes) chosen.add(start);
      } else if (name !== undefined && ours.has(name)) {
        for (const { start } of node.attributes) idle.add(start);
      }
      if (name !== "Icon" || foreign.has("Icon")) return;
      for (const one of node.attributes) {
        if (one.type === "JSXAttribute" && one.name.name === "name") icon(one.value);
      }
    },
    Property({ key, value }) {
      if (key.type === "Identifier" && key.name === "icon") icon(value);
    },
    JSXAttribute: attribute,
    CallExpression({ callee, arguments: [first] }) {
      const name =
        callee.type === "MemberExpression" && !callee.computed ? callee.property : callee;
      if (name.type !== "Identifier" || name.name !== "createElement") return;
      if (first?.type !== "Literal" || typeof first.value !== "string") return;
      if (!Object.hasOwn(componentsFor, first.value)) return;
      const use = componentsFor[first.value] ?? [];
      const says = `<${first.value}>: use ${use.join(", ")}.`;
      report(first.start, "use-component", `<${first.value}>`, { says, use });
    },
  }).visit(program);
  return findings.sort((a, b) => a.line - b.line || a.column - b.column);
}

/** Whether the file has something of its own with this name. */
const declared = (code: string, name: string) =>
  new RegExp(`\\b(?:function|const|let|var|class|enum|type|interface)\\s+${name}\\b`).test(code);

/** The code with everything replaced for which there is no doubt. */
export function fixCode(code: string, file: string, options: CheckOptions = {}): string {
  const fixes = checkCode(code, file, options).flatMap(({ fix }) => fix ?? []);
  if (fixes.length === 0) return code;
  const { program } = parse(file, code);
  const names = fixes.flatMap(({ needs }) => needs);
  return edited(code, [...fixes.flatMap(({ edits }) => edits), ...importing(program, code, names)]);
}
