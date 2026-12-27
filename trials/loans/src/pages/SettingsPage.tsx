import { useRef, useState } from "react";
import { store, useStore } from "../app/store";
import { Switch } from "../ledger/components/choice";
import { Field, NumberField } from "../ledger/components/field";
import { toast } from "../ledger/components/toast";
import { SettingsPage as Recipe, SettingsGroup } from "../ledger/recipes/settings-page";
import { checkSettings, type SettingsDraft } from "../logic/draft";
import type { Settings } from "../logic/types";

export function SettingsPage() {
  const { settings } = useStore();
  const [typed, setTyped] = useState<Partial<SettingsDraft>>({});
  const [sent, setSent] = useState(false);
  const form = useRef<HTMLDivElement>(null);
  const now: SettingsDraft = { ...settings, ...typed };
  const changed = (Object.keys(typed) as (keyof Settings)[]).some(
    (key) => typed[key] !== settings[key],
  );
  const errors = sent ? checkSettings(now) : {};
  const set = (next: Partial<SettingsDraft>) => setTyped({ ...typed, ...next });

  const save = () => {
    if (Object.keys(checkSettings(now)).length > 0) {
      setSent(true);
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>("[data-invalid] input")?.focus(),
      );
      return;
    }
    const before = settings;
    store.save(now as Settings);
    setTyped({});
    setSent(false);
    toast("Settings saved", { undo: { label: "Undo", onUndo: () => store.save(before) } });
  };

  return (
    <Recipe
      title="Settings"
      changed={changed}
      onSave={save}
      onUndo={() => {
        setTyped({});
        setSent(false);
      }}
      words={{ save: "Save", undo: "Undo changes" }}
    >
      <div ref={form}>
        <SettingsGroup title="Terms of a loan">
          <Field label="Notice before it begins" error={errors.notice}>
            <NumberField value={now.notice} onChange={(notice) => set({ notice })} unit="days" />
          </Field>
          <Field label="Longest loan" error={errors.longest}>
            <NumberField
              value={now.longest}
              onChange={(longest) => set({ longest })}
              unit="months"
            />
          </Field>
          <Field
            label="Answer a request within"
            error={errors.answer}
            help="A request that waits longer stands on the overview."
          >
            <NumberField value={now.answer} onChange={(answer) => set({ answer })} unit="days" />
          </Field>
        </SettingsGroup>
        <SettingsGroup title="Climate for a new loan">
          <Field label="Lowest humidity" error={errors.dampFrom}>
            <NumberField value={now.dampFrom} onChange={(dampFrom) => set({ dampFrom })} unit="%" />
          </Field>
          <Field label="Highest humidity" error={errors.dampTo}>
            <NumberField value={now.dampTo} onChange={(dampTo) => set({ dampTo })} unit="%" />
          </Field>
          <Field label="Lowest temperature" error={errors.warmFrom}>
            <NumberField
              value={now.warmFrom}
              onChange={(warmFrom) => set({ warmFrom })}
              unit="°C"
            />
          </Field>
          <Field label="Highest temperature" error={errors.warmTo}>
            <NumberField value={now.warmTo} onChange={(warmTo) => set({ warmTo })} unit="°C" />
          </Field>
        </SettingsGroup>
        <SettingsGroup title="Reminders">
          <Switch
            label="Remind before a loan ends"
            help="The borrower by e-mail, and the handler on the overview."
            checked={now.remind}
            onChange={(remind) => set({ remind })}
          />
          <Field label="Days before the end" error={errors.remindBefore}>
            <NumberField
              value={now.remindBefore}
              onChange={(remindBefore) => set({ remindBefore })}
              unit="days"
            />
          </Field>
          <Switch
            label="Send every handler a list on Mondays"
            checked={now.weekly}
            onChange={(weekly) => set({ weekly })}
          />
        </SettingsGroup>
      </div>
    </Recipe>
  );
}
