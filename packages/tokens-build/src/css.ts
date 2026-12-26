import { TokenError } from "./error.ts";
import type { Modifier, ResolverDocument } from "./resolver.ts";
import type { TokenMap } from "./tokens.ts";
import { cssValues, type Refer } from "./values.ts";

export interface CssOptions {
  /** Cascade layer to write into, for example `livery.style`. */
  readonly layer: string;
  /** Prefix of every custom property. Default: `lv`. */
  readonly prefix?: string;
}

interface Declaration {
  /** The value as written into the style sheet: references stay `var()`. */
  readonly css: string;
  /** The value with every reference followed. Two contexts differ when this differs. */
  readonly resolved: string;
}

type Declarations = ReadonlyMap<string, Declaration>;

/**
 * Writes one style sheet for every context of a resolver document.
 *
 * The defaults go on `:root`. Every other context goes on `[data-<modifier>="<context>"]`, with only
 * what differs. A modifier named `mode` with the contexts `light` and `dark` also sets `color-scheme`
 * and follows the system's preference while no `data-mode` is set on the root.
 *
 * A modifier that is `within` the page stands on an element in it and never on the root, so what it
 * says wins there over what the others say of the whole page. Its default is what the page has, and
 * nothing is written for it.
 */
export function toCss(document: ResolverDocument, options: CssOptions): string {
  const prefix = options.prefix ?? "lv";
  if (!/^[a-z][\w-]*(\.[a-z][\w-]*)*$/i.test(options.layer)) {
    throw new TokenError(`"${options.layer}" is not a layer name`);
  }
  const defaults = declare(document.resolve(), prefix);
  const mode = document.modifiers.find(({ name }) => name === "mode");
  if (mode && (mode.default !== "light" || [...mode.contexts].sort().join() !== "dark,light")) {
    throw new TokenError("the modifier mode must have the contexts light (default) and dark");
  }

  const blocks: string[] = [
    block(":root", [...(mode ? ["color-scheme: light"] : []), ...lines(defaults, defaults.keys())]),
  ];
  const claims = new Map<string, { modifier: string; rewritten: boolean }>();

  for (const modifier of document.modifiers) {
    if (modifier.within) {
      blocks.push(...within(document, modifier, prefix));
      continue;
    }
    /** Properties whose value differs, and whether the text differs too or only what it refers to. */
    const touched = new Map<string, boolean>();
    const contexts = modifier.contexts
      .filter((context) => context !== modifier.default)
      .map((context) => {
        const values = declare(document.resolve({ [modifier.name]: context }), prefix);
        for (const name of new Set([...defaults.keys(), ...values.keys()])) {
          const before = defaults.get(name);
          const after = values.get(name);
          if (!before || !after) {
            throw new TokenError(`${name} exists in only some contexts of ${modifier.name}`);
          }
          const rewritten = before.css !== after.css;
          if (rewritten || before.resolved !== after.resolved) {
            touched.set(name, rewritten || touched.get(name) === true);
          }
        }
        return { context, values };
      });

    // Blocks of two modifiers apply at the same time, so they must agree on what they both write.
    for (const [name, rewritten] of touched) {
      const claim = claims.get(name);
      if (claim && (claim.rewritten || rewritten)) {
        throw new TokenError(`${name} is changed by both ${claim.modifier} and ${modifier.name}`);
      }
      claims.set(name, { modifier: modifier.name, rewritten });
    }

    // The default context is written out too, so that it can be set inside another one. Every block
    // repeats all touched properties: a property that refers to a changed one has to be declared
    // again where the change is, or it keeps the value it had on the root.
    for (const { context, values } of [
      { context: modifier.default, values: defaults },
      ...contexts,
    ]) {
      const scheme = modifier === mode ? [`color-scheme: ${context}`] : [];
      const body = [...scheme, ...lines(values, touched.keys())];
      if (body.length === 0) continue;
      if (modifier === mode && context === "dark") {
        const system = block(":root:not([data-mode])", body);
        blocks.push(`@media (prefers-color-scheme: dark) {\n${indent(system)}\n}`);
      }
      blocks.push(block(`[data-${modifier.name}="${context}"]`, body));
    }
  }

  // Tracking is drawn for Latin letters. In Chinese, Japanese and Korean it tears words apart or
  // makes the signs touch.
  const tracked = [...defaults]
    .filter(
      ([name, { resolved }]) => name.endsWith("-letter-spacing") && parseFloat(resolved) !== 0,
    )
    .map(([name]) => `${name}: 0px`);
  if (tracked.length > 0) blocks.push(block(":lang(zh), :lang(ja), :lang(ko)", tracked));

  return [
    "/* Generated from design tokens. Change the tokens, not this file. */",
    `@layer ${options.layer} {`,
    indent(blocks.join("\n\n")),
    "}",
    "",
  ].join("\n");
}

/** The blocks of a modifier that stands on an element: all that one of its contexts has anew. */
function within(document: ResolverDocument, modifier: Modifier, prefix: string): string[] {
  // The page can have any context of the others. Their defaults are among these.
  const pages = document.modifiers
    .filter((other) => !other.within)
    .flatMap(({ name, contexts }) => contexts.map((context) => ({ [name]: context })));
  const inEach = (context: string) =>
    (pages.length > 0 ? pages : [{}]).map((page) =>
      declare(document.resolve({ ...page, [modifier.name]: context }), prefix),
    );
  const before = inEach(modifier.default);
  const contexts = modifier.contexts
    .filter((context) => context !== modifier.default)
    .map((context) => ({ context, values: inEach(context) }));
  const names = [...(before[0]?.keys() ?? [])].filter((name) =>
    contexts.some(({ values }) =>
      values.some(
        (page, index) =>
          page.get(name)?.css !== before[index]?.get(name)?.css ||
          // What refers to something that is another here has to be declared here again.
          page.get(name)?.resolved !== before[index]?.get(name)?.resolved,
      ),
    ),
  );
  return contexts.map(({ context, values }) => {
    for (const name of names) {
      if (new Set(values.map((page) => page.get(name)?.css)).size === 1) continue;
      throw new TokenError(
        `${name}: ${modifier.name} is within the page, so ${context} has to give it a value of its own, whatever the page has`,
      );
    }
    return block(`[data-${modifier.name}="${context}"]`, lines(values[0] ?? new Map(), names));
  });
}

type Values = Readonly<Record<string, string>>;

/**
 * The value of every custom property with references followed, for programs that do not read CSS:
 * `base` has all of them for the defaults, and every other context has what differs there. The
 * contexts of a modifier that is `within` the page stand together under its name.
 */
export function toValues(
  document: ResolverDocument,
  prefix = "lv",
): Readonly<Record<string, Values | Readonly<Record<string, Values>>>> {
  const resolved = (input?: Values) =>
    [...declare(document.resolve(input), prefix)].map(([name, value]) => [name, value.resolved]);
  const base: Values = Object.fromEntries(resolved());
  const values: Record<string, Values | Readonly<Record<string, Values>>> = { base };
  for (const { name: modifier, contexts, default: preset, within } of document.modifiers) {
    const others = Object.fromEntries(
      contexts
        .filter((context) => context !== preset)
        .map((context) => [
          context,
          Object.fromEntries(
            resolved({ [modifier]: context }).filter(([name = "", value]) => base[name] !== value),
          ),
        ]),
    );
    if (within) values[modifier] = others;
    else Object.assign(values, others);
  }
  return values;
}

function declare(tokens: TokenMap, prefix: string): Declarations {
  const property = (name: string, suffix: string): string => {
    const path = name.split(".").filter((part) => part !== "$root");
    const bad = path.find((part) => !/^[\w-]+$/.test(part));
    if (bad !== undefined) {
      throw new TokenError(`${name}: "${bad}" cannot be part of a custom property's name`);
    }
    return `--${[prefix, ...path, ...(suffix === "" ? [] : [suffix])].join("-")}`;
  };

  const asVariable: Refer = (target, type, suffix) => {
    follow(target, type);
    return `var(${property(target, suffix)})`;
  };

  const follow = (target: string, type: string) => {
    const token = tokens.get(target);
    if (!token) throw new TokenError(`no token is named "${target}"`);
    if (token.type !== type) {
      throw new TokenError(`"${target}" is a ${token.type}, where a ${type} is needed`);
    }
    return token;
  };

  const inline =
    (open: readonly string[]): Refer =>
    (target, type, suffix) => {
      if (open.includes(target)) {
        throw new TokenError(`circular reference: ${[...open, target].join(" -> ")}`);
      }
      const values = cssValues(follow(target, type), inline([...open, target]));
      return values.find(([candidate]) => candidate === suffix)?.[1] ?? "";
    };

  const result = new Map<string, Declaration>();
  const owners = new Map<string, string>();
  for (const token of tokens.values()) {
    const resolved = cssValues(token, inline([token.name]));
    cssValues(token, asVariable).forEach(([suffix, css], index) => {
      const name = property(token.name, suffix);
      const owner = owners.get(name);
      if (owner !== undefined) {
        throw new TokenError(`${owner} and ${token.name} both become ${name}`);
      }
      owners.set(name, token.name);
      result.set(name, { css, resolved: resolved[index]?.[1] ?? css });
    });
  }
  return result;
}

function lines(values: Declarations, names: Iterable<string>): string[] {
  return [...names].map((name) => `${name}: ${values.get(name)?.css}`);
}

function block(selector: string, declarations: readonly string[]): string {
  return `${selector} {\n${declarations.map((line) => `  ${line};`).join("\n")}\n}`;
}

function indent(text: string): string {
  return text.replace(/^(?=.)/gm, "  ");
}
