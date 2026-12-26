import { createContext, useContext } from "react";

/** The same words in both languages. A project with more of them keeps them where its translators work. */
export interface Copy<Words> {
  readonly en: Words;
  readonly zh: Words;
}

export const copy = <Words>(en: Words, zh: NoInfer<Words>): Copy<Words> => ({ en, zh });

export const LocaleContext = createContext("en");

/** The words of a page in the language of the reader. */
export function useWords<Words>({ en, zh }: Copy<Words>): Words {
  return useContext(LocaleContext).startsWith("zh") ? zh : en;
}

/** A number in a sentence. English and Chinese write it alike. */
export const number = new Intl.NumberFormat("en").format;
