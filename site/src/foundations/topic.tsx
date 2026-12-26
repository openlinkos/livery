import type { ReactNode } from "react";
import { Columns } from "../parts/Columns.tsx";
import "../parts/prose.css";
import type { View } from "../place.ts";

export type Language = View["language"];

/** One part of a page about a foundation: what it is about, and the thing itself. */
export interface Part {
  readonly id: string;
  readonly title: string;
  /** What one has to know, in a sentence or three. */
  readonly about?: ReactNode;
  readonly body?: ReactNode;
}

/** What the file of a foundation gives: its parts, in the language of the page. */
export type Topic = (language: Language, style: string) => readonly Part[];

/** A few rules, one line each. */
export const Rules = ({ items }: { readonly items: readonly ReactNode[] }) => (
  <ul className="rules-list">
    {items.map((item, index) => (
      <li key={index}>{item}</li>
    ))}
  </ul>
);

interface PlainTableProps {
  readonly label: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly ReactNode[])[];
}

/** A table of a foundation, which looks like one of a document. */
export const PlainTable = ({ label, columns, rows }: PlainTableProps) => (
  <div className="prose">
    <Columns label={label} heads={columns.map((name) => ({ name }))} rows={rows} />
  </div>
);
