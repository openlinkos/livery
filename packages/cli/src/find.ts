// Answers “which component is for this?” from the specification, without a network.
import { readFileSync } from "node:fs";
import {
  type ComponentDefinition,
  type ComponentName,
  type IconName,
  type StateWord,
  statesOf,
  type TokenRole,
} from "@openlinkos/livery-spec";
import type { Given, Run } from "./commands.ts";
import { pageOf, writeComponent, writeDetail, writePattern } from "./interface.ts";
import { above } from "./project.ts";
import { isAboutProvider, providerLine, writeProvider } from "./provider.ts";
import { exitCode, Stop } from "./result.ts";
import { componentsAbout, patternsAbout, wordsOf } from "./search.ts";
import { type Specification, specificationFor } from "./specification.ts";

/** One thing that was found, for a program. */
interface Found {
  readonly kind:
    | "component"
    | "provider"
    | "detail"
    | "pattern"
    | "token"
    | "word"
    | "state"
    | "icon";
  readonly name: string;
  readonly text: string;
}

const plain = (text: string) => text.toLowerCase().replace(/[^a-z\d]/g, "");

function componentNamed({ components }: Specification, name: string): ComponentName | undefined {
  return (Object.keys(components) as ComponentName[]).find((one) => plain(one) === plain(name));
}

/** `color.accent.fill`, `--lv-color-accent-fill`, or the beginning of several: `color.accent`. */
function tokensNamed({ tokens }: Specification, name: string): readonly Found[] {
  const wanted = name.replace(/^var\(|\)$/g, "").replace(/^--lv-/, "");
  if (!/^[a-z\d]+([.-][a-z\d]+)+$/.test(wanted)) return [];
  const same = (role: string) => role.replaceAll(".", "-");
  const start = same(wanted);
  const roles = Object.entries(tokens);
  const exact = roles.filter(([role]) => same(role) === start);
  const found =
    exact.length > 0 ? exact : roles.filter(([role]) => same(role).startsWith(`${start}-`));
  return found.map(([role, value]) => ({
    kind: "token",
    name: role,
    text: writeToken(role, value),
  }));
}

const writeToken = (role: string, { use, never, contrast = [], min, max }: TokenRole) => {
  const meets = [
    ...contrast.map(({ against, min }) => `${min}:1 on ${against.join(", ")}`),
    ...(min === undefined ? [] : [`at least ${min}`]),
    ...(max === undefined ? [] : [`at most ${max}`]),
  ];
  const has = meets.length > 0 ? ` Has to meet: ${meets.join("; ")}.` : "";
  return `${role}, var(--lv-${role.replaceAll(".", "-")}): ${use} Never: ${never}${has}\n`;
};

/** A word that several components share: a state, a prop, a list such as `intent`. */
function sharedWord({ components, states, vocabulary }: Specification, word: string) {
  const found: Found[] = [];
  const all = Object.values(components) as ComponentDefinition[];
  const having = all.filter(({ props }) => word in props).map(({ name }) => name);
  const list = vocabulary[word];
  if (list) {
    const words = Object.entries(list.values).map(([value, means]) => `  "${value}": ${means}\n`);
    const text = `${word}: ${list.question}\n${words.join("")}`;
    found.push({ kind: "word", name: word, text });
  }
  if (having.length > 0) {
    const says = list ? "" : ` ${all.find(({ props }) => word in props)?.props[word]?.description}`;
    const text = `The prop ${word}.${says} In: ${having.join(", ")}.\n`;
    found.push({ kind: "word", name: word, text });
  }
  const state = Object.hasOwn(states, word) ? states[word as StateWord] : undefined;
  if (state) {
    const where = all.flatMap((component) =>
      statesOf(component)
        .filter(([name]) => name === word)
        .map(([, { on }]) => (on === "root" ? component.name : `${component.name}.${on}`)),
    );
    const text = `The state ${word}, [data-${word}] for a style: ${state.means} On: ${where.join(", ")}.\n`;
    found.push({ kind: "state", name: word, text });
  }
  return found;
}

/** Icons by their name here, or by the one that other sets have for them. */
function iconsNamed({ icons, iconNames }: Specification, words: readonly string[]) {
  const names = Object.keys(icons) as IconName[];
  const wanted = words.join("-");
  const meant = names.filter((name) => name === wanted || iconNames[name].includes(wanted));
  return meant.map(
    (name): Found => ({ kind: "icon", name, text: `The icon "${name}": ${icons[name].use}\n` }),
  );
}

/** A second one is worth a line when it is nearly as likely as the first. */
const likely = 0.3;

function search(spec: Specification, question: string, all: boolean): readonly Found[] {
  const words = wordsOf(question);
  const icons = words.length <= 2 ? iconsNamed(spec, words) : [];
  const components = componentsAbout(spec, question);
  const patterns = patternsAbout(spec, question);
  const [best] = components;
  const [pattern] = patterns;
  const found: Found[] = [];
  if (best) {
    const text = writeComponent(spec, best.item, { all });
    found.push({ kind: "component", name: best.item, text });
    const others = components.slice(1, 5).filter(({ score }) => score > best.score * likely);
    for (const { item } of others) {
      found.push({
        kind: "component",
        name: item,
        text: `${item}: ${spec.components[item].summary}\n`,
      });
    }
  }
  if (pattern && (!best || pattern.score > best.score * likely)) {
    const { id, question: asks, with: components } = pattern.item;
    const text = `${asks} With ${components} livery find ${id}\n`;
    found.push({ kind: "pattern", name: id, text });
  }
  return [...found, ...icons];
}

export const run: Run = ({ words, options, folder }: Given) => {
  const question = words.join(" ").trim();
  if (question === "") throw new Stop("say what you look for", exitCode.usage);
  const root = above(folder, "package.json");
  const spec = specificationFor(root);
  const all = options.all === true;

  const [start = "", ...rest] = question.replace(/^<|\/?>$/g, "").split(/[.\s]+/);
  const named = componentNamed(spec, question.replace(/^<|\/?>$/g, ""));
  if (options.page) {
    if (!named)
      throw new Stop("--page prints the page of one component: say its name", exitCode.usage);
    const page = pageOf(spec.folder, named);
    const text = readFileSync(page, "utf8");
    return { code: exitCode.ok, output: text, data: { name: named, file: page, text } };
  }
  const holder = componentNamed(spec, start);
  const inside = holder && rest.length > 0 ? writeDetail(spec, holder, rest.join(".")) : undefined;
  const pattern = spec.patterns.find(({ id, title }) =>
    [id, title].some((one) => plain(one) === plain(question)),
  );
  const tokens = tokensNamed(spec, question);
  const shared = words.length === 1 && !named ? sharedWord(spec, question) : [];
  const icons = iconsNamed(spec, wordsOf(question));

  const provider = isAboutProvider(question);
  const aboutIt = provider === "only" ? writeProvider(root) : undefined;

  let found: readonly Found[];
  if (aboutIt) {
    found = [{ kind: "provider", name: "LiveryProvider", text: aboutIt }];
  } else if (named) {
    const text = writeComponent(spec, named, { all });
    found = [{ kind: "component", name: named, text }];
  } else if (holder && inside) {
    found = [{ kind: "detail", name: question, text: inside }];
  } else if (pattern) {
    found = [{ kind: "pattern", name: pattern.id, text: writePattern(pattern) }];
  } else if (tokens.length > 0) {
    found = tokens;
  } else if (shared.length > 0) {
    found = [...shared, ...icons];
  } else {
    found = search(spec, question, all);
    if (provider)
      found = [...found, { kind: "provider", name: "LiveryProvider", text: providerLine }];
  }
  const data = {
    question,
    found: found.map((one) => ({
      ...one,
      ...(one.kind === "component" && { page: pageOf(spec.folder, one.name) }),
    })),
  };
  if (found.length === 0) {
    const output = `Nothing in the specification is about “${question}”. Say what it is for in other words,
or that a component is missing: do not work around it in the page.\n`;
    return { code: exitCode.found, output, data };
  }
  const [{ text }, ...others] = found as [Found, ...Found[]];
  const also = others.map(({ text }) => text).join("");
  const isWhole = found[0]?.kind === "component" || found[0]?.kind === "pattern";
  const output = also ? `${text}${isWhole ? "\nAlso\n" : ""}${also}` : text;
  return { code: exitCode.ok, output, data };
};
