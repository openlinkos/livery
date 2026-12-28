import {
  actions,
  type Experiment,
  type Field as ExperimentField,
  fields,
  format,
  now,
  text,
  useExperiments,
  usePeople,
} from "@openlinkos/livery-example";
import { useState } from "react";
import { Switch } from "../components/choice";
import { DateField } from "../components/date-field";
import { Confirm } from "../components/dialog";
import { Field, NumberField, TextArea, TextField } from "../components/field";
import { FileField } from "../components/file-field";
import { Mark } from "../components/mark";
import { Person } from "../components/person";
import { Band } from "../components/plane";
import { Combobox, Select } from "../components/select";
import { toast } from "../components/toast";
import { navigate } from "../lib/route";
import { FormPage, FormRow } from "../recipes/form-page";
import { calendar } from "./calendar";
import { fieldSigns } from "./kinds";

const words = text.form;
const empty = {
  field: "glaciology" as ExperimentField,
  name: "",
  code: "",
  place: words.places[0] as string,
  lead: null as string | null,
  every: 10 as number | null,
  starts: new Date(now) as Date | null,
  report: 30 as number | null,
  call: true,
  notes: "",
  files: [] as File[],
};

const valuesOf = (one: Experiment): typeof empty => ({
  ...empty,
  field: one.field,
  name: one.name,
  code: one.code,
  place: one.place,
  lead: one.lead,
  every: one.every,
  starts: new Date(one.started),
  report: one.report ?? 30,
  call: one.call ?? true,
});

/** Adds an experiment, or changes the one that is given. */
export function ExperimentForm({
  one,
  back: list,
}: {
  one?: Experiment;
  back: { to: string; label: string };
}) {
  const experiments = useExperiments();
  const people = usePeople();
  const [first] = useState(() => (one ? valuesOf(one) : empty));
  const [values, setValues] = useState(first);
  const [checked, setChecked] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const set =
    <Key extends keyof typeof empty>(key: Key) =>
    (value: (typeof empty)[Key]) =>
      setValues((before) => ({ ...before, [key]: value }));
  const wrong: Partial<Record<"name" | "code" | "lead", string>> = {};
  if (!values.name.trim()) wrong.name = words.needName;
  if (!/^[A-Z]{3}-\d{2}$/.test(values.code)) wrong.code = words.needCode;
  else if (experiments.some((other) => other.code === values.code && other.id !== one?.id))
    wrong.code = words.usedCode;
  if (!values.lead) wrong.lead = words.needLead;
  const shown = checked ? wrong : {};
  const back = one ? `/experiments/${one.id}` : list.to;
  const leave = () =>
    JSON.stringify(values) === JSON.stringify(first) && !values.files.length
      ? navigate(back)
      : setLeaving(true);

  return (
    <>
      <FormPage
        title={one ? text.experiments.editTitle : words.title}
        back={{ to: back, label: list.label, onLeave: leave }}
        submit={one ? text.save : words.submit}
        cancel={text.cancel}
        onCancel={leave}
        onSubmit={() => {
          setChecked(true);
          if (Object.keys(wrong).length > 0) return false;
          const input = {
            name: values.name.trim(),
            code: values.code,
            field: values.field,
            place: values.place,
            lead: values.lead ?? "",
            every: values.every ?? 10,
            started: values.starts?.getTime() ?? now,
            report: values.report ?? 30,
            call: values.call,
            notes: values.notes.trim(),
            files: values.files.map(({ name, size }) => ({ name, size })),
          };
          if (one) actions.editExperiment(one.id, input);
          navigate(`/experiments/${one?.id ?? actions.addExperiment(input).id}`);
          toast(one ? text.saved : words.added);
          return true;
        }}
        name={
          <Field label={words.name} error={shown.name}>
            <TextField
              matter
              value={values.name}
              onChange={set("name")}
              placeholder={words.namePlaceholder}
              autoComplete="off"
              autoFocus
            />
          </Field>
        }
      >
        <Band title={words.about}>
          <FormRow>
            <Field label={words.code} help={words.codeHelp} error={shown.code}>
              <TextField
                code
                value={values.code}
                onChange={(value) => set("code")(value.toUpperCase())}
                placeholder="GLA-06"
              />
            </Field>
            <Field label={words.what} group>
              <Select
                value={values.field}
                onChange={(value) => set("field")(value as ExperimentField)}
                options={fields.map((value) => ({
                  value,
                  label: text.experiments.fields[value],
                  lead: <Mark icon={fieldSigns[value]} />,
                }))}
              />
            </Field>
          </FormRow>
          <FormRow>
            <Field label={words.place} group>
              <Select
                value={values.place}
                onChange={set("place")}
                options={[...new Set([values.place, ...words.places])].map((value) => ({
                  value,
                  label: value,
                }))}
              />
            </Field>
            <Field label={words.lead} error={shown.lead}>
              <Combobox
                value={values.lead}
                onChange={set("lead")}
                placeholder={words.leadPlaceholder}
                empty={text.palette.empty}
                openLabel={text.frame.open}
                options={people.map((person) => ({
                  value: person.id,
                  label: person.name,
                  note: text.team.teams[person.team],
                  lead: <Person name={person.name} short />,
                }))}
              />
            </Field>
          </FormRow>
        </Band>
        <Band title={words.recording}>
          <FormRow>
            <Field label={words.starts} group>
              <DateField
                value={values.starts}
                onChange={set("starts")}
                write={(day) => format.dayAndYear(day.getTime())}
                placeholder={words.startsPlaceholder}
                today={new Date(now)}
                from={one ? undefined : new Date(now)}
                locale={calendar}
              />
            </Field>
            <Field label={words.interval}>
              <NumberField
                value={values.every}
                onChange={set("every")}
                min={1}
                max={1440}
                unit={words.minutes}
                steps={text.steps}
              />
            </Field>
            <Field label={words.report}>
              <NumberField
                value={values.report}
                onChange={set("report")}
                min={1}
                max={1440}
                step={5}
                unit={words.minutes}
                steps={text.steps}
              />
            </Field>
          </FormRow>
          <Switch
            checked={values.call}
            onChange={set("call")}
            label={words.call}
            help={words.callHelp}
          />
        </Band>
        <Band title={words.notes}>
          <Field label={words.notes} hideLabel>
            <TextArea value={values.notes} onChange={set("notes")} />
          </Field>
          <Field label={words.files} help={words.filesHelp} group>
            <FileField
              files={values.files}
              onChange={set("files")}
              action={words.filesAction}
              drop={words.filesDrop}
              removeLabel={(name) => `${text.experiments.remove} ${name}`}
              accept={{ "text/csv": [".csv"], "application/pdf": [".pdf"] }}
              maxSize={20e6}
            />
          </Field>
        </Band>
      </FormPage>
      <Confirm
        open={leaving}
        onClose={() => setLeaving(false)}
        title={words.leaveTitle}
        what={words.leaveWhat}
        confirm={words.leave}
        keep={words.stay}
        onConfirm={() => navigate(back)}
      />
    </>
  );
}
