import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as Base } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { type FormEvent, type ReactNode, useRef } from "react";
import { join } from "../lib/join";
import { isFilledIn } from "../lib/required";
import { Button, IconButton } from "./button";

export interface DialogProps {
  open: boolean;
  /** Called by Escape, by the close button and by a press beside the dialog. */
  onClose: () => void;
  title: string;
  note?: ReactNode;
  /** The actions, the main one last. */
  foot?: ReactNode;
  wide?: boolean;
  /** The name of the close button. */
  closeLabel: string;
  /**
   * With this the dialog is a form: it opens with the focus in its first field, and Enter sends it. It is not called
   * while a Field with `required` is empty.
   */
  onSubmit?: () => void;
  children: ReactNode;
}

export function Dialog({
  open,
  onClose,
  title,
  note,
  foot,
  wide,
  closeLabel,
  onSubmit,
  children,
}: DialogProps) {
  const whole = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const inside = (
    <>
      <header className="ledger-dialog-head">
        <div>
          <Base.Title className="ledger-dialog-title">{title}</Base.Title>
          {note && <Base.Description className="ledger-dialog-note">{note}</Base.Description>}
        </div>
        <IconButton label={closeLabel} icon={X} onClick={onClose} />
      </header>
      <div ref={body} className="ledger-dialog-body">
        {children}
      </div>
      {foot && <footer className="ledger-dialog-foot">{foot}</footer>}
    </>
  );
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isFilledIn(event.currentTarget)) onSubmit?.();
  };
  return (
    <Base.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Base.Portal>
        <Base.Backdrop className="ledger-veil" />
        <Base.Viewport className="ledger-dialog-place">
          <Base.Popup
            ref={whole}
            className="ledger-dialog"
            data-wide={wide || undefined}
            // A form begins in its first field, and what is to be read at its title. In the close button the focus
            // would open the hint of that button, and the first press of Escape would close only the hint.
            initialFocus={
              onSubmit
                ? () => body.current?.querySelector<HTMLElement>("input, textarea, button") ?? true
                : whole
            }
          >
            {onSubmit ? (
              // The form has the name of its dialog.
              <form noValidate aria-label={title} onSubmit={send}>
                {inside}
              </form>
            ) : (
              inside
            )}
          </Base.Popup>
        </Base.Viewport>
      </Base.Portal>
    </Base.Root>
  );
}

export interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  /** A question that names what happens. */
  title: string;
  /** What is lost. */
  what: ReactNode;
  /** The words of the button: a verb, the same as in the question. */
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  className?: string;
}

/** The question before something is gone. A press beside it does not close it. */
export function Confirm({
  open,
  onClose,
  title,
  what,
  confirm,
  cancel,
  onConfirm,
  className,
}: ConfirmProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="ledger-veil" />
        <AlertDialog.Viewport className="ledger-dialog-place">
          <AlertDialog.Popup className={join("ledger-dialog ledger-confirm", className)}>
            <header className="ledger-dialog-head">
              <AlertDialog.Title className="ledger-dialog-title">{title}</AlertDialog.Title>
            </header>
            <AlertDialog.Description className="ledger-dialog-body">{what}</AlertDialog.Description>
            <footer className="ledger-dialog-foot">
              <Button onClick={onClose}>{cancel}</Button>
              <Button
                kind="danger"
                onClick={() => {
                  onClose();
                  onConfirm();
                }}
              >
                {confirm}
              </Button>
            </footer>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
