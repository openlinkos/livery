import { use } from "react";
import { once } from "../documents.ts";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { Prose, placesIn } from "../parts/Prose.tsx";
import type { PageProps } from "../routes.ts";
import type { Node } from "../tree.ts";
import { copy, parts, useWords } from "../words.ts";

const texts = import.meta.glob<readonly Node[]>("../content/agents.*.md", {
  query: "?tree",
  import: "default",
});
const textIn = once(
  async (language) => (await texts[`../content/agents.${language}.md`]?.()) ?? [],
);

const words = copy(
  { description: "How an agent installs Livery and writes with it." },
  { description: "Agent 怎么安装 Livery、怎么用它写页面。" },
);

/** How an agent uses Livery. */
export default function AgentsPage(_: PageProps) {
  const { language } = useLooks().place.view;
  const { agents } = useWords(parts);
  const { description } = useWords(words);
  const nodes = use(textIn(language));
  return (
    <Doc title={agents} description={description} places={placesIn(nodes, language)}>
      <Prose nodes={nodes.filter((node) => node[0] !== "h1")} language={language} />
    </Doc>
  );
}
