import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../components/button";
import { Callout, Empty, Skeleton } from "../components/record";

/** While a list is on its way: the page is there, and its rows are drawn as high as they will be. */
export function Loading({ label, rows }: { label: string; rows?: number }) {
  return <Skeleton label={label} rows={rows} />;
}

/** When a part could not be loaded: what failed, what is known, and one button that tries again. */
export function Failed({
  title,
  what,
  retry,
}: {
  title: string;
  what: string;
  retry: { label: string; onRetry: () => void };
}) {
  return (
    <Callout tone="danger" action={<Button onClick={retry.onRetry}>{retry.label}</Button>}>
      <strong>{title}</strong>
      <br />
      {what}
    </Callout>
  );
}

/** When nothing is there yet. The action that adds the first one stays where it always is, beside the title. */
export function Nothing({ icon, title, what }: { icon: LucideIcon; title: string; what?: string }) {
  return <Empty icon={icon} title={title} what={what} />;
}

/** When a search or a filter leaves nothing. The button brings everything back. */
export function NoMatch({
  icon,
  title,
  what,
  clear,
}: {
  icon: LucideIcon;
  title: string;
  what?: string;
  clear: { label: string; onClear: () => void };
}) {
  const action: ReactNode = <Button onClick={clear.onClear}>{clear.label}</Button>;
  return <Empty icon={icon} title={title} what={what} action={action} />;
}
