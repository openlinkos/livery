import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { copy } from "../lib/copy";
import { IconButton } from "./button";

export interface CopyProps {
  /** What is copied, and what is seen. */
  value: string;
  /** What the button does, such as "Copy". */
  label: string;
  /** Said when it is done, such as "Copied". */
  done: string;
}

/** A code or an address, and a button that copies it. Where that is not allowed, it is selected. */
export function Copy({ value, label, done }: CopyProps) {
  const [copied, setCopied] = useState(false);
  const code = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <span className="docket-copy">
      <code ref={code}>{value}</code>
      <IconButton
        small
        quiet
        icon={copied ? CheckIcon : CopyIcon}
        label={copied ? done : label}
        onClick={async () => setCopied(await copy(value, code.current))}
      />
      <span role="status" className="docket-unseen">
        {copied ? done : ""}
      </span>
    </span>
  );
}
