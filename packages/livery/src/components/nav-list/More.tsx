"use client";

import { type NavListProps, navList } from "@openlinkos/livery-spec/runtime";
import { useState } from "react";
import { useMessages } from "../../foundation/index.ts";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Popover } from "../popover/Popover.tsx";
import { Following } from "./following.ts";
import { NavList } from "./NavList.tsx";

/** The entries for which there is no room in a row, behind a button at its end. */
export function More({ items }: Pick<NavListProps, "items">) {
  const message = useMessages(navList);
  const [open, setOpen] = useState(false);
  const waiting = items.reduce((sum, { count = 0 }) => sum + count, 0);
  return (
    <Popover
      trigger={<IconButton icon="more" label={message("more")} count={waiting} emphasis="quiet" />}
      open={open}
      onOpenChange={setOpen}
    >
      <Following value={() => setOpen(false)}>
        <NavList label={message("more")} items={items} />
      </Following>
    </Popover>
  );
}
