import { TokenError } from "./error.ts";

export const tokenTypes = [
  "color",
  "dimension",
  "fontFamily",
  "fontWeight",
  "duration",
  "cubicBezier",
  "number",
  "strokeStyle",
  "border",
  "transition",
  "shadow",
  "gradient",
  "typography",
] as const;

export type TokenType = (typeof tokenTypes)[number];

export interface Token {
  /** Dotted path, as used in a reference: `color.accent`. */
  readonly name: string;
  readonly type: TokenType;
  /** The value as written, references included. */
  readonly value: unknown;
  /** For an easing that swings: how much, from 0 to 1. The value is then for tools without springs. */
  readonly bounce?: number;
}

/** The name under which the extensions of this package stand in `$extensions`. */
export const extensionName = "com.github.openlinkos.livery";

export type TokenMap = ReadonlyMap<string, Token>;

export type Json = Record<string, unknown>;

export function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The token a `{group.token}` string points at, or undefined when the value is not a reference. */
export function referenceTarget(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return /^\{([^{}]+)\}$/.exec(value)?.[1];
}

const reserved = new Set([
  "$type",
  "$value",
  "$description",
  "$deprecated",
  "$extensions",
  "$root",
]);

interface RawToken {
  readonly name: string;
  readonly type: string | undefined;
  readonly value: unknown;
  readonly bounce: number | undefined;
}

/** `{ "spring": { "bounce": 0.3 } }`: DTCG has no type for a curve that goes past its end. */
function bounceOf(name: string, type: string | undefined, extensions: unknown): number | undefined {
  const own = isObject(extensions) ? extensions[extensionName] : undefined;
  if (own === undefined) return undefined;
  const spring = isObject(own) ? own.spring : undefined;
  const bounce = isObject(spring) ? spring.bounce : undefined;
  if (type !== "cubicBezier" || typeof bounce !== "number" || bounce < 0 || bounce > 0.9) {
    throw new TokenError(
      `${name}: the extension ${extensionName} is { "spring": { "bounce": 0 to 0.9 } }, on a cubicBezier`,
    );
  }
  return bounce;
}

function collect(
  group: Json,
  path: readonly string[],
  inherited: string | undefined,
  into: Map<string, RawToken>,
): void {
  const where = path.join(".") || "the document root";
  for (const key of Object.keys(group)) {
    if (!key.startsWith("$") || reserved.has(key)) continue;
    if (key === "$schema" && path.length === 0) continue;
    throw new TokenError(`${where}: "${key}" is not supported`);
  }
  if (group.$type !== undefined && typeof group.$type !== "string") {
    throw new TokenError(`${where}: $type must be a string`);
  }
  const type = group.$type ?? inherited;

  if ("$value" in group) {
    const name = path.join(".");
    if (name === "") throw new TokenError("the document root cannot be a token");
    const child = Object.keys(group).find((key) => !key.startsWith("$") || key === "$root");
    if (child) throw new TokenError(`${name}: a token cannot contain "${child}"`);
    const bounce = bounceOf(name, type, group.$extensions);
    into.set(name, { name, type, value: group.$value, bounce });
    return;
  }

  for (const [key, child] of Object.entries(group)) {
    if (key.startsWith("$") && key !== "$root") continue;
    if (/[{}.]/.test(key)) throw new TokenError(`${where}: "${key}" contains {, } or .`);
    if (!isObject(child)) throw new TokenError(`${where}: "${key}" is not a token or a group`);
    collect(child, [...path, key], type, into);
  }
}

/** Reads a DTCG token tree into a flat map and settles every token's type. */
export function flatten(tree: Json): TokenMap {
  const raw = new Map<string, RawToken>();
  collect(tree, [], undefined, raw);

  const typeOf = (token: RawToken, seen: readonly string[]): TokenType => {
    if (seen.includes(token.name)) {
      throw new TokenError(`circular reference: ${[...seen, token.name].join(" -> ")}`);
    }
    const target = referenceTarget(token.value);
    let targetType: TokenType | undefined;
    if (target !== undefined) {
      const next = raw.get(target);
      if (!next) throw new TokenError(`${token.name}: no token is named "${target}"`);
      targetType = typeOf(next, [...seen, token.name]);
    }
    const type = token.type ?? targetType;
    if (type === undefined)
      throw new TokenError(`${token.name}: no $type here or in a parent group`);
    if (!tokenTypes.includes(type as TokenType)) {
      throw new TokenError(`${token.name}: unknown $type "${type}"`);
    }
    if (targetType !== undefined && targetType !== type) {
      throw new TokenError(`${token.name}: is a ${type} but refers to ${target}, a ${targetType}`);
    }
    return type as TokenType;
  };

  const tokens = new Map<string, Token>();
  for (const token of raw.values()) {
    const { name, value, bounce } = token;
    tokens.set(name, {
      name,
      type: typeOf(token, []),
      value,
      ...(bounce !== undefined && { bounce }),
    });
  }
  return tokens;
}

/** Deep merge of two token trees. A token replaces the token at the same path as a whole. */
export function mergeTrees(base: Json, over: Json): Json {
  const result: Json = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const current = result[key];
    const bothGroups =
      !key.startsWith("$") &&
      isObject(current) &&
      isObject(value) &&
      !("$value" in current) &&
      !("$value" in value);
    result[key] = bothGroups ? mergeTrees(current, value) : value;
  }
  return result;
}
