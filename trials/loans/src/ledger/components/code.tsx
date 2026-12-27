import { Check, Copy as CopyIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { copyText } from "../lib/copy";
import { Button } from "./button";

export interface CodeBlockProps {
  /** The path of the file, or what the lines are. */
  name?: string;
  /** What copies them, usually `CopyCode`. */
  action?: ReactNode;
  /** The lines are sentences, such as a text for an agent. A long one goes on in the next line. */
  breaks?: boolean;
  /** The lines. Parts of them can be marked with `CodeWord`. */
  children: ReactNode;
}

/** Lines of code, a command, or what a program prints. A long line goes on past the edge and is scrolled. */
export function CodeBlock({ name, action, breaks, children }: CodeBlockProps) {
  return (
    <figure className="ledger-code" data-breaks={breaks || undefined}>
      {(name || action) && (
        <figcaption>
          {name && <span>{name}</span>}
          {action}
        </figcaption>
      )}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: The keyboard has to reach what is scrolled. */}
      <pre tabIndex={0}>
        <code>{children}</code>
      </pre>
    </figure>
  );
}

/** A part of the code that is read in another way: a remark, a text, or a word of the language. */
export function CodeWord({
  as,
  children,
}: {
  as: "remark" | "text" | "language";
  children: ReactNode;
}) {
  return (
    <span className="ledger-code-word" data-as={as}>
      {children}
    </span>
  );
}

/** Copies the lines of the block that it stands in, and says so for a moment. */
export function CopyCode({ label, copied }: { label: string; copied: string }) {
  const place = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), 1600);
    return () => window.clearTimeout(timer);
  }, [done]);
  const copy = () => {
    const lines = place.current?.closest(".ledger-code")?.querySelector("pre");
    copyText((lines?.textContent ?? "").trimEnd(), lines, () => setDone(true));
  };
  return (
    <span ref={place} className="ledger-code-copy" data-done={done || undefined}>
      <Button small kind="quiet" icon={done ? Check : CopyIcon} onClick={copy}>
        {done ? copied : label}
      </Button>
    </span>
  );
}
