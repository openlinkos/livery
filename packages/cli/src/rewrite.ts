// The few elements that are a component word for word. Whatever could lose a meaning on the way, such
// as a class that says that the button is dangerous, is left to somebody who knows.
import type { JSXElement } from "oxc-parser";
import type { Fix } from "./check.ts";
import { attributeOf, type Edit, wordOf } from "./source.ts";

/** Which attributes an element may have, and what becomes of them. `undefined`: not without a doubt. */
type Rewrite = (node: JSXElement, code: string) => readonly Edit[] | undefined;

const textOf = (code: string, { start, end }: { start: number; end: number }) =>
  code.slice(start, end);

/** Each attribute has to be known. A spread could bring anything. */
function attributesOf(
  { openingElement: { attributes } }: JSXElement,
  known: Readonly<Record<string, (attribute: Attribute) => string | undefined>>,
): readonly Edit[] | undefined {
  const edits: Edit[] = [];
  for (const attribute of attributes) {
    if (attribute.type !== "JSXAttribute" || attribute.name.type !== "JSXIdentifier") {
      return undefined;
    }
    const text = known[attribute.name.name]?.(attribute);
    if (text === undefined) return undefined;
    // What goes takes the space before it along.
    const start = text === "" ? attribute.start - 1 : attribute.start;
    edits.push({ start, end: attribute.end, text });
  }
  return edits;
}
type Attribute = NonNullable<ReturnType<typeof attributeOf>>;

const rewrites: Readonly<Record<string, readonly [component: string, rewrite: Rewrite]>> = {
  a: [
    "Link",
    (node, code) => {
      const same = (attribute: Attribute) => textOf(code, attribute);
      const { attributes } = node.openingElement;
      if (!attributeOf(attributes, "href")?.value) return undefined;
      return attributesOf(node, {
        href: same,
        key: same,
        target: (attribute) => (wordOf(attribute) === "_blank" ? "external" : undefined),
        rel: () => (attributeOf(attributes, "target") ? "" : undefined),
      });
    },
  ],
  button: [
    "Button",
    (node, code) => {
      const same = (attribute: Attribute) => textOf(code, attribute);
      const { attributes } = node.openingElement;
      const type = wordOf(attributeOf(attributes, "type"));
      // Without a type it sends the form that it stands in, and here nobody knows whether it does.
      if (type !== "button" && type !== "submit") return undefined;
      const press = attributeOf(attributes, "onClick");
      if (type === "button" && !press) return undefined;
      return attributesOf(node, {
        key: same,
        disabled: same,
        type: () => (type === "submit" ? "submit" : ""),
        onClick: (attribute) => {
          const { value } = attribute;
          if (value?.type !== "JSXExpressionContainer") return undefined;
          const { expression } = value;
          // `onPress` gives no event, so a handler that could want one is not the same.
          const wantsNone =
            expression.type === "ArrowFunctionExpression" && expression.params.length === 0;
          return wantsNone ? `onPress=${textOf(code, value)}` : undefined;
        },
      });
    },
  ],
  code: [
    "Code",
    (node, code) => {
      const [only, other] = node.children;
      const plain = only?.type === "JSXText" && !other && !/[\n&]/.test(only.value);
      return plain
        ? attributesOf(node, { key: (attribute) => textOf(code, attribute) })
        : undefined;
    },
  ],
};

/** The component that says the same as an element, when all of it can be said. */
export function rewritten(
  node: JSXElement,
  code: string,
  isFree: (name: string) => boolean,
): Fix | undefined {
  const { openingElement, closingElement, children } = node;
  const element = openingElement.name.type === "JSXIdentifier" ? openingElement.name.name : "";
  if (!Object.hasOwn(rewrites, element) || !closingElement) return undefined;
  const [component, rewrite] = rewrites[element] ?? ["", () => undefined];
  // Words and values only: a picture or a badge in a button needs somebody to look.
  const words = children.every(
    ({ type }) => type === "JSXText" || type === "JSXExpressionContainer",
  );
  const says = children.some((child) => child.type !== "JSXText" || child.value.trim() !== "");
  if (!words || !says || !isFree(component)) return undefined;
  const edits = rewrite(node, code);
  if (!edits) return undefined;
  const { name } = openingElement;
  return {
    edits: [
      { start: name.start, end: name.end, text: component },
      ...edits,
      { start: closingElement.name.start, end: closingElement.name.end, text: component },
    ],
    needs: [component],
  };
}
