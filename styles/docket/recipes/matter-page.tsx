import type { ReactNode } from "react";
import { BackLink } from "../components/back-link";
import { Facts, type FactsProps } from "../components/facts";
import { Foot } from "../components/foot";
import { Slab } from "../components/slab";
import { lettersOf } from "../lib/language";
import type { Tone } from "../lib/tone";

export interface MatterPageProps {
  /** The way back to the list, as it was left. */
  back: { to: string; label: string };
  tone: Tone;
  /** The state in a word. */
  state: string;
  /** Since when, or until when. */
  since?: ReactNode;
  /** The name of the matter, as large as the plane allows. */
  name: string;
  /** What is the matter with it, in one sentence. */
  reason?: ReactNode;
  /** At the end of the first line, such as a code that can be copied. */
  code?: ReactNode;
  facts?: FactsProps["facts"];
  /** What the matter is judged by: Figures, Planes, Tabs. */
  children: ReactNode;
  /** The place in the list and the way to the next: a Turn. */
  turn?: ReactNode;
  /** What can be decided. The main action is last. */
  answers?: ReactNode;
}

/** One matter. Its state is a plane across the page with its name on it, and the answer is at the foot. */
export function MatterPage({
  back,
  tone,
  state,
  since,
  name,
  reason,
  code,
  facts,
  children,
  turn,
  answers,
}: MatterPageProps) {
  return (
    <>
      <article className="docket-case" data-docket-case>
        <Slab
          tone={tone}
          className="docket-case-head"
          word={state}
          with={since}
          end={
            <>
              {code}
              <BackLink to={back.to}>{back.label}</BackLink>
            </>
          }
        >
          <div>
            <h1 tabIndex={-1} data-long={lettersOf(name) > 28 || undefined}>
              <span key={name}>{name}</span>
            </h1>
            {reason && <p className="docket-case-reason">{reason}</p>}
          </div>
          {facts && <Facts facts={facts} />}
        </Slab>
        {children}
      </article>
      <Foot answers={answers}>{turn}</Foot>
    </>
  );
}
