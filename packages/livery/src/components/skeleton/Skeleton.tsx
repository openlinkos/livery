"use client";

import {
  partAttributes,
  rootAttributes,
  type SkeletonProps,
  skeleton,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { HiddenText, useMessages } from "../../foundation/index.ts";

const usual = { text: 3, rows: 5, fields: 3, cards: 3, block: 1 };
const bars = { text: 1, rows: 3, fields: 2, cards: 1, block: 1 };

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index);

export function Skeleton(props: SkeletonProps) {
  const { shape, count, label, ref } = withDefaults(skeleton, props);
  const message = useMessages(skeleton);
  return (
    <div {...rootAttributes(skeleton, { shape })} ref={ref} role="status">
      <HiddenText>{label ? message("loadingThis", { label }) : message("loading")}</HiddenText>
      {upTo(Math.max(1, Math.trunc(count ?? usual[shape]))).map((entry) => (
        <div key={entry} {...partAttributes(skeleton, "entry")} aria-hidden="true">
          {upTo(bars[shape]).map((bar) => (
            <div key={bar} {...partAttributes(skeleton, "bar")} />
          ))}
        </div>
      ))}
    </div>
  );
}
