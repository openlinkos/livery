import { IconButton } from "@openlinkos/livery";
import { lazy, Suspense, useEffect, useState } from "react";
import { useLooks } from "../looks.ts";
import { Soon } from "../parts/Soon.tsx";
import type { Route } from "../routes.ts";
import { copy, useWords } from "../words.ts";

const words = copy({ menu: "Menu" }, { menu: "菜单" });

const load = () => import("./SiteDrawer.tsx");
const SiteDrawer = lazy(load);

/** In a narrow window the areas stand behind this button. */
export function SiteMenu({ route }: { readonly route: Route }) {
  const { menu } = useWords(words);
  const { path } = useLooks().place;
  const [open, setOpen] = useState<boolean>();
  // It has led somewhere.
  useEffect(() => setOpen((is) => is && false), [path]);
  const button = (press?: () => void) => (
    <IconButton icon="menu" label={menu} emphasis="quiet" {...(press && { onPress: press })} />
  );
  return (
    <Soon className="head-menu" load={load}>
      {open === undefined ? (
        button(() => setOpen(true))
      ) : (
        <Suspense fallback={button(() => {})}>
          <SiteDrawer route={route} title={menu} trigger={button()} open={open} onOpen={setOpen} />
        </Suspense>
      )}
    </Soon>
  );
}
