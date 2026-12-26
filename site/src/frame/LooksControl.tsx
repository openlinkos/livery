import { IconButton } from "@openlinkos/livery";
import type { IconName } from "@openlinkos/livery-spec/runtime";
import { lazy, Suspense, useState } from "react";
import { useLooks } from "../looks.ts";
import type { View } from "../place.ts";
import { copy, useWords } from "../words.ts";

const words = copy({ title: "How it looks" }, { title: "外观" });

const load = () => import("./LooksPanel.tsx");
const LooksPanel = lazy(load);

const icons = { auto: "system", light: "light", dark: "dark" } as const satisfies Record<
  View["mode"],
  IconName
>;

/**
 * Changes how the site looks: the style, light and dark, the language and the rest. What it opens is
 * fetched when somebody is about to press it.
 */
export function LooksControl() {
  const { view } = useLooks().place;
  const { title } = useWords(words);
  const [open, setOpen] = useState<boolean>();
  const icon = icons[view.mode];
  const button = (
    <IconButton icon={icon} label={title} emphasis="quiet" onPress={() => setOpen(true)} />
  );
  return (
    <aside className="looks" aria-label={title} onPointerOver={load} onFocus={load}>
      {open === undefined ? (
        button
      ) : (
        <Suspense fallback={button}>
          <LooksPanel
            trigger={<IconButton icon={icon} label={title} emphasis="quiet" />}
            open={open}
            onOpen={setOpen}
          />
        </Suspense>
      )}
    </aside>
  );
}
