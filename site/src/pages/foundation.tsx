import { use } from "react";
import { once } from "../documents.ts";
import { foundations } from "../foundations/names.ts";
import { Others } from "../foundations/Others.tsx";
import type { Topic } from "../foundations/topic.tsx";
import "../foundations/foundations.css";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import type { PageProps } from "../routes.ts";
import { valuesOf } from "../style/values.ts";
import { styles } from "../styles.ts";
import { parts, useWords } from "../words.ts";
import Lost from "./lost.tsx";

const files = import.meta.glob<Topic>("../foundations/topics/*.tsx", { import: "topic" });

export const load = once(async (id: string) => {
  // Its values stand beside the specimens, and are not to come later.
  void Promise.all(styles.map(({ name }) => valuesOf(name)));
  return files[`../foundations/topics/${id}.tsx`]?.();
});

/** One foundation: what holds, and the style that one wears as an example of it. */
export default function FoundationPage({ id }: PageProps) {
  const topic = use(load(id));
  const { language, style } = useLooks().place.view;
  const { foundations: all } = useWords(parts);
  const own = foundations.find((one) => one.id === id);
  if (!own || !topic) return <Lost id={id} />;
  const shown = topic(language, style);
  return (
    <Doc
      title={own.title(language)}
      description={own.line(language)}
      up={{ href: "/foundations", label: all }}
      places={shown}
    >
      {shown.map(({ id: part, title, about, body }) => (
        <section key={part} id={part} className="part" aria-label={title}>
          <div className="part-head">
            <h2>{title}</h2>
            {about && <p>{about}</p>}
          </div>
          {body}
        </section>
      ))}
      <Others id={id} />
    </Doc>
  );
}
