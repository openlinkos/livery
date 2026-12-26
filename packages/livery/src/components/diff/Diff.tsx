"use client";

import {
  type DiffProps,
  diff,
  partAttributes,
  partVariables,
  rootAttributes,
} from "@openlinkos/livery-spec/runtime";
import { memo, type ReactNode, useEffect, useId, useMemo, useState } from "react";
import {
  HiddenText,
  report,
  Trigger,
  useArrange,
  useLivery,
  useMessages,
  useOverflowing,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { Callout } from "../callout/Callout.tsx";
import { compare, linesOf, type Row, type Stretch, stretches, whole } from "./compare.ts";
import { type Patch, read, Unreadable } from "./patch.ts";

/** What there is to show, and why a patch cannot be read. */
type Change = Patch & { readonly mistake?: string };

function changeOf({ before = "", after = "", patch }: DiffProps): Change {
  if (patch === undefined) {
    const rows = compare(before, after);
    return { rows, stretches: stretches(rows), binary: false };
  }
  try {
    return read(patch);
  } catch (error) {
    if (!(error instanceof Unreadable)) throw error;
    const rows = linesOf(patch).map((text): Row => ({ kind: "same", pieces: whole(text) }));
    const all: Stretch[] = [{ kind: "near", rows }];
    return { rows, stretches: all, binary: false, mistake: error.message };
  }
}

export function Diff(props: DiffProps) {
  const { before, after, patch, title, ref } = props;
  const message = useMessages(diff);
  const arrange = useArrange(diff);
  const { locale } = useLivery();
  const id = useId();
  // One for all lines. Making one for each number took longer than writing them.
  const places = useMemo(() => new Intl.NumberFormat(locale, { useGrouping: false }), [locale]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the title changes nothing of it
  const change = useMemo(() => changeOf(props), [before, after, patch]);
  const { rows, file, binary, mistake } = change;
  useEffect(() => {
    if (mistake) report(`The \`patch\` of a Diff cannot be read: ${mistake}.`);
  }, [mistake]);
  const count = (wanted: Row["kind"]) => rows.filter(({ kind }) => kind === wanted).length;
  const added = count("added");
  const removed = count("removed");
  const differs = added + removed > 0;
  const name = title ? { "aria-labelledby": id } : { "aria-label": message("label") };

  return (
    <figure {...rootAttributes(diff, {})} ref={ref} {...name}>
      {arrange("root", {
        title: title && (
          <figcaption {...partAttributes(diff, "title")} id={id}>
            {title}
          </figcaption>
        ),
        summary: !mistake && (
          <div {...partAttributes(diff, "summary")}>
            {file && <span {...partAttributes(diff, "file")}>{message(file)}</span>}
            {file && differs && " "}
            {binary && <span>{message("binary")}</span>}
            {!differs && !file && !binary && message("same")}
            {added > 0 && (
              <span {...partAttributes(diff, "added")}>{message("added", { count: added })}</span>
            )}
            {added > 0 && removed > 0 && " "}
            {removed > 0 && (
              <span {...partAttributes(diff, "removed")}>
                {message("removed", { count: removed })}
              </span>
            )}
          </div>
        ),
        problem: mistake && (
          <div {...partAttributes(diff, "problem")}>
            <Callout status="warning">{message("unreadable")}</Callout>
          </div>
        ),
        scroll: (differs || mistake) && <Lines name={name} change={change} places={places} />,
      })}
    </figure>
  );
}

interface LinesProps {
  readonly name: object;
  readonly change: Change;
  readonly places: Intl.NumberFormat;
}

function Lines({ name, change, places }: LinesProps) {
  const [scroll, overflowing] = useOverflowing("either");
  const { rows, stretches } = change;
  const highest = useMemo(
    () => rows.reduce((last, row) => Math.max(last, row.before ?? 0, row.after ?? 0), 0),
    [rows],
  );
  return (
    <div
      {...partAttributes(diff, "scroll", { overflowing })}
      // What scrolls has to be reachable without a pointer.
      {...(overflowing && { role: "region", tabIndex: 0, ...name })}
      ref={scroll}
      dir="ltr"
      style={partVariables(diff, { digits: String(highest).length })}
    >
      {/* One box, so that a change of its height is noticed. */}
      <div>
        <Stretches stretches={stretches} places={places} />
      </div>
    </div>
  );
}

interface StretchesProps {
  readonly stretches: readonly Stretch[];
  readonly places: Intl.NumberFormat;
}

/** As many lines as the style sheet expects in a box that the browser leaves out while it is far. */
const together = 100;

/**
 * About every hundred lines have a box. Only those near the view cost styles, layout and drawing.
 * What a box holds is cut off at its edge, so none begins or ends with a button, whose ring of the
 * focus is outside of it. A gap stands in the box of the line under it.
 */
function Stretches({ stretches, places }: StretchesProps) {
  const boxes: ReactNode[] = [];
  let inside: ReactNode[] = [];
  let lineComes = false;
  const close = () => {
    // Its key is its place.
    boxes.push(<div key={boxes.length}>{inside}</div>);
    inside = [];
  };
  for (const stretch of stretches) {
    if (stretch.kind === "far") {
      inside.push(<Fold key={`fold ${keyOf(stretch.rows[0])}`} {...stretch} places={places} />);
      lineComes = true;
      continue;
    }
    if (inside.length >= together && !lineComes) close();
    lineComes = stretch.kind === "gap";
    if (stretch.kind === "gap") {
      inside.push(<Gap key={`gap ${stretch.first}`} {...stretch} />);
      continue;
    }
    for (const [place, row] of stretch.rows.entries()) {
      if (inside.length >= together && place > 0) close();
      inside.push(<Line key={keyOf(row) ?? place} row={row} places={places} />);
    }
  }
  if (inside.length >= together && !lineComes) close();
  return (
    <>
      {boxes}
      {inside}
    </>
  );
}

interface FoldProps {
  readonly rows: readonly Row[];
  readonly places: Intl.NumberFormat;
}

function Fold({ rows, places }: FoldProps) {
  const message = useMessages(diff);
  const [open, setOpen] = useState(false);
  const inside = useMemo((): readonly Stretch[] => [{ kind: "near", rows }], [rows]);
  return (
    <>
      <div {...partAttributes(diff, "fold", { open })}>
        <Trigger aria-expanded={open}>
          <Button
            emphasis="quiet"
            icon={open ? "chevron-up" : "chevron-down"}
            onPress={() => setOpen(!open)}
          >
            {message("unchanged", { count: rows.length })}
          </Button>
        </Trigger>
      </div>
      {open && <Stretches stretches={inside} places={places} />}
    </>
  );
}

function Gap({ count, section }: { readonly count: number; readonly section: string }) {
  const message = useMessages(diff);
  return (
    <div {...partAttributes(diff, "gap")}>
      <span>{message("skipped", { count })}</span>{" "}
      {section.trim() && (
        <span {...partAttributes(diff, "section")} translate="no">
          {section.trim()}
        </span>
      )}
    </div>
  );
}

/** Nothing for the lines of a patch that could not be read. They have no place in a text. */
const keyOf = ({ before, after }: Partial<Row> = {}) =>
  before === undefined && after === undefined ? undefined : `${before} ${after}`;

const looks = {
  same: { part: "line", sign: " " },
  added: { part: "insertion", sign: "+" },
  removed: { part: "deletion", sign: "−" },
} as const;

interface LineProps {
  readonly row: Row;
  readonly places: Intl.NumberFormat;
}

const Line = memo(function Line({ row, places }: LineProps) {
  const { kind, before, after, pieces, unended } = row;
  const message = useMessages(diff);
  const { part, sign } = looks[kind];
  const number = (place: number | undefined) => (
    <span {...partAttributes(diff, "number")} aria-hidden="true">
      {place !== undefined && places.format(place)}
    </span>
  );
  const line = (
    <div {...partAttributes(diff, part)}>
      {keyOf(row) && (
        <>
          {number(before)}
          {number(after)}
          <span {...partAttributes(diff, "sign")} aria-hidden="true">
            {sign}
          </span>
        </>
      )}
      {kind !== "same" && (
        <HiddenText>{message(kind === "added" ? "lineAdded" : "lineRemoved")} </HiddenText>
      )}
      <span {...partAttributes(diff, "text")} translate="no">
        {pieces.map(({ text, changed }, index) =>
          changed ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: a piece is its place
            <span key={index} {...partAttributes(diff, "change")}>
              {text}
            </span>
          ) : (
            text
          ),
        )}
        {/* Gives an empty line its height, and a selection its line breaks. */}
        {"\n"}
      </span>
    </div>
  );
  if (!unended) return line;
  return (
    <>
      {line}
      <div {...partAttributes(diff, "ending")}>{message("ending")}</div>
    </>
  );
});
