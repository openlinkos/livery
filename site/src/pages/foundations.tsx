import { foundations } from "../foundations/names.ts";
import { Plate } from "../foundations/Plate.tsx";
import "../foundations/foundations.css";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { To } from "../parts/To.tsx";
import type { PageProps } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";

const words = copy(
  {
    lead: "What the components share, shown in the style that you wear now. Change the style at the top and every specimen changes with it.",
  },
  { lead: "所有组件共用的东西，用你现在穿的风格展示。在顶部换一套，这里的样张全都跟着换。" },
);

/** What everything else rests on. */
export default function FoundationsPage(_: PageProps) {
  const { language } = useLooks().place.view;
  const { foundations: title } = useWords(parts);
  const { lead } = useWords(words);
  return (
    <Doc title={title} description={lead} wide>
      <ul className="plates">
        {foundations.map((one) => (
          <li key={one.id}>
            <To href={one.href} className="plate-link">
              <Plate of={one.id} />
              <span className="name">
                <strong>{one.title(language)}</strong>
                {one.line(language)}
              </span>
            </To>
          </li>
        ))}
      </ul>
    </Doc>
  );
}
