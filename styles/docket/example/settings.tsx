import { text } from "@openlinkos/livery-example";
import { useState } from "react";
import { Checkbox, RadioGroup, SegmentedControl, Slider, Switch } from "../components/choice";
import { Field, NumberField, TextField } from "../components/field";
import { Band } from "../components/plane";
import { Select } from "../components/select";
import { toast } from "../components/toast";
import { Setting, SettingsPage } from "../recipes/settings-page";

const page = { save: text.save, undo: text.undo, saved: text.saved };
const list = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** Values on a page, and whether they differ from the saved ones. */
function useDraft<Values extends object>(first: Values) {
  const [saved, setSaved] = useState(first);
  const [draft, setDraft] = useState(first);
  return {
    draft,
    changed: JSON.stringify(saved) !== JSON.stringify(draft),
    set:
      <Key extends keyof Values>(key: Key) =>
      (value: Values[Key]) =>
        setDraft((before) => ({ ...before, [key]: value })),
    save: () => {
      setSaved(draft);
      toast(text.saved);
    },
    undo: () => setDraft(saved),
  };
}

export function StationSettings() {
  const words = text.settings.station;
  const { draft, changed, set, save, undo } = useDraft({
    name: text.station as string,
    code: "Fulmar",
    position: "74° 12′ S, 38° 06′ E",
    language: text.settings.languages[0] as string,
    zone: text.settings.zones[0] as string,
    temperature: "celsius",
    wind: "knots",
    windLimit: 25,
    gustLimit: 35,
    check: 6 as number | null,
    shown: true,
    live: true,
  });
  const knots = (value: number) => `${value} ${words.knots.toLowerCase()}`;
  return (
    <SettingsPage title={words.title} changed={changed} onSave={save} onUndo={undo} words={page}>
      <Band title={words.identity}>
        <Setting name={words.name}>
          <Field label={words.name} hideLabel>
            <TextField value={draft.name} onChange={set("name")} />
          </Field>
        </Setting>
        <Setting name={words.code} help={words.codeHelp}>
          <Field label={words.code} hideLabel>
            <TextField value={draft.code} onChange={set("code")} />
          </Field>
        </Setting>
        <Setting name={words.position} help={words.positionHelp}>
          <Field label={words.position} hideLabel>
            <TextField value={draft.position} onChange={set("position")} />
          </Field>
        </Setting>
      </Band>
      <Band title={words.language}>
        <Setting name={words.speaks}>
          <Select
            label={words.speaks}
            value={draft.language}
            onChange={set("language")}
            options={list(text.settings.languages)}
          />
        </Setting>
        <Setting name={words.zone} help={words.zoneHelp}>
          <Select
            label={words.zone}
            value={draft.zone}
            onChange={set("zone")}
            options={list(text.settings.zones)}
          />
        </Setting>
        <Setting name={words.temperature}>
          <SegmentedControl
            label={words.temperature}
            value={draft.temperature}
            onChange={set("temperature")}
            options={[
              { value: "celsius", label: words.celsius },
              { value: "fahrenheit", label: words.fahrenheit },
            ]}
          />
        </Setting>
        <Setting name={words.wind}>
          <SegmentedControl
            label={words.wind}
            value={draft.wind}
            onChange={set("wind")}
            options={[
              { value: "knots", label: words.knots },
              { value: "metres", label: words.metres },
            ]}
          />
        </Setting>
      </Band>
      <Band title={words.limits}>
        <Setting name={words.windLimit}>
          <Slider
            label={words.windLimit}
            value={draft.windLimit}
            onChange={set("windLimit")}
            min={10}
            max={50}
            words={knots}
          />
        </Setting>
        <Setting name={words.gustLimit}>
          <Slider
            label={words.gustLimit}
            value={draft.gustLimit}
            onChange={set("gustLimit")}
            min={10}
            max={60}
            words={knots}
          />
        </Setting>
        <Setting name={words.check}>
          <Field label={words.check} hideLabel>
            <NumberField
              value={draft.check}
              onChange={set("check")}
              min={1}
              max={24}
              unit={words.hours}
            />
          </Field>
        </Setting>
      </Band>
      <Band title={words.public}>
        <Setting name={words.shown}>
          <Switch
            checked={draft.shown}
            onChange={set("shown")}
            label={<span className="docket-unseen">{words.shown}</span>}
          />
        </Setting>
        <Setting name={words.live}>
          <Switch
            checked={draft.live}
            onChange={set("live")}
            label={<span className="docket-unseen">{words.live}</span>}
          />
        </Setting>
      </Band>
    </SettingsPage>
  );
}

export function Notices() {
  const words = text.settings.notices;
  const { draft, changed, set, save, undo } = useDraft({
    stopped: true,
    missed: true,
    hold: false,
    daily: true,
    at: "07:00",
    weekly: false,
    night: "quiet",
  });
  return (
    <SettingsPage title={words.title} changed={changed} onSave={save} onUndo={undo} words={page}>
      <Band title={words.radio}>
        <Checkbox checked={draft.stopped} onChange={set("stopped")} label={words.stopped} />
        <Checkbox checked={draft.missed} onChange={set("missed")} label={words.missed} />
        <Checkbox checked={draft.hold} onChange={set("hold")} label={words.hold} />
      </Band>
      <Band title={words.post}>
        <Checkbox checked={draft.daily} onChange={set("daily")} label={words.daily} />
        <Setting name={words.dailyAt}>
          <Field label={words.dailyAt} hideLabel>
            <TextField type="time" value={draft.at} onChange={set("at")} disabled={!draft.daily} />
          </Field>
        </Setting>
        <Checkbox checked={draft.weekly} onChange={set("weekly")} label={words.weekly} />
      </Band>
      <Band title={words.night}>
        <RadioGroup
          label={words.quiet}
          value={draft.night}
          onChange={set("night")}
          options={[
            { value: "all", label: words.always },
            { value: "quiet", label: words.quietNight, help: words.quietHelp },
          ]}
        />
      </Band>
    </SettingsPage>
  );
}
