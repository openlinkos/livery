import { Button } from "@openlinkos/livery";
import { lazy, Suspense, useState } from "react";
import { family } from "../brand/family.ts";
import { Soon } from "../parts/Soon.tsx";
import { useWords } from "../words.ts";

const load = () => import("./FamilyMenu.tsx");
const FamilyMenu = lazy(load);

/** The way to the other sites of the family. The list comes when somebody is about to open it. */
export function Family() {
  const { menu } = useWords(family);
  const [open, setOpen] = useState<boolean>();
  const button = (press?: () => void) => (
    <Button emphasis="quiet" {...(press && { onPress: press })}>
      {menu}
    </Button>
  );
  return (
    <Soon className="head-family" load={load}>
      {open === undefined ? (
        button(() => setOpen(true))
      ) : (
        <Suspense fallback={button(() => {})}>
          <FamilyMenu trigger={button()} open={open} onOpen={setOpen} />
        </Suspense>
      )}
    </Soon>
  );
}
