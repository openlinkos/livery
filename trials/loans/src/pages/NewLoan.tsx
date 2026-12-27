import { useEffect, useState } from "react";
import { listAddress, replace } from "../app/router";
import { known, store, useStore } from "../app/store";
import { ObjectPicker } from "../components/ObjectPicker";
import { DateField } from "../ledger/components/date-field";
import { Field, NumberField, TextArea, TextField } from "../ledger/components/field";
import { Combobox } from "../ledger/components/select";
import { toast } from "../ledger/components/toast";
import { navigate } from "../ledger/lib/navigation";
import { FormDialog, FormGroup, FormRow } from "../ledger/recipes/form-dialog";
import { type Day, dayOf, timeOf } from "../logic/days";
import { checkDraft, type Draft, earliest, emptyDraft, worthOf } from "../logic/draft";
import { whyNotFree } from "../logic/loans";
import { longDay, many, money } from "../logic/words";

const { objects, borrowers, today } = known;
const asDate = (day: Day | null) => (day ? new Date(timeOf(day)) : null);

/** The form over the list of loans. What was typed is kept when it is left with the back button. */
export function NewLoan({ open }: { open: boolean }) {
  const { loans, settings, draft } = useStore();
  const [base, setBase] = useState(() => emptyDraft(settings));
  const [sent, setSent] = useState(false);
  const now = draft ?? base;

  // An object can be handed over in the address: "/loans/new?object=1908-14".
  useEffect(() => {
    if (!open) return setSent(false);
    const asked = new URLSearchParams(window.location.search).get("object");
    const object = objects.find((one) => one.id === asked && !one.kept);
    setBase(emptyDraft(settings, object ? [object.id] : []));
    if (draft && object && !draft.objectIds.includes(object.id))
      store.keepDraft({ ...draft, objectIds: [...draft.objectIds, object.id] });
    if (asked) replace("/loans/new");
  }, [open]);

  const errors = sent ? checkDraft(now, { loans, objects, settings, today }) : {};
  const change = (next: Partial<Draft>) => store.keepDraft({ ...now, ...next });
  const close = () => navigate(listAddress("/loans"));
  const worth = worthOf(now.objectIds, objects);

  const submit = () => {
    if (Object.keys(checkDraft(now, { loans, objects, settings, today })).length > 0) {
      setSent(true);
      return false;
    }
    const { loan, undo } = store.addLoan(now);
    close();
    toast(`${loan.title} entered as ${loan.id}`, { undo: { label: "Undo", onUndo: undo } });
    return true;
  };

  return (
    <FormDialog
      open={open}
      title="New loan"
      changed={draft !== null}
      onClose={() => {
        store.keepDraft(null);
        close();
      }}
      onSubmit={submit}
      submit="Enter loan"
      cancel="Cancel"
      discard={{
        title: "Discard this loan?",
        what: "What you entered is lost.",
        confirm: "Discard loan",
        cancel: "Keep editing",
      }}
    >
      <FormGroup>
        <Field label="Borrower" error={errors.borrowerId}>
          <Combobox
            options={borrowers.map((one) => ({ value: one.id, label: one.name, note: one.city }))}
            value={now.borrowerId}
            onChange={(borrowerId) => {
              const borrower = borrowers.find((one) => one.id === borrowerId);
              const before = borrowers.find((one) => one.id === now.borrowerId);
              const own = now.email !== "" && now.email !== before?.email;
              change({ borrowerId, ...(borrower && !own && { email: borrower.email }) });
            }}
            placeholder="Name of the museum"
            empty="No borrower has this name."
            openLabel="Show all borrowers"
          />
        </Field>
        <Field label="Contact e-mail" error={errors.email}>
          <TextField
            type="email"
            value={now.email}
            onChange={(email) => change({ email })}
            placeholder="name@museum.example"
          />
        </Field>
        <Field label="Exhibition" error={errors.title}>
          <TextField value={now.title} onChange={(title) => change({ title })} />
        </Field>
      </FormGroup>
      <FormGroup title="Objects and period">
        <FormRow>
          <Field label="First day" error={errors.from}>
            <DateField
              value={asDate(now.from)}
              onChange={(day) => change({ from: dayOf(day.getTime()) })}
              write={(day) => longDay(dayOf(day.getTime()))}
              placeholder="Choose a day"
              today={new Date(timeOf(today))}
              from={new Date(timeOf(earliest(today, settings)))}
            />
          </Field>
          <Field label="Last day" error={errors.to}>
            <DateField
              value={asDate(now.to)}
              onChange={(day) => change({ to: dayOf(day.getTime()) })}
              write={(day) => longDay(dayOf(day.getTime()))}
              placeholder="Choose a day"
              today={new Date(timeOf(today))}
              from={new Date(timeOf(now.from ?? earliest(today, settings)))}
            />
          </Field>
        </FormRow>
        <ObjectPicker
          label="Objects"
          searchLabel="Search objects"
          empty="No object has this name."
          error={errors.objectIds}
          help={
            now.objectIds.length > 0
              ? `${many(now.objectIds.length, "object")}, valued at ${money(worth)}`
              : "None yet"
          }
          options={objects.map((object) => ({
            id: object.id,
            name: object.name,
            note: `${object.id}, ${object.place}`,
            end: money(object.value),
            why: whyNotFree(object, now.from, now.to, loans, today),
          }))}
          chosen={now.objectIds}
          onChange={(objectIds) => change({ objectIds })}
        />
        <Field label="Insured for" error={errors.value}>
          <NumberField
            value={now.value}
            onChange={(value) => change({ value })}
            min={0}
            step={1000}
            unit="€"
          />
        </Field>
      </FormGroup>
      <FormGroup title="Climate at the borrower">
        <FormRow>
          <Field label="Lowest humidity" error={errors.dampFrom}>
            <NumberField
              value={now.dampFrom}
              onChange={(dampFrom) => change({ dampFrom })}
              unit="%"
            />
          </Field>
          <Field label="Highest humidity" error={errors.dampTo}>
            <NumberField value={now.dampTo} onChange={(dampTo) => change({ dampTo })} unit="%" />
          </Field>
        </FormRow>
        <FormRow>
          <Field label="Lowest temperature" error={errors.warmFrom}>
            <NumberField
              value={now.warmFrom}
              onChange={(warmFrom) => change({ warmFrom })}
              unit="°C"
            />
          </Field>
          <Field label="Highest temperature" error={errors.warmTo}>
            <NumberField value={now.warmTo} onChange={(warmTo) => change({ warmTo })} unit="°C" />
          </Field>
        </FormRow>
        <Field label="Notes" help="Not needed">
          <TextArea value={now.notes} onChange={(notes) => change({ notes })} />
        </Field>
      </FormGroup>
    </FormDialog>
  );
}
