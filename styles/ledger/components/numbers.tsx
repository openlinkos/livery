import NumberFlow, { type Format } from "@number-flow/react";
import { buildStyles } from "number-flow/csp";
import { type ComponentRef, type ReactNode, useLayoutEffect, useRef } from "react";
import { language } from "../lib/language";
import type { Tone } from "./state";

let digits: CSSStyleSheet | undefined;

/**
 * A number whose digits roll to the next one. The library writes its rules into its own shadow root, and
 * a strict content security policy refuses them: every number would then read 0123456789. In that case
 * the same rules are handed over as a style sheet object, which every policy allows.
 */
export function Rolling({ value, format }: { value: number; format?: Format }) {
  const number = useRef<ComponentRef<typeof NumberFlow>>(null);
  useLayoutEffect(() => {
    const root = number.current?.shadowRoot;
    if (!root || root.querySelector("style")?.sheet) return;
    if (!digits) {
      digits = new CSSStyleSheet();
      digits.replaceSync(buildStyles().join(""));
    }
    root.adoptedStyleSheets = [digits];
  }, []);
  return (
    <NumberFlow
      ref={number}
      value={value}
      // A number is written in the language of the page and not of the browser.
      locales={language()}
      format={format}
      className="ledger-rolling"
      willChange
    />
  );
}

export interface Count {
  key: string;
  label: string;
  /** Null while it is on its way. */
  value: number | null;
  /** What the things in this state come to together, such as "1,480 kg". It stays while the list is sorted. */
  sum?: string;
  tone?: Tone;
}

export interface CountsProps {
  counts: Count[];
  /** The part of the list that is shown, or null for all of it. */
  chosen: string | null;
  onChoose: (key: string | null) => void;
  /** What they count, such as "Experiments by state". */
  label: string;
}

/**
 * How many things of a list are in each state. Each number is a filter: one press shows only those, and
 * a second press shows all of them again. A state that nothing is in keeps its place and is written faintly.
 */
export function Counts({ counts, chosen, onChoose, label }: CountsProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would need a visible legend, and these are filters of the list below.
    <div
      className="ledger-counts"
      data-many={counts.length > 6 || undefined}
      role="group"
      aria-label={label}
    >
      {counts.map((count) => (
        <button
          key={count.key}
          type="button"
          className="ledger-count"
          data-tone={count.tone ?? "neutral"}
          data-none={count.value === 0 || undefined}
          disabled={count.value === null}
          aria-pressed={chosen === count.key}
          onClick={() => onChoose(chosen === count.key ? null : count.key)}
        >
          <span>{count.label}</span>
          {count.value === null ? (
            <i aria-hidden="true" />
          ) : (
            <>
              <strong aria-hidden="true">
                <Rolling value={count.value} />
              </strong>
              {/* The rolling digits are read one by one, so the number is there once more to be read. */}
              <span className="ledger-unseen"> {count.value}</span>
              {count.sum && <small className="ledger-digits"> {count.sum}</small>}
            </>
          )}
        </button>
      ))}
    </div>
  );
}

export interface FigureProps {
  label: string;
  value: ReactNode;
  unit?: string;
  /** When it was so, or what it is out of. */
  note?: ReactNode;
  tone?: "danger" | "warning";
}

/** Numbers of one object, side by side on one strip. They say what is, and nothing opens from them. */
export function Figures({ figures }: { figures: FigureProps[] }) {
  return (
    <dl className="ledger-figures">
      {figures.map((figure) => (
        <div key={`${figure.label}-${String(figure.note)}`} data-tone={figure.tone}>
          <dt>{figure.label}</dt>
          <dd>
            <span className="ledger-digits">
              <span>{figure.value}</span>
              {figure.unit && figure.value !== "–" && (
                <>
                  {" "}
                  <small>{figure.unit}</small>
                </>
              )}
            </span>
            {figure.note && <em>{figure.note}</em>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
