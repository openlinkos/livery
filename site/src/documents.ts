import type { View } from "./place.ts";
import type { Node } from "./tree.ts";

type Tree = readonly Node[];

type Language = View["language"];

// The options have to stand in each call: the build reads them there.
const spec = {
  en: import.meta.glob<Tree>("../../docs/spec/*.md", { query: "?tree", import: "default" }),
  "zh-CN": import.meta.glob<Tree>("../../docs/spec/*.md", { query: "?tree-zh", import: "default" }),
};
const titles = import.meta.glob<string>("../../docs/spec/*.md", {
  query: "?title",
  import: "default",
  eager: true,
});
const components = {
  en: import.meta.glob<Tree>("../../docs/components/*.md", { query: "?tree", import: "default" }),
  "zh-CN": import.meta.glob<Tree>("../../docs/components/*.md", {
    query: "?tree-zh",
    import: "default",
  }),
};

/** In the order in which one reads them. One that is not named here comes after these. */
const order = [
  "README",
  "conventions",
  "layout",
  "patterns",
  "catalogue",
  "tokens",
  "style-package",
  "motion",
  "conformance",
  "component-page",
  "moving-a-product",
  "decisions",
];
const rank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);

export interface SpecDocument {
  /** The end of its address: `tokens`. That of the first one is empty. */
  readonly id: string;
  readonly title: string;
  readonly load: (language: Language) => Promise<Tree>;
}

/** The documents of the specification. */
export const specification: readonly SpecDocument[] = Object.entries(titles)
  .map(([file, title]) => ({ name: file.replace(/^.*\/|\.md$/g, ""), file, title }))
  .sort((one, other) => rank(one.name) - rank(other.name))
  .map(({ name, file, title }) => ({
    id: name === "README" ? "" : name,
    title,
    load: (language) => spec[language][file]?.() ?? Promise.resolve([]),
  }));

/** The page of a component in the documentation. */
export const pageOfComponent = (id: string, language: Language): Promise<Tree> =>
  components[language][`../../docs/components/${id}.md`]?.() ?? Promise.resolve([]);

/** Loads something once for each name. `use` needs the same promise every time. */
export function once<Value, Asked extends readonly string[]>(
  load: (...asked: Asked) => Promise<Value>,
): (...asked: Asked) => Promise<Value> {
  const found = new Map<string, Promise<Value>>();
  return (...asked) => {
    const key = asked.join(" ");
    const promise = found.get(key) ?? load(...asked);
    found.set(key, promise);
    return promise;
  };
}
