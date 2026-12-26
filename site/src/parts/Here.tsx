import { useEffect, useState } from "react";
import { copy, useWords } from "../words.ts";

const words = copy({ here: "On this page" }, { here: "本页内容" });

/** A part of the page that one can go to. */
export interface Place {
  readonly id: string;
  readonly title: string;
  /** When it is not the language of the page: some documents are in English only. */
  readonly lang?: string;
}

/** What is on the page, and which of it one is reading. */
export function Here({ places }: { readonly places: readonly Place[] }) {
  const { here } = useWords(words);
  const [current, setCurrent] = useState<string>();
  const key = places.map(({ id }) => id).join();
  useEffect(() => {
    const parts = key.split(",").flatMap((id) => document.getElementById(id) ?? []);
    const above = new Set<Element>();
    // A part is read from when its head has gone past the first third of the window.
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) above.add(target);
          else above.delete(target);
        }
        setCurrent(parts.filter((part) => above.has(part)).at(-1)?.id);
      },
      // Upwards without an end, so that a jump over a part is noticed as well.
      { rootMargin: "1000000px 0px -66% 0px" },
    );
    for (const part of parts) watcher.observe(part);
    return () => watcher.disconnect();
  }, [key]);
  if (places.length < 2) return <div className="doc-here" />;
  return (
    <nav className="doc-here" aria-label={here}>
      <p>{here}</p>
      <ul>
        {places.map(({ id, title, lang }) => (
          <li key={id}>
            <a href={`#${id}`} lang={lang} aria-current={id === current ? "true" : undefined}>
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
