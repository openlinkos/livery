"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import {
  type DrawerProps,
  drawer,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { Trigger, useNarrowerThan } from "../../foundation/index.ts";
import { useLastOutside, useSheet } from "../../overlays/index.ts";
import { SheetContent, useSheetRoot } from "../../overlays/sheet-content.tsx";

export function Drawer(props: DrawerProps) {
  const { title, description, children, actions, trigger, width, ref, ...own } = withDefaults(
    drawer,
    props,
  );
  const sheet = useSheet(own);
  const { root, attributes } = useSheetRoot(ref);
  const lastOutside = useLastOutside(root, sheet.shown);
  // Where it fills the window there is no page beside it that could be used.
  const modal = useNarrowerThan("narrow");
  return (
    <BaseDrawer.Root
      open={sheet.shown}
      onOpenChange={sheet.request}
      modal={modal}
      disablePointerDismissal
      swipeDirection={useDirection() === "rtl" ? "left" : "right"}
    >
      {trigger && (
        <BaseDrawer.Trigger render={(given) => <Trigger {...given}>{trigger}</Trigger>} />
      )}
      <BaseDrawer.Portal>
        <BaseDrawer.Viewport>
          <BaseDrawer.Popup
            {...rootAttributes(drawer, { width })}
            {...attributes}
            finalFocus={() => (lastOutside.current?.isConnected ? lastOutside.current : true)}
            // `Content` leaves the mouse free to mark text. Only a finger swipes.
            render={<BaseDrawer.Content />}
            // It follows the finger, and moves by itself only when that lets go.
            style={({ swiping }) => (swiping ? { transition: "none" } : undefined)}
          >
            <SheetContent
              definition={drawer}
              sheet={sheet}
              Title={BaseDrawer.Title}
              Description={BaseDrawer.Description}
              changes
              title={title}
              description={description}
              actions={actions}
            >
              {children}
            </SheetContent>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}
