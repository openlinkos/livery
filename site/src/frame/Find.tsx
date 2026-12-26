import { IconButton } from "@openlinkos/livery";
import { lazy, Suspense, useEffect, useState } from "react";
import { copy, useWords } from "../words.ts";

const words = copy({ find: "Find something" }, { find: "查找" });

const load = () => import("./Finder.tsx");
const Finder = lazy(load);

/** The button of the search. What it opens, and the list of all there is, come when it is pressed. */
export function Find() {
  const { find } = useWords(words);
  const [open, setOpen] = useState<boolean>();
  useEffect(() => {
    // The same keys as in the palette, which listens to them itself once it is there.
    const listen = (event: KeyboardEvent) => {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey) || open !== undefined) return;
      event.preventDefault();
      setOpen(true);
    };
    addEventListener("keydown", listen);
    return () => removeEventListener("keydown", listen);
  }, [open]);
  const button = <IconButton icon="search" label={find} onPress={() => setOpen(true)} />;
  if (open === undefined) return button;
  return (
    <Suspense fallback={button}>
      <Finder trigger={<IconButton icon="search" label={find} />} open={open} onOpen={setOpen} />
    </Suspense>
  );
}
