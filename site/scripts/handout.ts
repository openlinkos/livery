import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { published } from "@openlinkos/livery-cli/releases";

/**
 * What the site hands to an agent: the command and the styles as files below /v/, a short page for each style at
 * /<style>, and the first part of llms.txt. The short page has the two lines to run and nothing that is not
 * needed before them, because an agent reads it before it knows anything else. It begins with what to do in a project
 * in which somebody has begun: an old command there says nothing of a newer one, and an agent goes on with it.
 */
export const origin = "https://livery.openlinkos.com";

interface Release {
  version: string;
  address: string;
  sha256: string;
}
interface Index {
  livery: Release[];
  styles: Record<string, (Release & { name: string; summary: string })[]>;
}
export interface Style {
  id: string;
  name: string;
  for: string[];
  notFor: string[];
}

/** A version that was released, or the one in the making as long as there is no other. */
const newest = <One extends Release>(all: One[]) =>
  all.find((one) => !one.version.endsWith("-dev")) ?? all[0];

export function shortPage(style: Style, index: Index): string {
  const release = newest(index.styles[style.id] ?? []);
  const tool = newest(index.livery);
  if (!release || !tool) throw new Error(`There is no version of ${style.id}.`);
  const sentences = (all: string[]) => all.map((one) => `- ${one}`).join("\n");
  return `# ${style.name}, a Livery style for React

${release.summary}

**When the project has a \`.livery/\` folder already, do this first:** run the two lines below again, commit, and run \`node .livery/livery.mjs update\`. This brings the newest command and the newest version of ${style.name}. The code of the pages and the record of the old interface stay as they are, and so does what the project has changed in its copy of the style.

Suits:
${sentences(style.for)}

Does not suit:
${sentences(style.notFor)}

## Bring it into a project

Run these two lines in the folder of the frontend, where its \`package.json\` is. When the repository also holds a server, that can be a folder below its root. The project can be new or have an interface already. Then do what the second one prints.

\`\`\`sh
curl -fsSo livery.mjs ${origin}${tool.address}
node livery.mjs use ${style.id}
\`\`\`

The first line downloads one file, version ${tool.version}, without dependencies, for Node 22 or newer. SHA-256: ${tool.sha256}. The second line copies the style into the project, moves the file to .livery/, adds three skills in .claude/skills and .agents/skills, and adds one section to AGENTS.md, or also to CLAUDE.md when that does not name AGENTS.md. It changes no other file and installs nothing.

Pictures, rules and components: ${origin}/styles/${style.id}.md
Other styles: ${origin}/llms.txt
`;
}

/** The first part of llms.txt: where to go for a style. */
export function beginning(styles: Style[], index: Index): string {
  return `## To give a project a style

Choose a style, open its short page and do what it says. The page has two lines to run, for a new project and for one with an interface. The components are written in React.

${styles
  .map(({ id, name, for: suits }) => {
    const { summary = "" } = newest(index.styles[id] ?? []) ?? {};
    return `- [${name}](${origin}/${id}.md): ${summary} For: ${suits.join("; ")}.`;
  })
  .join("\n")}

`;
}

/** Writes the files below /v/ and the short pages. It gives back llms.txt with its first part. */
export function handOut(
  dist: string,
  styles: Style[],
  llms: string,
  write: (path: string, text: string) => void,
): string {
  const files = published();
  for (const [path, data] of files) {
    mkdirSync(dirname(join(dist, path)), { recursive: true });
    writeFileSync(join(dist, path), data);
  }
  const index = JSON.parse(files.get("v/index.json")?.toString("utf8") ?? "") as Index;
  for (const style of styles) write(`${style.id}.md`, shortPage(style, index));
  return llms.replace(/^## [\s\S]*?(?=^## )/m, beginning(styles, index));
}
