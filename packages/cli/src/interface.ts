// Writes the interface of a component the way somebody writes who has little room: as TypeScript has
// it, with one sentence behind it.
import type { ComponentDefinition, ComponentName, PropDefinition } from "@openlinkos/livery-spec";
import { livery } from "./project.ts";
import type { Pattern, Specification } from "./specification.ts";

type Props = Readonly<Record<string, PropDefinition>>;

const quoted = (words: readonly string[]) => words.map((word) => `"${word}"`).join(" | ");

function typeOf(prop: PropDefinition): string {
  switch (prop.type) {
    case "enum":
      return quoted(Object.keys(prop.values)) + (prop.default ? ` = "${prop.default}"` : "");
    case "node":
      return "content";
    case "string":
    case "number":
      return prop.nullable ? `${prop.type} | null` : prop.type;
    case "strings":
      return "string[]";
    case "event": {
      const { gives, awaited } = prop;
      const value = typeof gives === "object" ? gives.typescript : gives?.replace(" or ", " | ");
      const given = value ? `value: ${value.replace(/^strings$/, "string[]")}` : "";
      return `(${given}) => void${awaited ? " | Promise" : ""}`;
    }
    case "items":
      return "a list, each with";
    case "record":
      return "an object with";
    case "typed":
      return prop.typescript;
    default:
      return prop.type;
  }
}

/** The first sentence. The others are on the page. One inside quotation marks does not end it. */
const first = (text: string) => /^(?:“[^”]*”|[^“])*?[.?!](?=\s|$)/s.exec(text)?.[0] ?? text;

const line = (name: string, prop: PropDefinition, says: string, indent: string) =>
  `${indent}${name}${prop.required ? "" : "?"}: ${typeOf(prop)}${says && `  // ${says}`}\n`;

/** How many props can each have a sentence without the answer getting long. */
const few = 12;

/**
 * The props with what they mean. Of a component with many, only those have a sentence that everybody
 * needs: the required ones and those in the example.
 */
function writeProps(props: Props, example: string, all: boolean, indent = "  "): string {
  const names = Object.keys(props);
  const isMain = (name: string) =>
    all ||
    names.length <= few ||
    props[name]?.required ||
    new RegExp(`\\b${name}\\b`).test(example);
  const written = names.filter(isMain).map((name) => {
    const prop = props[name] as PropDefinition;
    const says = all ? prop.description : first(prop.description);
    const fields =
      prop.type === "items" || prop.type === "record"
        ? writeProps(prop.fields, example, all, `${indent}  `)
        : "";
    return line(name, prop, says, indent) + fields;
  });
  const others = names.filter((name) => !isMain(name));
  const rest = others.map((name) => {
    const prop = props[name] as PropDefinition;
    const { type } = prop;
    const fields =
      type === "items" || type === "record" ? ` { ${Object.keys(prop.fields).join(", ")} }` : "";
    return `${name}?: ${typeOf(prop)}${fields}`;
  });
  return written.join("") + (rest.length > 0 ? `${indent}${rest.join("; ")}\n` : "");
}

export const pageOf = (folder: string, name: string) =>
  `${folder}/dist/docs/components/${name.replace(/(?!^)([A-Z])/g, "-$1").toLowerCase()}.md`;

export function writeComponent(
  { components, usage }: Specification,
  name: ComponentName,
  { all = false } = {},
): string {
  const { summary, props, functions = {} } = components[name] as ComponentDefinition;
  const { when, instead, example, rules } = usage[name];
  const tags = new Set([...example.matchAll(/<([A-Z]\w*)/g)].map(([, tag = ""]) => tag));
  const others = [...tags].filter((tag) => tag !== name && Object.hasOwn(components, tag)).sort();
  const calls = Object.keys(functions).filter((one) => example.includes(`${one}(`));
  const used = [name, ...others, ...calls];
  const imports = `import { ${used.join(", ")} } from "${livery}";`;
  const hidden = Object.keys(props).length > few && !all;
  return `${name}: ${summary}
For: ${when.join(" ")}
Not for: ${instead.map(({ for: what, use }) => `${what}: ${use}`).join("; ")}

${/^import /m.test(example) ? "" : `${imports}\n\n`}${example}

Props
${writeProps(props, example, all)}${Object.entries(functions)
  .map(([one, { description, typescript }]) => `${one}: ${typescript}  // ${description}\n`)
  .join(
    "",
  )}${hidden ? `livery find ${name}.<prop> says what one means, --all says it of all.\n` : ""}
Rules
${rules.map((rule) => `  ${all ? rule : first(rule)}\n`).join("")}`;
}

/** Something inside a component: a prop, a field of its entries, a part, a state. */
export function writeDetail(
  { components }: Specification,
  name: ComponentName,
  wanted: string,
): string | undefined {
  const { props, parts, states } = components[name] as ComponentDefinition;
  const same = (one: string) => one.toLowerCase() === wanted.toLowerCase();
  const found: string[] = [];
  const look = (where: Props, path: string) => {
    for (const [key, prop] of Object.entries(where)) {
      const at = `${path}.${key}`;
      if (same(key) || same(at.slice(name.length + 1))) {
        const words =
          prop.type === "enum"
            ? Object.entries(prop.values).map(([word, means]) => `  "${word}": ${means}\n`)
            : [];
        const fields =
          prop.type === "items" || prop.type === "record" ? writeProps(prop.fields, "", true) : "";
        found.push(line(at, prop, prop.description, "") + words.join("") + fields);
      }
      if (prop.type === "items" || prop.type === "record") look(prop.fields, at);
    }
  };
  look(props, name);
  for (const [key, part] of Object.entries(parts)) {
    if (same(key)) found.push(`${name}, part ${key}: ${part.description}\n`);
  }
  for (const [key, state] of Object.entries(states)) {
    if (!same(key)) continue;
    for (const { on = "root", description } of [state].flat()) {
      found.push(`${name}, state ${key} on ${on}: ${description}\n`);
    }
  }
  return found.length > 0 ? found.join("") : undefined;
}

export const writePattern = ({
  title,
  question,
  when,
  with: components,
  rules,
  not,
  screens,
}: Pattern): string => `${title}: ${question}
When: ${when}
With: ${components}
${rules.map((rule) => `  ${rule}\n`).join("")}Not: ${not}
Whole pages that show it: ${screens.join(", ")}
`;
