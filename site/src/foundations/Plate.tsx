import { Icon } from "@openlinkos/livery";
import type { IconName } from "@openlinkos/livery-spec";
import type { ReactNode } from "react";
import { copy, useWords } from "../words.ts";
import type { foundations } from "./names.ts";

const marks: readonly IconName[] = [
  "machine",
  "alert",
  "branch",
  "key",
  "refresh",
  "schedule",
  "terminal",
  "vault",
];
const letters = [
  ["en", "Aa"],
  ["zh-CN", "文"],
  ["de", "ß"],
  ["ar", "ع"],
] as const;

const buttons = copy(["OK", "Delete machine"], ["确定", "删除机器"]);
function Words() {
  const [not, but] = useWords(buttons);
  return (
    <span className="plate-words">
      <s>{not}</s>
      <b>{but}</b>
    </span>
  );
}

/** A foundation in one look, made of the tokens that it is about. */
const plates: Readonly<Record<(typeof foundations)[number]["id"], ReactNode>> = {
  principles: (
    <span className="plate-code">
      <code>intent=&quot;primary&quot;</code>
      <span className="plate-primary" />
    </span>
  ),
  colour: (
    <span className="plate-colours">
      {["accent-fill", "status-info-fill", "status-success-fill", "status-warning-fill"].map(
        (role) => (
          <i key={role} style={{ background: `var(--lv-color-${role})` }} />
        ),
      )}
      <i style={{ background: "var(--lv-color-status-danger-fill)" }} />
    </span>
  ),
  type: (
    <span className="plate-type">
      <b>Aa</b>
      <span>Aa</span>
      <code>Aa</code>
    </span>
  ),
  space: (
    <span className="plate-space">
      {["tight", "close", "normal", "wide", "section"].map((name) => (
        <i key={name} style={{ inlineSize: `var(--lv-space-${name})` }} />
      ))}
    </span>
  ),
  shape: (
    <span className="plate-shape">
      <i />
      <i />
      <i />
    </span>
  ),
  icons: (
    <span className="plate-icons">
      {marks.map((name) => (
        <Icon key={name} name={name} />
      ))}
    </span>
  ),
  modes: (
    <span className="plate-modes">
      <span data-mode="light">Aa</span>
      <span data-mode="dark">Aa</span>
    </span>
  ),
  motion: (
    <span className="plate-motion">
      <i />
    </span>
  ),
  layout: (
    <span className="plate-layout">
      <i />
      <i />
      <i />
      <i />
    </span>
  ),
  words: <Words />,
  accessibility: (
    <span className="plate-focus">
      <i />
    </span>
  ),
  languages: (
    <span className="plate-languages">
      {letters.map(([lang, letter]) => (
        <span key={lang} lang={lang}>
          {letter}
        </span>
      ))}
    </span>
  ),
};

export const Plate = ({ of }: { readonly of: (typeof foundations)[number]["id"] }) => (
  <span className="plate" aria-hidden="true">
    {plates[of]}
  </span>
);
