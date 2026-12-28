import { kindMarks } from "../app/kinds";
import { Mark, type MarkProps } from "../ledger/components/mark";
import type { Kind } from "../logic/types";
import { kinds } from "../logic/words";

export const KindMark = ({ kind, size }: { kind: Kind; size?: MarkProps["size"] }) => (
  <Mark {...kindMarks[kind]} size={size} label={kinds[kind]} />
);
