import { Drawer, type DrawerProps, NavList, Stack } from "@openlinkos/livery";
import { family } from "../brand/family.ts";
import { useNavOf } from "../docs/nav.ts";
import { useLooks } from "../looks.ts";
import { areaOf, type Route } from "../routes.ts";
import { parts, useWords } from "../words.ts";
import { areas } from "./Header.tsx";

type SiteDrawerProps = Pick<DrawerProps, "trigger" | "title"> & {
  readonly route: Route;
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
};

/** In a narrow window: the areas, the pages of the one that is open, and the rest of the family. */
export default function SiteDrawer({ route, title, trigger, open, onOpen }: SiteDrawerProps) {
  const names = useWords(parts);
  const { menu, projects } = useWords(family);
  const { path } = useLooks().place;
  const area = areaOf(route);
  const pages = useNavOf(route);
  const ways = areas.map(([id, href]) => ({ id, label: names[id], href }));
  return (
    <Drawer title={title} trigger={trigger} open={open} onOpenChange={onOpen} width="narrow">
      <Stack gap="section">
        <NavList label={title} items={ways} {...(area && { current: area })} />
        {area && pages.length > 0 && <NavList label={names[area]} items={pages} current={path} />}
        <NavList
          label={menu}
          items={projects.entries.map((entry) => ({
            id: entry.href,
            ...entry,
            group: projects.title,
          }))}
        />
      </Stack>
    </Drawer>
  );
}
