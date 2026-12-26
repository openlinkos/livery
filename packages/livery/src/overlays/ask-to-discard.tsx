import { confirmDialog } from "@openlinkos/livery-spec/runtime";
import { ConfirmDialog } from "../components/confirm-dialog/ConfirmDialog.tsx";
import { useMessages } from "../foundation/index.ts";
import type { useSheet } from "./sheet.ts";

/** Asked before a dialog or drawer closes over something that a person entered. */
export function AskToDiscard({ sheet }: { readonly sheet: ReturnType<typeof useSheet> }) {
  const message = useMessages(confirmDialog);
  return (
    <ConfirmDialog
      title={message("discardTitle")}
      description={message("discardDescription")}
      action={message("discard")}
      cancel={message("keep")}
      open={sheet.asking}
      onOpenChange={sheet.setAsking}
      onConfirm={sheet.discard}
    />
  );
}
