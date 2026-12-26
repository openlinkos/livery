// `LiveryProvider` belongs to the implementation and not to the specification, so what is said about
// it is read from the declarations of the package that the project has installed.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { installed, livery } from "./project.ts";

const summary = "LiveryProvider: Stands once around the product, in the file that names the style.";
const about =
  /\b(liver?y ?provider|provider|(dark|light) ?mode|themes?|router|routing|navigate|locale|languages?|translat\w+|i18n|time ?zones?|densit\w+|rtl|right.to.left)\b/i;

/** What a question has to do with the provider: all of it, one word of several, or nothing. */
export function isAboutProvider(question: string): "only" | "partly" | undefined {
  if (!about.test(question)) return undefined;
  const rest = question.replace(new RegExp(about.source, "gi"), "").replace(/[^a-z]/gi, "");
  return rest === "" ? "only" : "partly";
}

export const providerLine = `${summary} It has the mode, the language, the time zone and the router. livery find LiveryProvider\n`;

export function writeProvider(root: string | undefined): string | undefined {
  const folder = root && installed(root, livery);
  const file = folder && join(folder, "dist/foundation/provider.d.ts");
  if (!file || !existsSync(file)) return undefined;
  const body = /interface LiveryProviderProps \{\n(.*?)\n\}/s.exec(readFileSync(file, "utf8"))?.[1];
  if (!body) return undefined;
  const props = body.matchAll(/(?:\/\*\*(.*?)\*\/\s*)?readonly (\w+)(\??): ([^;]+);/gs);
  const lines = [...props].map(([, says = "", name, optional, type = ""]) => {
    const comment = says.replace(/\s*\n\s*\*\s*/g, " ").trim();
    const plain = type.replace(/ \| undefined$/, "").replace(/^\((.*)\)$/, "$1");
    return `  ${name}${optional}: ${plain}${comment && `  // ${comment}`}\n`;
  });
  return `${summary}

import { LiveryProvider } from "${livery}";

<LiveryProvider style={style} mode="system" navigate={navigate}>{children}</LiveryProvider>

Props
${lines.join("")}
With React Router, navigate is useNavigate(), and the provider stands inside of the router.
`;
}
