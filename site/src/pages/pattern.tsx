import { use, useState } from "react";
import { patternsIn } from "../docs/pattern.ts";
import { screenOf, useScreenName } from "../gallery/names.ts";
import { opens } from "../gallery/opens.ts";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { Live } from "../parts/Live.tsx";
import "../parts/example.css";
import { Prose } from "../parts/Prose.tsx";
import { Shot } from "../parts/Shot.tsx";
import { To } from "../parts/To.tsx";
import type { PageProps } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";
import Lost from "./lost.tsx";
import "../docs/pattern.css";

const words = copy(
  {
    screens: "Where it is used",
    open: "Open it in the whole window",
    others: "Other patterns",
    before: "Previous",
    after: "Next",
  },
  {
    screens: "用在哪里",
    open: "用整个窗口打开",
    others: "其他模式",
    before: "上一个",
    after: "下一个",
  },
);

export const load = (_: string, language: Parameters<typeof patternsIn>[0]) => patternsIn(language);

/** One pattern: the screen that shows it, to be used, and what holds for it. */
export default function PatternPage({ id }: PageProps) {
  const { place } = useLooks();
  const { language, style } = place.view;
  const found = use(patternsIn(language));
  const { patterns: all } = useWords(parts);
  const { screens: where, open, others, before, after } = useWords(words);
  const nameOf = useScreenName();
  const at = found.findIndex((pattern) => pattern.id === id);
  const pattern = found[at];
  const [picked, setPicked] = useState<{ readonly of: string; readonly screen: string }>();
  if (!pattern) return <Lost id={id} />;
  const { title, question, screens, nodes } = pattern;
  const current = (picked?.of === id ? picked.screen : undefined) ?? screens[0] ?? "";
  const told = (one: string) => {
    const screen = screenOf(one);
    return screen ? nameOf(screen) : undefined;
  };
  const lead = (label: string, one: (typeof found)[number] | undefined) =>
    one && (
      <To href={`/patterns/${one.id}`}>
        <small>{label}</small>
        {one.title}
      </To>
    );
  return (
    <Doc title={title} description={question} up={{ href: "/patterns", label: all }} wide>
      <section className="pattern-shown" aria-label={where}>
        <Live
          key={current}
          path={`/pages/console/${current}`}
          label={told(current)?.full ?? ""}
          isAwake={opens.has(current)}
        />
        <p className="pattern-told">
          <span>
            <strong>{told(current)?.full}</strong> {told(current)?.shows}
          </span>
          <To href={`/pages/console/${current}`} className="more-link">
            {open}
          </To>
        </p>
        {screens.length > 1 && (
          <ul className="pattern-screens">
            {screens.map((one) => (
              <li key={one}>
                <button
                  type="button"
                  className="tile"
                  aria-pressed={one === current}
                  onClick={() => setPicked({ of: id, screen: one })}
                >
                  <Shot kind="small" screen={one} style={style} alt="" sizes="12rem" />
                  <span>{told(one)?.full}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Prose nodes={nodes} language={language} />
      <nav className="others" aria-label={others}>
        {lead(before, found[at - 1])}
        {lead(after, found[at + 1])}
      </nav>
    </Doc>
  );
}
