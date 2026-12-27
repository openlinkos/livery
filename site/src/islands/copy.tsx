import { Button } from "@openlinkos/livery-style-ledger/components/button.tsx";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

/** Copies a text that stands somewhere else, and says so for a moment. Its width is that of the longer label. */
export function CopyText({
  text,
  label,
  copied,
  kind = "plain",
}: {
  text: string;
  label: string;
  copied: string;
  kind?: "main" | "plain" | "quiet";
}) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), 1800);
    return () => window.clearTimeout(timer);
  }, [done]);
  return (
    <Button
      kind={kind}
      small={kind === "quiet"}
      icon={done ? Check : Copy}
      onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true))}
    >
      <span className="site-either" data-second={done || undefined}>
        <span>{label}</span>
        <span role="status">{copied}</span>
      </span>
    </Button>
  );
}
