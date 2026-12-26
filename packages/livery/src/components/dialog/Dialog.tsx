"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import {
  type DialogProps,
  dialog,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { keepInside, Trigger } from "../../foundation/index.ts";
import { useSheet } from "../../overlays/index.ts";
import { SheetContent, useSheetRoot } from "../../overlays/sheet-content.tsx";

export function Dialog(props: DialogProps) {
  const { title, description, children, actions, trigger, width, shownOnce, ref, ...own } =
    withDefaults(dialog, props);
  const sheet = useSheet(own);
  const { attributes } = useSheetRoot(ref);
  return (
    <BaseDialog.Root
      open={sheet.shown}
      onOpenChange={sheet.request}
      disablePointerDismissal={shownOnce}
    >
      {trigger && (
        <BaseDialog.Trigger render={(given) => <Trigger {...given}>{trigger}</Trigger>} />
      )}
      <BaseDialog.Portal>
        <BaseDialog.Backdrop {...partAttributes(dialog, "scrim")} {...keepInside} forceRender />
        <BaseDialog.Popup {...rootAttributes(dialog, { width })} {...attributes}>
          <SheetContent
            definition={dialog}
            sheet={sheet}
            Title={BaseDialog.Title}
            Description={BaseDialog.Description}
            title={title}
            description={description}
            actions={actions}
          >
            {children}
          </SheetContent>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
