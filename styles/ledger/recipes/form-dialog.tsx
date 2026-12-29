import { type ReactNode, useRef, useState } from "react";
import { Button } from "../components/button";
import { Confirm, Dialog } from "../components/dialog";

export interface FormDialogProps {
  open: boolean;
  title: string;
  /** Something was entered that closing would lose. */
  changed: boolean;
  onClose: () => void;
  /**
   * Checks the fields and sends them. It says whether they were in order. It is not called while a Field with
   * `required` is empty.
   */
  onSubmit: () => boolean;
  busy?: boolean;
  submit: string;
  cancel: string;
  discard: { title: string; what: string; confirm: string; cancel: string };
  children: ReactNode;
}

/**
 * A form over the list or the object that it changes. Up to twelve fields fit; a longer form is a page
 * like the settings. When a field is wrong, the focus goes to the first one.
 */
export function FormDialog({
  open,
  title,
  changed,
  onClose,
  onSubmit,
  busy,
  submit,
  cancel,
  discard,
  children,
}: FormDialogProps) {
  const [asking, setAsking] = useState(false);
  const fields = useRef<HTMLDivElement>(null);
  const leave = () => (changed ? setAsking(true) : onClose());
  const send = () => {
    if (onSubmit()) return;
    requestAnimationFrame(() =>
      fields.current
        ?.querySelector<HTMLElement>(
          "[aria-invalid='true'], [data-invalid] :is(input, button, textarea)",
        )
        ?.focus(),
    );
  };
  return (
    <>
      <Dialog
        open={open}
        onClose={leave}
        title={title}
        closeLabel={cancel}
        onSubmit={send}
        foot={
          <>
            <Button onClick={leave}>{cancel}</Button>
            <Button kind="main" type="submit" busy={busy}>
              {submit}
            </Button>
          </>
        }
      >
        <div ref={fields} className="ledger-form">
          {children}
        </div>
      </Dialog>
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={discard.title}
        what={discard.what}
        confirm={discard.confirm}
        cancel={discard.cancel}
        onConfirm={onClose}
      />
    </>
  );
}

/** Fields that belong together. The first group of a form needs no title. */
export function FormGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <fieldset className="ledger-form-group">
      {title && <legend>{title}</legend>}
      <div className="ledger-fields">{children}</div>
    </fieldset>
  );
}

/** Short fields side by side. */
export function FormRow({ children }: { children: ReactNode }) {
  return <div className="ledger-fields-row">{children}</div>;
}
