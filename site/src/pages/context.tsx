import { createContext, type ReactNode, use } from "react";
import type { Still } from "../islands/still.tsx";
import type { Page } from "../model.ts";
import { type Site, wordsOf } from "../site.ts";
import { place } from "../sources/links.ts";

/** What a page needs beside its own content. */
/**
 * The window of a laptop, of the demonstration or of a phone, and smaller pictures for a card. A sheet has several
 * screens, and its name instead of theirs.
 */
export type PictureSize = "desktop" | "demo" | "demo-phone" | "half" | "phone" | "hand" | "sheet";

export interface Around {
  site: Site;
  page: Page;
  /** A picture of a screen or a component, when it was taken. */
  picture: (style: string, id: string, size: PictureSize) => Still | undefined;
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
