import { Toast as Base } from "@base-ui/react/toast";
import { XIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button, IconButton } from "./button";

const manager = Base.createToastManager();

export interface ToastOptions {
  /** It went wrong. The message then has the plane of a thing that is wrong, and is read out at once. */
  wrong?: boolean;
  /** Takes back what was done. */
  undo?: { label: string; onUndo: () => void };
}

/** Says that something was done, at the foot, where it was asked for. */
export function toast(words: string, { wrong, undo }: ToastOptions = {}) {
  const id = manager.add({
    description: words,
    type: wrong ? "wrong" : "done",
    priority: wrong ? "high" : "low",
    timeout: undo ? 9000 : 4500,
    actionProps: undo && {
      children: undo.label,
      onClick: () => {
        undo.onUndo();
        manager.close(id);
      },
    },
  });
}

function Messages({ closeLabel }: { closeLabel: string }) {
  const { toasts } = Base.useToastManager();
  return toasts.map((one) => (
    <Base.Root
      key={one.id}
      toast={one}
      className="docket-toast"
      data-plane={one.type === "wrong" ? "state" : "over"}
      data-tone={one.type === "wrong" ? "danger" : undefined}
    >
      <Base.Content className="docket-toast-words">
        <Base.Description />
      </Base.Content>
      {one.actionProps && (
        <Base.Action render={<Button small>{one.actionProps.children}</Button>} />
      )}
      <Base.Close render={<IconButton small quiet label={closeLabel} icon={XIcon} />} />
    </Base.Root>
  ));
}

export interface ToastsProps {
  /** The name of the button that sends a message away. */
  closeLabel?: string;
  /** The application. */
  children: ReactNode;
}

/** The place of the messages. It stands once, around the application. */
export function Toasts({ closeLabel = "Close", children }: ToastsProps) {
  return (
    <Base.Provider toastManager={manager} limit={3}>
      {children}
      <Base.Portal>
        <Base.Viewport className="docket-toasts">
          <Messages closeLabel={closeLabel} />
        </Base.Viewport>
      </Base.Portal>
    </Base.Provider>
  );
}
