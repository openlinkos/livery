import { styles as shown } from "@openlinkos/livery-preview/styles";
import type { Language, Paint, StyleSummary } from "../model.ts";
import { chineseJson, readJson } from "./repository.ts";
import { valuesOf } from "./values.ts";

export interface Manifest {
  spec: number;
  id: string;
  name: string;
  version: string;
  summary: string;
  for: string[];
  notFor: string[];
  signature: string;
  decisions: Record<string, string>;
  css: string;
  values: Record<string, string>;
  components: Record<string, string>;
  own: Record<string, { file: string; what: string }>;
  without?: Record<string, string>;
  recipes: Record<string, string>;
  /** What people can do in the style, for every line of spec/capabilities.md. */
  capabilities?: Record<string, "has" | { "stands-in": string } | { "has-not": string }>;
  fonts: { family: string; licence: string; files: string[] }[];
}

/** The sentences of a style.json. A Chinese page takes them from site/content/zh when they are there. */
type Sentences = Pick<Manifest, "summary" | "for" | "notFor" | "signature" | "decisions"> & {
  own: Record<string, string>;
  without: Record<string, string>;
  /** How a style does something in another way, or why it does without. */
  capabilities: Record<string, string>;
};

export const manifestOf = (id: string) => readJson<Manifest>(`styles/${id}/style.json`);

/**
 * The official styles in the order of the preview, where a new one adds its line. A style below version 1.0.0 is not
 * finished: the preview shows it and the site does not.
 */
export const ids = shown
  .map((one) => one.id)
  .filter((id) => !manifestOf(id).version.startsWith("0."));

export function sentencesOf(id: string, language: Language): Sentences & { language: Language } {
  const manifest = manifestOf(id);
  const english: Sentences = {
    summary: manifest.summary,
    for: manifest.for,
    notFor: manifest.notFor,
    signature: manifest.signature,
    decisions: manifest.decisions,
    own: Object.fromEntries(Object.entries(manifest.own).map(([name, one]) => [name, one.what])),
    without: manifest.without ?? {},
    capabilities: Object.fromEntries(
      Object.entries(manifest.capabilities ?? {}).flatMap(([name, one]) =>
        one === "has" ? [] : [[name, "has-not" in one ? one["has-not"] : one["stands-in"]]],
      ),
    ),
  };
  if (language === "en") return { ...english, language: "en" };
  const chinese = chineseJson<Sentences>(`styles/${id}/style.json`);
  return {
    ...english,
    ...chinese,
    decisions: { ...english.decisions, ...chinese.decisions },
    own: { ...english.own, ...chinese.own },
    without: { ...english.without, ...chinese.without },
    capabilities: { ...english.capabilities, ...chinese.capabilities },
    language: chinese.summary ? "zh" : "en",
  };
}

/** Names of the vocabulary whose colours tell two styles apart: what they stand on, and what stands out. */
const telling = ["page", "ground", "data-1", "data-2", "danger-mark", "action"];
const paints = new Map<string, Paint[]>();
export function paintsOf(id: string): Paint[] {
  const known = paints.get(id);
  if (known) return known;
  const { values } = manifestOf(id);
  const all = valuesOf(id, values).flatMap((one) => one.values);
  const found = telling.flatMap((name) => {
    const { light, dark } = all.find((one) => one.name === values[name]) ?? {};
    return light && dark ? [{ name, light, dark }] : [];
  });
  paints.set(id, found);
  return found;
}

export function summaryOf(id: string, language: Language): StyleSummary {
  const { name, version } = manifestOf(id);
  const sentences = sentencesOf(id, language);
  return {
    id,
    name,
    version,
    summary: sentences.summary,
    for: sentences.for,
    language: sentences.language,
    paints: paintsOf(id),
  };
}
