import { useState } from "react";
import { objectOf, store } from "../app/store";
import { SegmentedControl } from "../ledger/components/choice";
import { Field, TextArea } from "../ledger/components/field";
import { Select } from "../ledger/components/select";
import { toast } from "../ledger/components/toast";
import { FormDialog, FormGroup, FormRow } from "../ledger/recipes/form-dialog";
import type { Finding, Loan, Occasion } from "../logic/types";
import { findings } from "../logic/words";

const occasionOf = (loan: Loan): Occasion =>
  loan.stage === "under-way"
    ? "On arrival"
    : loan.stage === "on-display"
      ? "During the loan"
      : loan.stage === "returned"
        ? "After return"
        : "Before departure";
const occasions: Occasion[] = ["Before departure", "On arrival", "During the loan", "After return"];

/** A report on one object of a loan. A change needs a remark, because nobody can look it up later. */
export function NewReport({
  loan,
  open,
  onClose,
}: {
  loan: Loan;
  open: boolean;
  onClose: () => void;
}) {
  const empty = {
    objectId: loan.objectIds[0] ?? "",
    occasion: occasionOf(loan),
    finding: "unchanged" as Finding,
    remark: "",
  };
  const [typed, setTyped] = useState<Partial<typeof empty>>({});
  const [sent, setSent] = useState(false);
  const report = { ...empty, ...typed };
  const missing = report.finding !== "unchanged" && !report.remark.trim();
  const close = () => {
    setTyped({});
    setSent(false);
    onClose();
  };
  return (
    <FormDialog
      open={open}
      title="Add report"
      changed={Object.keys(typed).length > 0}
      onClose={close}
      onSubmit={() => {
        if (missing) {
          setSent(true);
          return false;
        }
        const { undo } = store.report(loan.id, {
          ...report,
          remark: report.remark.trim() || "As in the last report.",
        });
        close();
        toast(`Report on ${objectOf(report.objectId)?.name} added`, {
          undo: { label: "Undo", onUndo: undo },
        });
        return true;
      }}
      submit="Add report"
      cancel="Cancel"
      discard={{
        title: "Discard this report?",
        what: "What you entered is lost.",
        confirm: "Discard report",
        cancel: "Keep editing",
      }}
    >
      <FormGroup>
        <Field label="Object">
          <Select
            options={loan.objectIds.map((id) => ({ value: id, label: objectOf(id)?.name ?? id }))}
            value={report.objectId}
            onChange={(objectId) => setTyped({ ...typed, objectId })}
          />
        </Field>
        <FormRow>
          <Field label="Occasion">
            <Select
              options={occasions.map((one) => ({ value: one, label: one }))}
              value={report.occasion}
              onChange={(occasion) => setTyped({ ...typed, occasion: occasion as Occasion })}
            />
          </Field>
          <Field label="Condition" group>
            <SegmentedControl
              label="Condition"
              options={Object.entries(findings).map(([value, { label }]) => ({ value, label }))}
              value={report.finding}
              onChange={(finding) => setTyped({ ...typed, finding: finding as Finding })}
            />
          </Field>
        </FormRow>
        <Field
          label="Remark"
          error={sent && missing ? "Say what has changed, and where." : undefined}
        >
          <TextArea value={report.remark} onChange={(remark) => setTyped({ ...typed, remark })} />
        </Field>
      </FormGroup>
    </FormDialog>
  );
}
