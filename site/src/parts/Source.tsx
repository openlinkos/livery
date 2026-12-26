import type { ReactNode } from "react";
import "./source.css";

const signs =
  /(?<note>\/\/[^\n]*)|(?<text>"[^"\n]*")|(?<word>\b(?:import|from|export|function|return|const|type)\b)|(?<tag>(?<=<\/?)[A-Z]\w*)/g;

/** What a line of code is made of, so that its words can be told apart. */
function pieces(line: string): readonly { readonly text: string; readonly kind?: string }[] {
  const found: { text: string; kind?: string }[] = [];
  let end = 0;
  for (const match of line.matchAll(signs)) {
    const [kind] = Object.entries(match.groups ?? {}).find(([, text]) => text) ?? [];
    if (match.index > end) found.push({ text: line.slice(end, match.index) });
    found.push({ text: match[0], ...(kind && { kind }) });
    end = match.index + match[0].length;
  }
  if (end < line.length) found.push({ text: line.slice(end) });
  return found;
}

interface SourceProps {
  readonly children: string;
  readonly label: string;
}

interface ListingProps {
  readonly label: string;
  readonly className?: string;
  readonly children: ReactNode;
}

/** A block of what a machine wrote. */
export const Listing = ({ label, className = "source", children }: ListingProps) => (
  // It moves sideways in itself, and the keyboard has to reach it for that.
  // biome-ignore lint/a11y/noNoninteractiveTabindex: see above.
  <section className={className} tabIndex={0} dir="ltr" aria-label={label}>
    <pre>
      <code>{children}</code>
    </pre>
  </section>
);

/** What a style sheet may look for on a line. */
type Marks = Readonly<Record<`data-${string}`, boolean | undefined>>;
type LineProps = Marks & { readonly children: string };

/** One line of code, its words told apart. */
export const Line = ({ children, ...marks }: LineProps) => (
  <span className="source-line" {...marks}>
    {pieces(children).map(({ text, kind }, place) => (
      <span key={place} className={kind && `source-${kind}`}>
        {text}
      </span>
    ))}
    {"\n"}
  </span>
);

/** Code to look at. What one copies stands in a `CodeBlock` of Livery. */
export const Source = ({ children, label }: SourceProps) => (
  <Listing label={label}>
    {children.split("\n").map((line, index) => (
      <Line key={index}>{line}</Line>
    ))}
  </Listing>
);
