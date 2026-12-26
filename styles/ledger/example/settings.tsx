import { text } from "@openlinkos/livery-example";
import { useState } from "react";
import { Checkbox, RadioGroup, SegmentedControl, Slider, Switch } from "../components/choice";
import { Field, NumberField, TextField } from "../components/field";
import { Select } from "../components/select";
import { toast } from "../components/toast";
import { SettingsGroup, SettingsPage } from "../recipes/settings-page";

const page = { save: text.save, undo: text.undo };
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
  return (
    <SettingsPage title={words.title} changed={changed} onSave={save} onUndo={undo} words={page}>
      <SettingsGroup title={words.identity}>
        <Field label={words.name}>
          <TextField value={draft.name} onChange={set("name")} />
        </Field>
        <Field label={words.code} help={words.codeHelp}>
          <TextField value={draft.code} onChange={set("code")} />
        </Field>
        <Field label={words.position} help={words.positionHelp}>
          <TextField value={draft.position} onChange={set("position")} />
        </Field>
      </SettingsGroup>
      <SettingsGroup title={words.language}>
        <Field label={words.speaks} group>
          <Select
            value={draft.language}
            onChange={set("language")}
            options={list(text.settings.languages)}
          />
        </Field>
        <Field label={words.zone} help={words.zoneHelp} group>
          <Select value={draft.zone} onChange={set("zone")} options={list(text.settings.zones)} />
        </Field>
        <Field label={words.temperature} group>
          <SegmentedControl
            label={words.temperature}
            value={draft.temperature}
            onChange={set("temperature")}
            options={[
              { value: "celsius", label: words.celsius },
              { value: "fahrenheit", label: words.fahrenheit },
            ]}
          />
        </Field>
        <Field label={words.wind} group>
          <SegmentedControl
            label={words.wind}
            value={draft.wind}
            onChange={set("wind")}
            options={[
              { value: "knots", label: words.knots },
              { value: "metres", label: words.metres },
            ]}
          />
        </Field>
      </SettingsGroup>
      <SettingsGroup title={words.limits}>
        <Field label={words.windLimit} group>
          <Slider
            value={draft.windLimit}
            onChange={set("windLimit")}
            min={10}
            max={50}
            words={(value) => `${value} ${words.knots.toLowerCase()}`}
            label={words.windLimit}
          />
        </Field>
        <Field label={words.gustLimit} group>
          <Slider
            value={draft.gustLimit}
            onChange={set("gustLimit")}
            min={10}
            max={60}
            words={(value) => `${value} ${words.knots.toLowerCase()}`}
            label={words.gustLimit}
          />
        </Field>
        <Field label={words.check}>
          <NumberField
            value={draft.check}
            onChange={set("check")}
            min={1}
            max={24}
            unit={words.hours}
          />
        </Field>
      </SettingsGroup>
      <SettingsGroup title={words.public}>
        <Switch checked={draft.shown} onChange={set("shown")} label={words.shown} />
        <Switch checked={draft.live} onChange={set("live")} label={words.live} />
      </SettingsGroup>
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
      <SettingsGroup title={words.radio}>
        <Checkbox checked={draft.stopped} onChange={set("stopped")} label={words.stopped} />
        <Checkbox checked={draft.missed} onChange={set("missed")} label={words.missed} />
        <Checkbox checked={draft.hold} onChange={set("hold")} label={words.hold} />
      </SettingsGroup>
      <SettingsGroup title={words.post}>
        <Checkbox checked={draft.daily} onChange={set("daily")} label={words.daily} />
        <Field label={words.dailyAt}>
          <TextField
            type="time"
            value={draft.at}
            onChange={set("at")}
            disabled={!draft.daily}
            className="ledger-short-field"
          />
        </Field>
        <Checkbox checked={draft.weekly} onChange={set("weekly")} label={words.weekly} />
      </SettingsGroup>
      <SettingsGroup title={words.night}>
        <Field label={words.quiet} group>
          <RadioGroup
            label={words.quiet}
            value={draft.night}
            onChange={set("night")}
            options={[
              { value: "all", label: words.always },
              { value: "quiet", label: words.quietNight, help: words.quietHelp },
            ]}
          />
        </Field>
      </SettingsGroup>
    </SettingsPage>
  );
}
