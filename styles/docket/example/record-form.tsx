import {
  type Answer,
  type Answers,
  type Form,
  format,
  now,
  type Question,
  text,
  usePeople,
} from "@openlinkos/livery-example";
import { useState } from "react";
import { DateField } from "../components/date-field";
import { Confirm } from "../components/dialog";
import { Field, NumberField, TextArea, TextField } from "../components/field";
import { Mark } from "../components/mark";
import { Person } from "../components/person";
import { Band } from "../components/plane";
import { Combobox, Select } from "../components/select";
import { toast } from "../components/toast";
import { navigate } from "../lib/route";
import { FormPage, FormRow } from "../recipes/form-page";
import { calendar } from "./calendar";
import { signs } from "./kinds";

function Control({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: Answer;
  onChange: (value: Answer) => void;
}) {
  const people = usePeople();
  const words = String(value ?? "");
  switch (question.kind) {
    case "choice":
      return (
        <Select
          value={words}
          onChange={onChange}
          options={(question.options ?? []).map((option) => {
            const sign = question.signs && signs[question.signs][option.value];
            return { ...option, lead: sign && <Mark icon={sign} /> };
          })}
        />
      );
    case "person":
      return (
        <Combobox
          value={value === null ? null : words}
          onChange={onChange}
          placeholder={text.form.leadPlaceholder}
          empty={text.palette.empty}
          openLabel={text.frame.open}
          options={people.map((one) => ({
            value: one.id,
            label: one.name,
            note: text.team.teams[one.team],
            lead: <Person name={one.name} short />,
          }))}
        />
      );
    case "number":
      return (
        <NumberField
          value={value === null ? null : Number(value)}
          onChange={onChange}
          min={question.min}
          max={question.max}
          step={question.step}
          unit={question.unit}
          steps={text.steps}
        />
      );
    case "day":
      return (
        <DateField
          value={value === null ? null : new Date(value)}
          onChange={(day) => onChange(day.getTime())}
          write={(day) => format.dayAndYear(day.getTime())}
          placeholder={text.form.startsPlaceholder}
          today={new Date(now)}
          locale={calendar}
        />
      );
    case "notes":
      return <TextArea value={words} onChange={onChange} />;
    default:
      return (
        <TextField
          matter={question.kind === "name"}
          type={question.kind === "time" ? "time" : "text"}
          value={words}
          onChange={onChange}
          placeholder={question.placeholder}
          autoComplete="off"
        />
      );
  }
}

/** The short forms of the desk. The field that names the matter is as large as the name will be. */
export function RecordForm({ form, back }: { form: Form; back: string }) {
  const [given, setGiven] = useState<Answers>({});
  const [checked, setChecked] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const answers = { ...form.first, ...given };
  const wrong = checked ? form.wrongIn(answers) : {};
  const leave = () =>
    Object.keys(given).some((key) => given[key] !== form.first[key])
      ? setLeaving(true)
      : navigate(form.back);
  const fieldOf = (question: Question, hideLabel?: boolean) => (
    <Field
      key={question.key}
      label={question.label}
      help={question.help}
      error={wrong[question.key]}
      // What is wrong when nothing is there.
      required={form.wrongIn({ ...answers, [question.key]: null })[question.key]}
      group={question.kind === "choice" || question.kind === "day"}
      hideLabel={hideLabel}
    >
      <Control
        question={question}
        value={answers[question.key] ?? null}
        onChange={(value) => setGiven((before) => ({ ...before, [question.key]: value }))}
      />
    </Field>
  );
  const name = form.parts.flatMap((part) => part.rows.flat()).find((one) => one.kind === "name");

  return (
    <>
      <FormPage
        title={form.title}
        back={{ to: form.back, label: back, onLeave: leave }}
        submit={form.submit}
        cancel={text.cancel}
        onCancel={leave}
        onSubmit={() => {
          setChecked(true);
          if (Object.keys(form.wrongIn(answers)).length > 0) return false;
          navigate(form.save(answers));
          toast(form.done);
          return true;
        }}
        name={name && fieldOf(name)}
      >
        {form.parts.map((part) => {
          const rows = part.rows
            .map((row) => row.filter((question) => question !== name))
            .filter((row) => row.length > 0);
          return (
            rows.length > 0 && (
              <Band key={part.title} title={part.title}>
                {rows.map((row) => {
                  const fields = row.map((question) =>
                    fieldOf(question, row.length === 1 && question.label === part.title),
                  );
                  return row.length > 1 ? <FormRow key={row[0]?.key}>{fields}</FormRow> : fields;
                })}
              </Band>
            )
          );
        })}
      </FormPage>
      <Confirm
        open={leaving}
        onClose={() => setLeaving(false)}
        title={text.forms.leaveTitle}
        what={text.form.leaveWhat}
        confirm={text.form.leave}
        keep={text.form.stay}
        onConfirm={() => navigate(form.back)}
      />
    </>
  );
}
