/** Matches the words that a person looks for as they are, regardless of case. */
export const patternOf = (words: string) =>
  new RegExp(words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
