import { Icon } from "@openlinkos/livery";
import { type ComponentName, components, hyphenate } from "@openlinkos/livery-spec";
import { type ReactNode, use } from "react";
import { exampleTitles, summaries } from "../docs/chinese.ts";
import { Snippet, snippetsOf } from "../docs/Snippet.tsx";
import { once, pageOfComponent } from "../documents.ts";
import type { Example as Shown } from "../example.ts";
import { examples } from "../examples.generated.ts";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { Example } from "../parts/Example.tsx";
import { Prose, placesIn } from "../parts/Prose.tsx";
import { To } from "../parts/To.tsx";
import type { View } from "../place.ts";
import type { PageProps } from "../routes.ts";
import type { Element, Node } from "../tree.ts";
import { copy, parts, useWords } from "../words.ts";
import "../room.css";
import Lost from "./lost.tsx";

const names = Object.keys(components) as ComponentName[];

const words = copy(
  {
    others: "Other components",
    before: "Previous",
    after: "Next",
    more: "Every state and size",
    use: "Do",
    not: "Do not",
  },
  {
    others: "其他组件",
    before: "上一个",
    after: "下一个",
    more: "各种状态和尺寸",
    use: "该做",
    not: "不该做",
  },
);

const codes = import.meta.glob<readonly string[]>("../components/*.tsx", {
  query: "?code",
  import: "default",
});

export const load = once(async (id, language: View["language"]) => {
  const name = names.find((one) => hyphenate(one) === id);
  if (!name) return;
  const [{ examples: shown }, nodes, snippets] = await Promise.all([
    examples[name](),
    pageOfComponent(id, language),
    snippetsOf(id),
  ]);
  return { name, shown, snippets, parts: partsOf(nodes) };
});

/** The parts of the page of a component, by the ids of their headings: each has all of them. */
function partsOf(nodes: readonly Node[]): Readonly<Record<string, readonly Node[]>> {
  const found: Record<string, Node[]> = {};
  let part: Node[] = [];
  for (const node of nodes) {
    if (node[0] === "h2" && typeof node !== "string") found[node[1]?.id ?? ""] = part = [];
    part.push(node);
  }
  return found;
}

/** Everything about a component: at work, when to use it, and how. */
export default function ComponentPage({ id }: PageProps) {
  const { language } = useLooks().place.view;
  const found = use(load(id, language));
  const { others, before, after, more } = useWords(words);
  const { components: all } = useWords(parts);
  if (!found) return <Lost id={id} />;
  const { name, shown, snippets, parts: all_ } = found;
  const place = names.indexOf(name);
  const isChinese = language === "zh-CN";
  const lead = (label: string, one: ComponentName | undefined) =>
    one && (
      <To href={`/components/${hyphenate(one)}`}>
        <small>{label}</small>
        {one}
      </To>
    );
  const show = ({ title, Show }: Shown, index: number) => (
    <Example
      key={title}
      title={isChinese ? (exampleTitles[title] ?? title) : title}
      code={async () => (await codes[`../components/${id}.tsx`]?.())?.[index] ?? ""}
    >
      <div className="row">
        <Show />
      </div>
    </Example>
  );
  const prose = (...ids: readonly string[]) => (
    <Prose
      nodes={ids.flatMap((one) => all_[one] ?? [])}
      language={language}
      show={(example, code) => <Snippet name={example} module={snippets[example]} code={code} />}
    />
  );
  const [first, ...rest] = shown;
  const order = ["when-to-use", "when-not-to-use", "examples", "more", "props", "content"];
  const reference = ["states", "keyboard", "accessibility"];
  const last = ["do-and-do-not", "for-styles"];
  const places = [...order, ...reference, ...last].flatMap((one) =>
    one === "more"
      ? rest.length > 0
        ? [{ id: one, title: more }]
        : []
      : placesIn(all_[one] ?? [], language),
  );
  return (
    <Doc
      title={name}
      description={isChinese ? summaries[name] : components[name].summary}
      up={{ href: "/components", label: all }}
      places={places}
    >
      {first && show(first, 0)}
      {prose("when-to-use", "when-not-to-use")}
      {prose("examples")}
      {rest.length > 0 && (
        <section id="more" className="part" aria-label={more}>
          <h2>{more}</h2>
          {rest.map((one, index) => show(one, index + 1))}
        </section>
      )}
      {prose("props", "content", ...reference)}
      <Rules nodes={all_["do-and-do-not"] ?? []} language={language} />
      {prose("for-styles")}
      <nav className="others" aria-label={others}>
        {lead(before, names[place - 1])}
        {lead(after, names[place + 1])}
      </nav>
    </Doc>
  );
}

interface RulesProps {
  readonly nodes: readonly Node[];
  readonly language: string;
}

/** What to do, and beside it what not. The code to it stands below. */
function Rules({ nodes, language }: RulesProps) {
  const say = useWords(words);
  const isKind = (kind: string) => (node: Node) =>
    typeof node !== "string" && node[0] === "li" && (node[1]?.kind ?? "do") === kind;
  const entries = nodes.flatMap((node) => (node[0] === "ul" ? (node as Element)[2] : []));
  const list = (kind: "do" | "not", title: string): ReactNode => (
    <section className="rules-one" data-kind={kind}>
      <h3>
        <Icon name={kind === "do" ? "check" : "close"} />
        {title}
      </h3>
      <Prose nodes={[["ul", null, entries.filter(isKind(kind))]]} language={language} />
    </section>
  );
  return (
    <section className="part">
      <Prose nodes={nodes.slice(0, 1)} language={language} />
      <div className="rules">
        {list("do", say.use)}
        {list("not", say.not)}
      </div>
      <Prose nodes={nodes.slice(1).filter((node) => node[0] !== "ul")} language={language} />
    </section>
  );
}
