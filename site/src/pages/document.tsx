import { use } from "react";
import { useDocumentTitle } from "../docs/groups.ts";
import { once, specification } from "../documents.ts";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { Prose, placesIn } from "../parts/Prose.tsx";
import type { View } from "../place.ts";
import type { PageProps } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";
import Lost from "./lost.tsx";

const words = copy({ english: "" }, { english: "这一篇记录当初为什么这样定，只有英文。" });

/** Why something is as it is, for those who change Livery. Nobody has to read it in Chinese. */
const isEnglish = (id: string) => id === "decisions";

const find = (id: string) => specification.find((document) => document.id === id);

export const load = once(async (id, language: View["language"]) => find(id)?.load(language));

/** One document of the specification. */
export default function DocumentPage({ id }: PageProps) {
  const { language } = useLooks().place.view;
  const nodes = use(load(id, language));
  const { english } = useWords(words);
  const { spec } = useWords(parts);
  const titleOf = useDocumentTitle();
  const document = find(id);
  if (!nodes || !document) return <Lost id={id} />;
  return (
    <Doc
      title={titleOf(document)}
      {...(english && isEnglish(id) && { description: english })}
      {...(id && { up: { href: "/spec", label: spec } })}
      places={placesIn(nodes, isEnglish(id) ? "en" : language)}
    >
      <Prose
        nodes={nodes.filter((node) => node[0] !== "h1")}
        language={isEnglish(id) ? "en" : language}
      />
    </Doc>
  );
}
