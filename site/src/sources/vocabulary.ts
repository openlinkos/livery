import type { Language } from "../model.ts";
import { anchor, plain, sections, tables } from "./markdown.ts";
import { textOf } from "./repository.ts";

export interface Names {
  id: string;
  title: string;
  level: 2 | 3;
  text?: string;
  entries: { name: string; what: string; examples?: string }[];
}

const entriesOf = (markdown: string) =>
  tables(markdown).flatMap((table) =>
    table.rows.map(([name = "", what = "", examples]) => ({
      name: plain(name),
      what,
      ...(examples && { examples }),
    })),
  );
/** What a section says beside its tables. */
const wordsOf = (markdown: string) => markdown.replace(/^\|.*$/gm, "").trim();

/**
 * The names of the vocabulary in the parts of its document: recipes, the groups of the components, states,
 * values. `of` says which of them a part belongs to, by the place that it has in the document.
 */
export function vocabularyOf(language: Language) {
  const text = textOf("spec/vocabulary.md", language);
  const parts = sections(text.markdown).sections;
  const [recipes, components, states, values] = parts;
  if (!recipes || !components || !states || !values)
    throw new Error(
      "spec/vocabulary.md has other sections than recipes, components, states and values.",
    );
  const one = (title: string, level: 2 | 3, markdown: string): Names => {
    const words = wordsOf(markdown);
    return {
      id: anchor(title),
      title,
      level,
      ...(words && { text: words }),
      entries: entriesOf(markdown),
    };
  };
  return {
    language: text.language,
    recipes: one(recipes.title, 2, recipes.markdown),
    components: sections(components.markdown, 3).sections.map((group) =>
      one(group.title, 3, group.markdown),
    ),
    componentsTitle: components.title,
    states: one(states.title, 2, states.markdown),
    values: one(values.title, 2, values.markdown),
  };
}
