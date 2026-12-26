import { emptyState } from "@openlinkos/livery-spec/runtime";
import { Button } from "../components/button/Button.tsx";
import { Callout } from "../components/callout/Callout.tsx";
import { EmptyState } from "../components/empty-state/EmptyState.tsx";
import { useMessages } from "../foundation/index.ts";

/** Says that loading failed: in the place of the content, or above what is there from before. */
export function Failure({
  whole,
  busy = false,
  onRetry,
  children,
}: {
  /** There is nothing from before. */
  readonly whole: boolean;
  readonly busy?: boolean;
  readonly onRetry: (() => void) | undefined;
  readonly children: string;
}) {
  const message = useMessages(emptyState);
  if (whole) return <EmptyState reason="failed" title={children} busy={busy} onRetry={onRetry} />;
  const again = onRetry && (
    <Button busy={busy} onPress={() => onRetry()}>
      {message("retry")}
    </Button>
  );
  return (
    <Callout status="danger" actions={again}>
      {children}
    </Callout>
  );
}
