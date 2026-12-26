import { CodeBlock, CodeWord } from "@openlinkos/livery-style-ledger/components/code.tsx";
import type { Code } from "../model.ts";
import { useAround } from "./context.tsx";
import { Island } from "./island.tsx";

const language =
  "import|from|export|default|const|let|function|return|type|interface|extends|if|else|for|of|in|new|await|async|throw|typeof|keyof|as|null|undefined|true|false";
/** Remarks, texts and words of the language. More than these three is not marked. */
const marks: Partial<Record<Code["syntax"], RegExp>> = {
  ts: new RegExp(
    `(\\/\\*[\\s\\S]*?\\*\\/|(?<![:"'])\\/\\/[^\\n]*)|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(${language})\\b`,
    "g",
  ),
  css: /(\/\*[\s\S]*?\*\/)|("[^"\n]*")|(@[\w-]+)/g,
  json: /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"(?!\s*:))|\b(true|false|null)\b/g,
  sh: /(^\s*#[^\n]*)|("[^"\n]*"|'[^'\n]*')|(?!)()/gm,
};

function marked(lines: string, syntax: Code["syntax"]) {
  const mark = marks[syntax];
  if (!mark) return lines;
  const parts = [];
  let end = 0;
  for (const found of lines.matchAll(mark)) {
    const [whole, remark, text] = found;
    parts.push(lines.slice(end, found.index));
    parts.push(
      <CodeWord key={found.index} as={remark ? "remark" : text ? "text" : "language"}>
        {whole}
      </CodeWord>,
    );
    end = found.index + whole.length;
  }
  return [...parts, lines.slice(end)];
}

export function Lines({ name, lines, syntax }: Code) {
  const { words } = useAround();
  return (
    <CodeBlock
      name={name}
      breaks={syntax === "words"}
      action={
        <Island inline name="copy" props={{ label: words.page.copy, copied: words.page.copied }} />
      }
    >
      {marked(lines, syntax)}
    </CodeBlock>
  );
}

export const syntaxOf = (name: string | undefined): Code["syntax"] => {
  if (/^(tsx?|jsx?)$/.test(name ?? "")) return "ts";
  return name === "sh" || name === "css" || name === "json" ? name : "text";
};
