import { Toast as Base } from "@base-ui/react/toast";
import { CircleCheck, CircleX, Info, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button, IconButton } from "./button";

export type ToastTone = "success" | "danger" | "info";

const manager = Base.createToastManager();
const icons = { success: CircleCheck, danger: CircleX, info: Info };

/** Says that something happened, after it did. With `undo` it also takes it back. */
export function toast(
  words: string,
  {
    tone = "success",
    undo,
  }: { tone?: ToastTone; undo?: { label: string; onUndo: () => void } } = {},
) {
  const id = manager.add({
    description: words,
    type: tone,
    priority: tone === "danger" ? "high" : "low",
    timeout: undo ? 8000 : 4500,
    actionProps: undo && {
      children: undo.label,
      onClick: () => {
        undo.onUndo();
        manager.close(id);
      },
    },
  });
}

function List({ closeLabel }: { closeLabel: string }) {
  const { toasts } = Base.useToastManager();
  return toasts.map((one) => {
    const Icon = icons[(one.type as ToastTone) ?? "info"] ?? Info;
    return (
      <Base.Root key={one.id} toast={one} className="ledger-toast">
        <Icon className="ledger-icon" aria-hidden />
        <Base.Content className="ledger-toast-words">
          <Base.Description />
        </Base.Content>
        {one.actionProps && (
          <Base.Action
            render={
              <Button small kind="quiet">
                {one.actionProps.children}
              </Button>
            }
          />
        )}
        <Base.Close render={<IconButton label={closeLabel} icon={X} />} />
      </Base.Root>
    );
  });
}

/** The place of the messages. It stands once, around the application. */
export function Toasts({
  label,
  closeLabel,
  children,
}: {
  /** What the messages are called, for a screen reader. */
  label: string;
  /** The name of the button that sends one away. */
  closeLabel: string;
  children: ReactNode;
}) {
  return (
    <Base.Provider toastManager={manager} limit={3}>
      {children}
      <Base.Portal>
        <Base.Viewport className="ledger-toasts" aria-label={label}>
          <List closeLabel={closeLabel} />
        </Base.Viewport>
      </Base.Portal>
    </Base.Provider>
  );
}
