import { Amount, type TimelineProps } from "@openlinkos/livery";
import { useWords } from "./copy.ts";
import type { MonitorEntry } from "./data/monitors.ts";
import { happeningWords } from "./words/happenings.ts";

const statusOf = { recovered: "success", slow: "warning", down: "danger" } as const;

/** The entries of a monitor as a `Timeline` takes them. */
export function useHappenings(entries: readonly MonitorEntry[]): TimelineProps["items"] {
  const words = useWords(happeningWords);
  return entries.map(({ id, at, by, event }) => ({
    id,
    at,
    label: words.title(event),
    ...(by && { by: { label: by.name, kind: by.kind } }),
    ...(event.kind in statusOf && { status: statusOf[event.kind as keyof typeof statusOf] }),
    ...(event.kind === "deployed" && { icon: "package" as const, href: "/runs/2140" }),
    ...(event.kind === "changed" && { icon: "settings" as const }),
    ...(event.kind === "recovered" && {
      description: (
        <>
          {words.after} <Amount value={event.after} measure="seconds" />
        </>
      ),
    }),
  }));
}
