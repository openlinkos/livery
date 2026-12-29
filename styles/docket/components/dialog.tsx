import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as Base } from "@base-ui/react/dialog";
import { type FormEvent, type ReactNode, useRef } from "react";
import { isFilledIn } from "../lib/required";
import { CloseSign } from "../lib/sign";
import { Button, IconButton } from "./button";

export interface DialogProps {
  open: boolean;
  /** Called by Escape, by the close button and by a press beside the dialog. */
  onClose: () => void;
  title: string;
  /** A sentence under the title. */
  note?: ReactNode;
  /** The buttons. The main one is last, and comes to stand where the main action of the page is. */
  answers?: ReactNode;
  /** The name of the close button. */
  closeLabel: string;
  /**
   * With this the dialog is a form, and Enter in a field sends it. It is not called while a Field with `required` is
   * empty.
   */
  onSubmit?: () => void;
  children: ReactNode;
}

/** A plane that rises from the foot and has to be answered or closed. */
export function Dialog({
  open,
  onClose,
  title,
  note,
  answers,
  closeLabel,
  onSubmit,
  children,
}: DialogProps) {
  const whole = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const inside = (
    <>
      <header>
        <div>
          <Base.Title className="docket-dialog-title">{title}</Base.Title>
          {note && <Base.Description className="docket-dialog-note">{note}</Base.Description>}
        </div>
        <IconButton label={closeLabel} icon={CloseSign} onClick={onClose} side="left" />
      </header>
      <div ref={body} className="docket-dialog-body">
        {children}
      </div>
      {answers && <footer>{answers}</footer>}
    </>
  );
  return (
    <Base.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Base.Portal>
        <Base.Backdrop className="docket-veil" />
        <Base.Viewport className="docket-dialog-place">
          <Base.Popup
            ref={whole}
            className="docket-dialog"
            data-plane="over"
            // A form begins in its first field, and what is to be read at its title. In the close button the focus
            // would open the hint of that button, and the first press of Escape would close only the hint.
            initialFocus={
              onSubmit
                ? () => body.current?.querySelector<HTMLElement>("input, textarea, button") ?? true
                : whole
            }
          >
            {onSubmit ? (
              <form
                noValidate
                onSubmit={(event: FormEvent<HTMLFormElement>) => {
                  event.preventDefault();
                  if (isFilledIn(event.currentTarget)) onSubmit();
                }}
              >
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
  /** Called by Escape and by the button that keeps everything. */
  onClose: () => void;
  /** A question that names what happens. */
  title: string;
  /** What is lost. */
  what: ReactNode;
  /** The words of the button that does it: the verb of the question. */
  confirm: string;
  /** The words of the button that keeps everything. */
  keep: string;
  onConfirm: () => void;
}

/**
 * The question before something is lost. It rises from the foot. The button that keeps everything stands
 * where the pointer already is, so that a second press by mistake does no harm.
 */
export function Confirm({ open, onClose, title, what, confirm, keep, onConfirm }: ConfirmProps) {
  const safe = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="docket-veil" />
        <AlertDialog.Viewport className="docket-dialog-place">
          <AlertDialog.Popup
            className="docket-dialog"
            data-plane="over"
            data-question
            initialFocus={safe}
          >
            <div>
              <AlertDialog.Title className="docket-dialog-title">{title}</AlertDialog.Title>
              <AlertDialog.Description className="docket-dialog-note">
                {what}
              </AlertDialog.Description>
            </div>
            <footer>
              <Button
                kind="danger"
                onClick={() => {
                  onClose();
                  onConfirm();
                }}
              >
                {confirm}
              </Button>
              <Button ref={safe} onClick={onClose}>
                {keep}
              </Button>
            </footer>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
