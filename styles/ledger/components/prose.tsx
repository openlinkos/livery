import type { ReactNode } from "react";

/** A text that is read from its beginning: headings, paragraphs, lists, tables and code, as plain elements. A part in another language is a `Prose` of its own, with `lang`. */
export function Prose({ lang, children }: { lang?: string; children: ReactNode }) {
  return (
    <div className="ledger-prose" lang={lang}>
      {children}
    </div>
  );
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

export interface ProseTableProps {
  /** What the table is about. */
  label: string;
  /** On a phone each row becomes a short list. Every cell then says its column in `data-label`. For more than three columns. */
  stacks?: boolean;
  children: ReactNode;
}

/** A table in a text. It is as wide as its text needs, and scrolls by itself when the page is narrower. */
export function ProseTable({ label, stacks, children }: ProseTableProps) {
  return (
    <section
      className="ledger-prose-table"
      data-stacks={stacks || undefined}
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: The keyboard has to reach what is scrolled.
      tabIndex={0}
    >
      <table>{children}</table>
    </section>
  );
}
