export interface PassageStep {
  label: string;
  /** The day on which it happened or is expected. */
  day?: string;
  at: "done" | "now" | "next" | "wrong";
}

/** The course of something from its beginning to its end: what is behind it, where it stands, what comes. */
export function Passage({ label, steps }: { label: string; steps: PassageStep[] }) {
  return (
    <ol className="loans-passage" aria-label={label}>
      {steps.map((step) => (
        <li
          key={step.label}
          data-at={step.at}
          aria-current={step.at === "now" ? "step" : undefined}
        >
          <strong>{step.label}</strong>
          <small className="ledger-digits">{step.day ?? "–"}</small>
        </li>
      ))}
    </ol>
  );
}
