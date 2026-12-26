// Finds the examples in the documentation. An example that does not compile teaches something wrong,
// so every ```tsx block is given to the type checker, and shown and used in a browser by
// packages/livery/test/examples.browser.test.tsx. A block marked ```tsx wrong shows what not to
// write and is left out.
//
// A block is either elements or whole declarations. What it uses without importing it is imported
// from React and from Livery; a handler that it only names is one that does nothing.
import { globSync, readFileSync } from "node:fs";
import { basename } from "node:path";

const hooks = ["useEffect", "useMemo", "useRef", "useState"];

/** `others` are the functions and types of Livery, which have no tag that tells them. */
export function snippets(
  root: string,
  others: readonly string[],
): { name: string; code: string }[] {
  return globSync("docs/{components,spec}/*.md", { cwd: root }).flatMap((file) => {
    const text = readFileSync(root + file, "utf8");
    return [...text.matchAll(/^```tsx\n(.*?)^```$/gms)].map(([, code = ""], index) => ({
      name: `${basename(file, ".md")}-${index + 1}`,
      code: complete(code, others),
    }));
  });
}

function complete(code: string, others: readonly string[]): string {
  const isElements = code.trimStart().startsWith("<");
  if (code.includes("import ")) return code;
  // `<Row>` after a letter is the parameter of a type, as in `TableColumn<Row>`.
  const used = new Set([...code.matchAll(/(?<!\w)<([A-Z]\w+)/g)].map(([, name = ""]) => name));
  for (const name of others) if (new RegExp(`\\b${name}\\b`).test(code)) used.add(name);
  const declared = new Set(
    [...code.matchAll(/(?:function|const|type|interface|\[|,) ?(\w+)/g)].map(([, n = ""]) => n),
  );
  const imported = [...used].filter((name) => !declared.has(name)).sort();
  const usedHooks = hooks.filter((hook) => new RegExp(`\\b${hook}[(<]`).test(code));
  const functions = [...code.matchAll(/^function (\w+)/gm)].map(([, name]) => name);
  // `onPress={restart}` of a component, and `onPress: restart` of an entry.
  const named = code.matchAll(/\bon[A-Z]\w+(?:=\{(\w+)\}|: (\w+)(?=[,\s}]))/g);
  const handlers = new Set([...named].map(([, prop, entry]) => prop ?? entry ?? ""));
  return [
    imported.length > 0 ? `import { ${imported.join(", ")} } from "@openlinkos/livery";\n` : "",
    usedHooks.length > 0 ? `import { ${usedHooks.join(", ")} } from "react";\n` : "",
    ...[...handlers]
      .filter((name) => !declared.has(name))
      // The component gets it as a prop.
      .filter(
        (name) => !new RegExp(`^(export )?function \\w+\\(\\{[^)]*\\b${name}\\b`, "m").test(code),
      )
      .map((name) => `const ${name} = () => {};\n`),
    isElements
      ? `export const example = (\n<>\n${code}</>\n);\n`
      : `${code}\nexport { ${functions.join(", ")} };\n`,
  ].join("");
}
