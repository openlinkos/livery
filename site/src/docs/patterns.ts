import heads from "../../../docs/spec/patterns.md?parts";
import type { View } from "../place.ts";

/** The patterns of the specification, by the ids of their headings. */
export const patterns = heads
  // For those who write the specification.
  .filter(({ id }) => id !== "adding-a-pattern")
  .map(({ id, en, zh }) => ({
    id,
    title: (language: View["language"]) => (language === "zh-CN" ? (zh ?? en) : en),
  }));
