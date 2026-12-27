import type { Icon } from "@phosphor-icons/react";
import { MagnifyingGlassMinusIcon, PlugsIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "../components/button";
import { Empty } from "../components/empty";
import { Foot } from "../components/foot";
import { Skeleton } from "../components/skeleton";

export interface LoadingProps {
  /** What is on its way, for a screen reader. */
  label: string;
  /** How many rows to draw. Take the number of the last time when it is known. */
  rows?: number;
}

/** The shape of a list, at the height at which its rows will be. */
export function Loading({ label, rows = 12 }: LoadingProps) {
  return (
    <div className="docket-loading" role="status" aria-label={label}>
      <i className="docket-loading-head" />
      {Array.from({ length: rows }, (_, index) => (
        // A row that is not there yet has nothing but its place.
        <div key={index} className="docket-loading-row">
          <span>
            <Skeleton shape="name" />
            <Skeleton shape="line" />
          </span>
          <Skeleton shape="number" />
        </div>
      ))}
    </div>
  );
}

export interface FailedProps {
  title: string;
  /** What did not answer, and what is still known. */
  children: ReactNode;
  retry: string;
  onRetry: () => void;
}

/** The content could not be loaded. It is the plane of something that is wrong, so that nobody takes it for an empty list. */
export function Failed({ title, children, retry, onRetry }: FailedProps) {
  return (
    <Empty
      icon={PlugsIcon}
      tone="danger"
      title={title}
      action={<Button onClick={onRetry}>{retry}</Button>}
    >
      {children}
    </Empty>
  );
}

export interface NoMatchProps {
  title: string;
  /** How to see everything again. */
  children: ReactNode;
  clear: string;
  onClear: () => void;
}

/** A search or a filter leaves nothing. */
export function NoMatch({ title, children, clear, onClear }: NoMatchProps) {
  return (
    <Empty
      icon={MagnifyingGlassMinusIcon}
      title={title}
      action={<Button onClick={onClear}>{clear}</Button>}
    >
      {children}
    </Empty>
  );
}

export interface MissingProps {
  /** The sign of the function in which the matter was looked for. */
  icon: Icon;
  title: string;
  /** Why an address can lead nowhere, such as a matter that was removed. */
  children: ReactNode;
  back: { to: string; label: string };
}

/** The address names a matter that is not there. It has the place of the matter, beside the list. */
export function Missing({ icon, title, children, back }: MissingProps) {
  return (
    <>
      <div className="docket-case" data-docket-case>
        <Empty whole icon={icon} title={title} action={<Button to={back.to}>{back.label}</Button>}>
          {children}
        </Empty>
      </div>
      <Foot />
    </>
  );
}

export interface NothingProps {
  /** The sign of what will be here. */
  icon: Icon;
  title: string;
  /** What will be here, and how the first one gets there. */
  children: ReactNode;
  action?: ReactNode;
}

/** Nothing is there yet. */
export function Nothing({ icon, title, children, action }: NothingProps) {
  return (
    <Empty icon={icon} title={title} action={action}>
      {children}
    </Empty>
  );
}
