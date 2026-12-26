import type { ReactNode } from "react";

/** A text that is read from its beginning: headings, paragraphs, lists, tables and code, as plain elements. */
export function Prose({ children }: { children: ReactNode }) {
  return <div className="ledger-prose">{children}</div>;
}

export interface ProseHeadingProps {
  level: 2 | 3 | 4;
  id: string;
  children: ReactNode;
}

/** A heading that is a link to itself, so that one can point to a part of the text. */
export function ProseHeading({ level, id, children }: ProseHeadingProps) {
  const Heading = `h${level}` as const;
  return (
    <Heading id={id}>
      <a href={`#${id}`} className="ledger-prose-anchor">
        {children}
      </a>
    </Heading>
  );
}

/** A table in a text. It is as wide as its text needs, and scrolls by itself when the page is narrower. */
export function ProseTable({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: The keyboard has to reach what is scrolled.
    <section className="ledger-prose-table" aria-label={label} tabIndex={0}>
      <table>{children}</table>
    </section>
  );
}
