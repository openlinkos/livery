import {
  type Answer,
  type Answers,
  type Form,
  format,
  now,
  type Question,
  text,
  useAddress,
  useFormAt,
  usePeople,
} from "@openlinkos/livery-example";
import { useRef, useState } from "react";
import { DateField } from "../components/date-field";
import { Field, NumberField, TextArea, TextField } from "../components/field";
import { Mark } from "../components/mark";
import { Person } from "../components/person";
import { Combobox, Select } from "../components/select";
import { toast } from "../components/toast";
import { navigate } from "../lib/navigation";
import { FormDialog, FormGroup, FormRow } from "../recipes/form-dialog";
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
  if (question.kind === "choice")
    return (
      <Select
        value={words}
        onChange={onChange}
        options={(question.options ?? []).map((option) => {
          const sign = question.signs && signs[question.signs][option.value];
          return { ...option, lead: sign && <Mark bare {...sign} /> };
        })}
      />
    );
  if (question.kind === "person")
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
  if (question.kind === "number")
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
  if (question.kind === "day")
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
  if (question.kind === "notes") return <TextArea value={words} onChange={onChange} rows={2} />;
  return (
    <TextField
      type={question.kind === "time" ? "time" : "text"}
      value={words}
      onChange={onChange}
      placeholder={question.placeholder}
    />
  );
}

/** The short forms of the application, over the list or the object that they change. */
export function RecordForm() {
  const { path } = useAddress();
  const here = useFormAt(path);
  // While the dialog closes it still shows what it held.
  const last = useRef(here);
  if (here) last.current = here;
  const form = last.current;
  return form && <Filled key={form.key} form={form} open={Boolean(here)} />;
}

function Filled({ form, open }: { form: Form; open: boolean }) {
  const [given, setGiven] = useState<Answers>({});
  const [checked, setChecked] = useState(false);
  const answers = { ...form.first, ...given };
  const wrong = checked ? form.wrongIn(answers) : {};
  const leave = (to: string) => {
    setGiven({});
    setChecked(false);
    navigate(to);
  };
  return (
    <FormDialog
      open={open}
      title={form.title}
      changed={Object.keys(given).some((key) => given[key] !== form.first[key])}
      onClose={() => leave(form.back)}
      onSubmit={() => {
        setChecked(true);
        if (Object.keys(form.wrongIn(answers)).length > 0) return false;
        leave(form.save(answers));
        toast(form.done);
        return true;
      }}
      submit={form.submit}
      cancel={text.cancel}
      discard={{
        title: text.forms.leaveTitle,
        what: text.form.leaveWhat,
        confirm: text.form.leave,
        cancel: text.form.stay,
      }}
    >
      {form.parts.map((part, index) => (
        <FormGroup key={part.title} title={index ? part.title : undefined}>
          {part.rows.map((row) => {
            const fields = row.map((question) => (
              <Field
                key={question.key}
                label={question.label}
                help={question.help}
                error={wrong[question.key]}
                // What is wrong when nothing is there.
                required={form.wrongIn({ ...answers, [question.key]: null })[question.key]}
                group={question.kind === "choice" || question.kind === "day"}
                hideLabel={row.length === 1 && question.label === part.title}
              >
                <Control
                  question={question}
                  value={answers[question.key] ?? null}
                  onChange={(value) => setGiven((before) => ({ ...before, [question.key]: value }))}
                />
              </Field>
            ));
            return row.length > 1 ? <FormRow key={row[0]?.key}>{fields}</FormRow> : fields;
          })}
        </FormGroup>
      ))}
    </FormDialog>
  );
}
