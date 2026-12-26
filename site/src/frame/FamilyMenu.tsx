import { Menu, type MenuProps } from "@openlinkos/livery";
import { family } from "../brand/family.ts";
import { useWords } from "../words.ts";

type FamilyMenuProps = Pick<MenuProps, "trigger"> & {
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
};

/** The same entries as on the other sites. */
export default function FamilyMenu({ trigger, open, onOpen }: FamilyMenuProps) {
  const { home, projects, services } = useWords(family);
  return (
    <Menu
      trigger={trigger}
      open={open}
      onOpenChange={onOpen}
      items={[
        { id: "home", ...home },
        ...[projects, services].flatMap(({ title, entries }) =>
          entries.map((entry) => ({ id: entry.href, ...entry, group: title })),
        ),
      ]}
    />
  );
}
