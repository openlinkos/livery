import { createContext, type ReactNode, use } from "react";
import type { Still } from "../islands/showcase.tsx";
import type { Page } from "../model.ts";
import { type Site, wordsOf } from "../site.ts";
import { place } from "../sources/links.ts";

/** What a page needs beside its own content. */
export interface Around {
  site: Site;
  page: Page;
  /** A picture of a screen or a component, when it was taken. */
  picture: (style: string, id: string, device: "desktop" | "phone") => Still | undefined;
}

const Context = createContext<Around | null>(null);
export const AroundPage = ({ value, children }: { value: Around; children: ReactNode }) => (
  <Context value={value}>{children}</Context>
);

export function useAround() {
  const around = use(Context);
  if (!around) throw new Error("A page is rendered inside AroundPage.");
  const { language } = around.page;
  return {
    ...around,
    language,
    words: wordsOf(language),
    to: (path: string) => place(path, language),
  };
}
