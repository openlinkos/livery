import {
  type ComponentDefinition,
  type motionAttributes,
  type motionVariables,
  partSelector,
} from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { type AnyProps, mount, settled } from "../mount.ts";
import { probed } from "../movement.ts";
import type { Check } from "../target.ts";

type Sign = (typeof motionAttributes)[number];
type Variable = keyof typeof motionVariables;

interface Way {
  readonly requires: string;
  readonly from: AnyProps;
  readonly to: AnyProps;
  /** The part that moves. */
  readonly part: string;
  readonly sign: Sign;
  /** The values that a style cannot do without. */
  readonly gives?: readonly Variable[];
}

/** The parts that were marked while something was done, with the values they had at that time. */
export async function markedBy(
  sign: string,
  selector: string,
  gives: readonly Variable[],
  act: () => unknown,
): Promise<Record<string, string>[]> {
  const found: Record<string, string>[] = [];
  const note = (records: readonly MutationRecord[]) => {
    const nodes = records.flatMap(({ target, addedNodes }) => [target, ...addedNodes]);
    for (const node of new Set(nodes)) {
      if (!(node instanceof HTMLElement || node instanceof SVGElement)) continue;
      const marked = [node, ...node.querySelectorAll<HTMLElement>(`[${sign}]`)];
      for (const element of marked) {
        if (!element.hasAttribute(sign) || !element.closest(selector)) continue;
        const values = gives.map((name) => [
          name,
          element.style.getPropertyValue(`--livery-${name}`),
        ]);
        found.push({ sign: element.getAttribute(sign) ?? "", ...Object.fromEntries(values) });
      }
    }
  };
  const observer = new MutationObserver(note);
  observer.observe(document.body, { subtree: true, childList: true, attributeFilter: [sign] });
  try {
    await probed(`[${sign}]`, async () => {
      await act();
      note(observer.takeRecords());
      await settled();
    });
  } finally {
    observer.disconnect();
  }
  return found;
}

/** That a part says how it gets from one place, size or word to the next one. */
export function movesCheck(
  definition: ComponentDefinition,
  { requires, from, to, part, sign, gives = [] }: Way,
): Omit<Check, "id"> {
  return {
    requires,
    async run(target) {
      const { update } = await mount(target, definition.name, from);
      await settled();
      const selector = partSelector(definition, part);
      const marked = await markedBy(sign, selector, gives, () => update(to));
      expect(marked.length, `"${part}" with ${sign}`).toBeGreaterThan(0);
      for (const name of gives) {
        const values = marked.map((one) => one[name]);
        expect(values, `--livery-${name} of "${part}"`).not.toContain("");
      }
    },
  };
}

/** That the mark of a choice can go from the entry that was chosen to the one that is. */
export const slidesCheck = (
  definition: ComponentDefinition,
  { part, from, to }: Pick<Way, "part" | "from" | "to">,
): Omit<Check, "id"> =>
  movesCheck(definition, {
    requires: "says where the choice was before, so that its mark can go from there",
    part,
    from,
    to,
    sign: "data-selecting",
    gives: ["move-x", "move-y", "scale-x", "scale-y"],
  });
