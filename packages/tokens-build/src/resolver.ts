import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { TokenError } from "./error.ts";
import {
  extensionName,
  flatten,
  isObject,
  type Json,
  mergeTrees,
  type TokenMap,
} from "./tokens.ts";

export interface Modifier {
  readonly name: string;
  readonly contexts: readonly string[];
  readonly default: string;
  /** It is set on an element in the page, and wins there over what the others say of the page. */
  readonly within: boolean;
}

export interface ResolverDocument {
  readonly modifiers: readonly Modifier[];
  /** The tokens for one choice of contexts. A modifier left out takes its default. */
  resolve(input?: Readonly<Record<string, string>>): TokenMap;
}

interface Step {
  /** Absent for a set, which applies whatever the input is. */
  readonly modifier?: Modifier;
  readonly sources: Readonly<Record<string, readonly Json[]>>;
}

const SET = "";

/**
 * Reads a DTCG 2025.10 resolver document.
 *
 * Supported: sets, modifiers with a default, sources that are inline tokens, files relative to the
 * document, or `#/sets/<name>`. Anything else in the module is an error, never ignored.
 */
export function loadResolver(file: string): ResolverDocument {
  const document = readJson(file);
  if (document.version !== "2025.10") {
    throw new TokenError(`${file}: version must be "2025.10"`);
  }
  const sets = section(document, "sets", file);
  const modifiers = section(document, "modifiers", file);

  const readSources = (list: unknown, where: string, open: readonly string[]): Json[] => {
    if (!Array.isArray(list)) throw new TokenError(`${where}: expected an array of sources`);
    return list.flatMap((source: unknown) => {
      if (!isObject(source)) throw new TokenError(`${where}: a source must be an object`);
      if (!("$ref" in source)) return [source];
      const ref = source.$ref;
      if (typeof ref !== "string" || Object.keys(source).length !== 1) {
        throw new TokenError(`${where}: a reference is an object with only a "$ref" string`);
      }
      const set = /^#\/sets\/([^/]+)$/.exec(ref)?.[1];
      if (set !== undefined) return readSet(set, open);
      if (ref.includes("#") || /^[a-z]+:/i.test(ref)) {
        throw new TokenError(`${where}: "${ref}" is not a set or a file beside the document`);
      }
      return [readJson(resolve(dirname(file), ref))];
    });
  };

  const readSet = (name: string, open: readonly string[]): Json[] => {
    if (open.includes(name)) {
      throw new TokenError(`circular reference between sets: ${[...open, name].join(" -> ")}`);
    }
    const set = sets[name];
    if (!isObject(set)) throw new TokenError(`${file}: no set is named "${name}"`);
    return readSources(set.sources, `set ${name}`, [...open, name]);
  };

  const readModifier = (name: string): Step => {
    const definition = modifiers[name];
    if (!isObject(definition) || !isObject(definition.contexts)) {
      throw new TokenError(`${file}: no modifier with contexts is named "${name}"`);
    }
    const contexts = Object.keys(definition.contexts);
    const preset = definition.default;
    if (typeof preset !== "string" || !contexts.includes(preset)) {
      throw new TokenError(`modifier ${name}: default must be one of ${contexts.join(", ")}`);
    }
    const sources = Object.fromEntries(
      Object.entries(definition.contexts).map(([context, list]) => [
        context,
        readSources(list, `modifier ${name}, context ${context}`, []),
      ]),
    );
    const within = isWithin(name, definition.$extensions);
    return { modifier: { name, contexts, default: preset, within }, sources };
  };

  if (!Array.isArray(document.resolutionOrder)) {
    throw new TokenError(`${file}: resolutionOrder must be an array`);
  }
  const steps = document.resolutionOrder.map((item: unknown): Step => {
    const ref = isObject(item) ? item.$ref : undefined;
    const [, kind, name] = /^#\/(sets|modifiers)\/([^/]+)$/.exec(String(ref)) ?? [];
    if (name === undefined) {
      throw new TokenError(`${file}: resolutionOrder takes references to sets and modifiers only`);
    }
    return kind === "sets" ? { sources: { [SET]: readSet(name, []) } } : readModifier(name);
  });

  const used = steps.flatMap((step) => (step.modifier ? [step.modifier] : []));

  return {
    modifiers: used,
    resolve(input = {}) {
      for (const [name, context] of Object.entries(input)) {
        const modifier = used.find((candidate) => candidate.name === name);
        if (!modifier) throw new TokenError(`no modifier is named "${name}"`);
        if (!modifier.contexts.includes(context)) {
          throw new TokenError(`modifier ${name} has no context "${context}"`);
        }
      }
      const trees = steps.flatMap(({ modifier, sources }) => {
        const context = modifier ? (input[modifier.name] ?? modifier.default) : SET;
        return sources[context] ?? [];
      });
      return flatten(trees.reduce<Json>(mergeTrees, {}));
    },
  };
}

/** `{ "within": true }`: the format has no word for where a modifier is set. */
function isWithin(name: string, extensions: unknown): boolean {
  const own = isObject(extensions) ? extensions[extensionName] : undefined;
  if (own === undefined) return false;
  if (!isObject(own) || own.within !== true) {
    throw new TokenError(`modifier ${name}: the extension ${extensionName} is { "within": true }`);
  }
  return true;
}

function section(document: Json, key: string, file: string): Json {
  const value = document[key] ?? {};
  if (!isObject(value)) throw new TokenError(`${file}: ${key} must be an object`);
  return value;
}

export function readJson(file: string): Json {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch (cause) {
    throw new TokenError(`cannot read ${file}: ${(cause as Error).message}`, { cause });
  }
  if (!isObject(parsed)) throw new TokenError(`${file}: expected a JSON object`);
  return parsed;
}
