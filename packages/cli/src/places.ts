// Finds where a project uses a component, a prop, a word, a part, a state, a token role or an icon,
// and how each place is written with another name.
import type { Expression, JSXAttribute, JSXOpeningElement, ObjectExpression } from "oxc-parser";
import type { Kind } from "./declared.ts";
import { type Edit, importsIn, ourNames, ourPackage, parse } from "./source.ts";
import { kebab } from "./undeclared.ts";

export interface Place {
  readonly start: number;
  /** Writes the other name there. Without it, somebody has to look. */
  readonly write?: (to: string) => readonly Edit[];
  /** Why nobody can be sure. */
  readonly why?: string;
}

export interface Sought {
  readonly kind: Kind;
  readonly in?: string | undefined;
  readonly name: string;
}

interface Node {
  readonly type: string;
  readonly start: number;
  readonly end: number;
}

interface Objects {
  readonly objects: ObjectExpression[];
  /** Where something comes from elsewhere. */
  readonly open: Node[];
}

/** Goes through a whole tree, and tells each node with the one around it and its place there. */
function walk(
  node: Node,
  visit: (node: Node, parent: Node | undefined, key: string) => void,
  parent?: Node,
  key = "",
): void {
  visit(node, parent, key);
  for (const [name, value] of Object.entries(node)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      if (typeof child?.type === "string") walk(child, visit, node, name);
    }
  }
}

const replaced = ({ start, end }: Node, write: (to: string) => string) => ({
  start,
  write: (to: string) => [{ start, end, text: write(to) }],
});

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Everything in a file of code. Made once for a file, however much is sought in it. */
export function codeReader(file: string, code: string): (sought: Sought) => readonly Place[] {
  const { program, errors } = parse(file, code);
  if (errors.length > 0) return () => [];
  const ours = ourNames(program);
  const spaces = importsIn(program)
    .filter(({ source }) => source.value === ourPackage)
    .flatMap(({ specifiers }) => specifiers)
    .filter(({ type }) => type === "ImportNamespaceSpecifier")
    .map(({ local }) => local.name);
  const importedAs = (name: string | undefined) => name !== undefined && ours.get(name);

  /** The attributes of every element of a component, and the first argument of every call. */
  const elements: { name: string; node: JSXOpeningElement }[] = [];
  const calls: { name: string; given: ObjectExpression }[] = [];
  const names: { node: Node; parent: Node | undefined; key: string; name: string }[] = [];
  const icons: Expression[] = [];
  /** Constants that are written out, to follow `columns={columns}`. */
  const constants = new Map<string, Expression>();
  const seen = new Map<string, number>();

  walk(program, (node, parent, key) => {
    const { type } = node;
    if (type === "Identifier" || type === "JSXIdentifier") {
      const { name } = node as unknown as { name: string };
      names.push({ node, parent, key, name });
      seen.set(name, (seen.get(name) ?? 0) + 1);
    }
    if (type === "JSXOpeningElement") {
      const element = node as unknown as JSXOpeningElement;
      const name = element.name.type === "JSXIdentifier" && importedAs(element.name.name);
      if (name) elements.push({ name, node: element });
    }
    if (type === "CallExpression") {
      const { callee, arguments: given } = node as unknown as {
        callee: { type: string; name: string };
        arguments: Expression[];
      };
      const name = callee.type === "Identifier" && importedAs(callee.name);
      const [first] = given;
      if (name && first?.type === "ObjectExpression") calls.push({ name, given: first });
    }
    if (type === "VariableDeclarator") {
      const { id, init } = node as unknown as {
        id: { type: string; name: string };
        init?: Expression;
      };
      if (id.type === "Identifier" && init) constants.set(id.name, init);
    }
    if (type === "Property") {
      const { key, value } = node as unknown as { key: { name?: string }; value: Expression };
      if (key.name === "icon") icons.push(value);
    }
    if (type === "JSXAttribute") {
      const { name, value } = node as unknown as JSXAttribute;
      const element = (parent as unknown as JSXOpeningElement | undefined)?.name;
      const isIcon =
        element?.type === "JSXIdentifier" &&
        importedAs(element.name) === "Icon" &&
        name.name === "name";
      const given = value && (value.type === "JSXExpressionContainer" ? value.expression : value);
      if (given && (name.name === "icon" || isIcon)) icons.push(given as Expression);
    }
  });

  /** Without what TypeScript adds, and through a constant that is used here only. */
  const plain = (node: Expression): Expression => {
    if (node.type === "ParenthesizedExpression" || node.type === "TSAsExpression") {
      return plain(node.expression);
    }
    if (node.type === "TSSatisfiesExpression") return plain(node.expression);
    if (node.type === "Identifier" && seen.get(node.name) === 2) {
      const known = constants.get(node.name);
      if (known) return plain(known);
    }
    const [first] = node.type === "CallExpression" ? node.arguments : [];
    // `useMemo(() => […], [])` is the list in it.
    if (first?.type === "ArrowFunctionExpression" && first.body.type !== "BlockStatement") {
      const { callee } = node as { callee?: { name?: string; property?: { name?: string } } };
      if ((callee?.name ?? callee?.property?.name) === "useMemo")
        return plain(first.body as Expression);
    }
    return node;
  };

  /** The words that an expression can be, and whether it can be something else. */
  const wordsOf = (node: Expression): { words: Node[]; open: boolean } => {
    const inside = plain(node);
    if (inside.type === "ConditionalExpression" || inside.type === "LogicalExpression") {
      const sides =
        inside.type === "ConditionalExpression"
          ? [inside.consequent, inside.alternate]
          : [inside.left, inside.right];
      const found = sides.map(wordsOf);
      return { words: found.flatMap(({ words }) => words), open: found.some(({ open }) => open) };
    }
    if (inside.type === "Literal") return { words: [inside], open: false };
    return { words: [], open: !(inside.type === "Identifier" && inside.name === "undefined") };
  };
  const inWords = (node: Expression, name: string, what: string): readonly Place[] => {
    const { words, open } = wordsOf(node);
    const found = words
      .filter((word) => (word as unknown as { value: unknown }).value === name)
      .map((word) => {
        const quote = code[word.start] ?? '"';
        return replaced(word, (to) => `${quote}${to}${quote}`);
      });
    // Only when the word stands somewhere else in the file it can come from there.
    const elsewhere = new RegExp(`(["'\`])${escaped(name)}\\1`).test(code);
    const why = `${what} is computed here, and may be "${name}"`;
    return open && elsewhere && found.length === 0 ? [{ start: node.start, why }] : found;
  };

  /** The objects that lie at the end of a way such as `columns` or `items.options`. */
  const objectsAt = (node: Expression, way: readonly string[]): Objects => {
    const inside = plain(node);
    if (inside.type === "ArrayExpression") {
      const all: Objects = { objects: [], open: [] };
      for (const one of inside.elements) {
        if (!one) continue;
        if (one.type === "SpreadElement") {
          all.open.push(one);
          continue;
        }
        const { objects, open } = objectsAt(one, way);
        all.objects.push(...objects);
        all.open.push(...open);
      }
      return all;
    }
    if (inside.type !== "ObjectExpression") return { objects: [], open: [node as Node] };
    const [next, ...rest] = way;
    if (next === undefined) return { objects: [inside], open: [] };
    const value = propertyOf(inside, next)?.value;
    return value ? objectsAt(value, rest) : { objects: [], open: [] };
  };

  /** What is given to a component or a function at a way, as attributes or as objects. */
  const givenAt = (component: string, way: readonly string[]) => {
    const [first, ...rest] = way;
    const found: { attributes: JSXAttribute[]; objects: ObjectExpression[]; open: Node[] } = {
      attributes: [],
      objects: [],
      open: [],
    };
    const add = ({ objects, open }: Objects) => {
      found.objects.push(...objects);
      found.open.push(...open);
    };
    for (const { node } of elements.filter(({ name }) => name === component)) {
      for (const one of node.attributes) {
        if (one.type === "JSXSpreadAttribute") {
          if (first === undefined) found.open.push(one);
          continue;
        }
        if (first === undefined) found.attributes.push(one);
        else if (one.name.name === first && one.value?.type === "JSXExpressionContainer") {
          add(objectsAt(one.value.expression as Expression, rest));
        }
      }
    }
    for (const { given } of calls.filter(({ name }) => name === component)) {
      add(objectsAt(given, way));
    }
    return found;
  };

  const props = (component: string, way: readonly string[], name: string): readonly Place[] => {
    const { attributes, objects, open } = givenAt(component, way);
    const asKey = new RegExp(`\\b${escaped(name)}\\b\\s*[?]?[:=,}]`);
    return [
      ...attributes
        .filter((one) => one.name.name === name)
        .map((one) => replaced(one.name, (to) => to)),
      ...objects.flatMap((object) => {
        const property = propertyOf(object, name);
        if (!property) return [];
        const { shorthand, key } = property;
        return [replaced(key, (to) => (shorthand ? `${to}: ${name}` : to))];
      }),
      ...open
        .filter((one) => asKey.test(code.slice(0, one.start) + code.slice(one.end)))
        .map(({ start }) => ({ start, why: `what comes from elsewhere here may have "${name}"` })),
    ];
  };

  const values = (component: string, way: readonly string[], name: string): readonly Place[] => {
    const prop = way.at(-1) ?? "";
    const { attributes, objects, open } = givenAt(component, way.slice(0, -1));
    const word = new RegExp(`(["'\`])${escaped(name)}\\1`);
    return [
      ...attributes.flatMap((one) => {
        if (one.name.name !== prop || !one.value) return [];
        const { value } = one;
        const given = value.type === "JSXExpressionContainer" ? value.expression : value;
        return inWords(given as Expression, name, prop);
      }),
      ...objects.flatMap((object) => {
        const value = propertyOf(object, prop)?.value;
        return value ? inWords(value, name, prop) : [];
      }),
      ...open
        .filter(() => word.test(code))
        .map(({ start }) => ({ start, why: `what comes from elsewhere here may say "${name}"` })),
    ];
  };

  /** A name that is imported: the import, and every place where it stands for that. */
  const exported = (name: string): readonly Place[] => {
    const found: Place[] = [];
    for (const { node, parent, key, name: here } of names) {
      const isMember =
        parent?.type === "MemberExpression" || parent?.type === "JSXMemberExpression";
      if (isMember && key === "property" && here === name) {
        const { object } = parent as unknown as { object: { name?: string } };
        if (object.name && spaces.includes(object.name)) found.push(replaced(node, (to) => to));
      }
    }
    const [local] = [...ours].find(([, imported]) => imported === name) ?? [];
    walk(program, (node) => {
      if (node.type !== "ExportNamedDeclaration") return;
      const { source, specifiers } = node as unknown as {
        source?: { value: string };
        specifiers: { local: Node & { name?: string }; exported: Node }[];
      };
      if (source?.value !== ourPackage) return;
      for (const { local, exported } of specifiers) {
        if (local.name !== name) continue;
        // What others import from this file keeps its name.
        const isSame = local.start === exported.start;
        found.push(replaced(local, (to) => (isSame ? `${to} as ${name}` : to)));
      }
    });
    if (local === undefined) return found;
    const uses = names.filter(({ name: here }) => here === local);
    const binds =
      /^(VariableDeclarator|Function|ArrowFunction|Class|AssignmentPattern|FormalParameter)/;
    const isTaken = uses.some(
      ({ parent, key }) =>
        parent && binds.test(parent.type) && (key === "id" || key === "params" || key === "left"),
    );
    if (local !== name || isTaken) {
      // It has a name of its own here, so only the import says the other one.
      const specifier = uses.find(({ parent }) => parent?.type === "ImportSpecifier")?.parent;
      const { imported } = (specifier ?? {}) as { imported?: Node };
      if (imported)
        found.push(replaced(imported, (to) => (local === name ? `${to} as ${name}` : to)));
      return found;
    }
    for (const { node, parent, key } of uses) {
      if (parent?.type === "ImportSpecifier" && key === "local") continue;
      if (parent?.type === "ExportSpecifier" && key === "exported") continue;
      if (parent?.type === "MemberExpression" && key === "property") continue;
      if (parent?.type === "JSXMemberExpression" && key === "property") continue;
      if (parent?.type === "JSXAttribute") continue;
      if (parent?.type === "Property") {
        const { shorthand } = parent as unknown as { shorthand: boolean };
        if (shorthand && key === "value") continue;
        if (shorthand) found.push(replaced(node, (to) => `${name}: ${to}`));
        else if (key === "value") found.push(replaced(node, (to) => to));
        continue;
      }
      if (parent?.type === "ExportSpecifier") {
        found.push(replaced(node, (to) => `${to} as ${name}`));
        continue;
      }
      found.push(replaced(node, (to) => to));
    }
    return found;
  };

  return ({ kind, in: within = "", name }) => {
    if (!code.includes(kind === "token" ? kebabOf(name) : name)) return [];
    const [component = "", ...way] = within.split(".");
    switch (kind) {
      case "component":
      case "function":
        return exported(name);
      case "prop":
        return props(component, way, name);
      case "value":
        return values(component, way, name);
      case "icon":
        return icons.flatMap((node) => inWords(node, name, "the icon"));
      default:
        return inText(code, { kind, in: within || undefined, name });
    }
  };
}

const propertyOf = (object: ObjectExpression, name: string) =>
  object.properties.find(
    (one) =>
      one.type === "Property" &&
      ((one.key.type === "Identifier" && one.key.name === name) ||
        (one.key.type === "Literal" && one.key.value === name)),
  ) as (Node & { key: Node; value: Expression; shorthand: boolean }) | undefined;

const kebabOf = (role: string) => role.replaceAll(".", "-");

/** Parts, states and token roles, which are written the same in a sheet and in a string. */
export function inText(text: string, { kind, in: within, name }: Sought): readonly Place[] {
  const found = (pattern: RegExp, write: (to: string) => string): readonly Place[] =>
    [...text.matchAll(pattern)].map((match) => {
      const start = match.index + match[0].indexOf(match[1] ?? "");
      return replaced({ type: "", start, end: start + (match[1]?.length ?? 0) }, write);
    });
  const word = escaped(name);
  switch (kind) {
    case "token":
      return [
        ...found(new RegExp(`--lv-(${escaped(kebabOf(name))})(?![\\w-])`, "g"), kebabOf),
        ...found(new RegExp(`\\{(${word})\\}`, "g"), (to) => to),
      ];
    case "part":
      return found(
        new RegExp(`data-livery[~|^$*]?=\\\\?["']?(${word})(?![\\w.-])`, "g"),
        (to) => to,
      );
    case "state":
      return found(new RegExp(`\\[data-(${word})(?=[\\]=~|^$*])`, "g"), (to) => to).flatMap(
        (place) => {
          if (!within) return [place];
          // What stands before it without a space is about the same element.
          const compound = /[^\s>+~,{}();]*$/.exec(text.slice(0, place.start))?.[0] ?? "";
          const part = /data-livery=\\?["']?([\w-]+)/.exec(compound)?.[1];
          if (part === kebab(within)) return [place];
          const why = `this may be ${within} or another component`;
          return part === undefined ? [{ start: place.start, why }] : [];
        },
      );
    // A choice stands on the element as well. Whether the prop or something else is meant is not said.
    case "prop":
    case "value": {
      const [component = "", ...way] = (within ?? "").split(".");
      if (way.length > (kind === "value" ? 1 : 0)) return [];
      const attribute =
        kind === "prop"
          ? `data-${kebab(name)}(?=[\\]=])`
          : `data-${kebab(way[0] ?? "")}=["']?${word}\\b`;
      const pattern = new RegExp(
        `data-livery=["']?${kebab(component)}["'.\\]][^\\s{},]*(${attribute})`,
        "g",
      );
      return found(pattern, (to) => to).map(({ start }) => ({ start, why: "a rule names it" }));
    }
    default:
      return [];
  }
}

/** A file of tokens. Its roles are ways into the tree, so a role has to be moved by hand. */
export function inTokens(text: string, sought: Sought): readonly Place[] {
  if (sought.kind !== "token" || !text.includes('"$value"')) return [];
  let at: unknown;
  try {
    at = JSON.parse(text);
  } catch {
    return [];
  }
  const keys = sought.name.split(".");
  for (const key of keys) at = (at as Record<string, unknown> | undefined)?.[key];
  const isThere = typeof at === "object" && at !== null && "$value" in at;
  const last = keys.at(-1) ?? "";
  const start = Math.max(0, text.indexOf(`"${last}"`));
  return [...(isThere ? [{ start, why: "a file of tokens has it" }] : []), ...inText(text, sought)];
}
