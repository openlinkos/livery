import { use } from "react";
import { type Pattern, patternsIn } from "../docs/pattern.ts";
import { patterns } from "../docs/patterns.ts";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { Shot } from "../parts/Shot.tsx";
import { To } from "../parts/To.tsx";
import type { PageProps } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";
import "../docs/pattern.css";

const words = copy(
  {
    lead: `${patterns.length} questions that every product has to answer, each with the components that answer it and with screens where one can try it.`,
  },
  {
    lead: `每个产品都要回答的 ${patterns.length} 个问题。每一篇写清用哪些组件、怎么配合，并附上能直接操作的界面。`,
  },
);

export const load = (_: string, language: Parameters<typeof patternsIn>[0]) => patternsIn(language);

/** The patterns, each with its question and what the answer looks like. */
export default function PatternsPage(_: PageProps) {
  const { place } = useLooks();
  const { language, style } = place.view;
  const { patterns: title } = useWords(parts);
  const { lead } = useWords(words);
  const found = use(patternsIn(language));
  const entry = ({ id, title, question, screens: [screen] }: Pattern, place: number) => (
    <li key={id}>
      <To href={`/patterns/${id}`} className="tile">
        {screen && <Shot kind="small" screen={screen} style={style} alt="" first={place < 4} />}
        <span>
          <strong>{title}</strong> {question}
        </span>
      </To>
    </li>
  );
  return (
    <Doc title={title} description={lead} wide>
      <ul className="tiles">{found.map(entry)}</ul>
    </Doc>
  );
}
