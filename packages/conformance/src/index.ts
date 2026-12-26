import type { ComponentName } from "@openlinkos/livery-spec";
import { describe, test } from "vitest";
import { contractChecks } from "./contract.ts";
import { styleChecks } from "./style.ts";
import type { ComponentSuite } from "./suite.ts";
import { suites } from "./suites.generated.ts";
import type { Check, ConformanceTarget } from "./target.ts";
import { checkLimit, inTurn } from "./turns.ts";

export { contractChecks } from "./contract.ts";
export * from "./mount.ts";
export { styleRules } from "./sheets.ts";
export { styleChecks } from "./style.ts";
export { type ComponentSuite, defineSuite, recorder, type Scenario } from "./suite.ts";
export type { Check, ConformanceTarget, Wrapped } from "./target.ts";
export { checkLimit, inTurn } from "./turns.ts";
export { suites };

const all: readonly ComponentSuite[] = Object.values(suites);

/** Every requirement of the specification that a machine can check. */
export const checks: readonly Check[] = [
  ...styleChecks(all.map(({ definition }) => definition)),
  ...all.flatMap((suite) => [...contractChecks(suite), ...suite.checks]),
];

/**
 * Runs the whole suite against an implementation and the style sheets in the document. Call it in a
 * Vitest file that runs in browser mode. "Conforms" means that every check passes.
 *
 * With `only`, it runs the checks of one component, or those of the style. Files run at the same
 * time, so a file for each component takes less time than one for all.
 */
export function runConformance(
  target: ConformanceTarget,
  { only }: { readonly only?: ComponentName | "style" } = {},
): void {
  const wanted = checks.filter(({ id }) => {
    const component = all.find(({ definition }) => id.startsWith(`${definition.name}/`));
    return only === undefined || only === (component?.definition.name ?? "style");
  });
  describe(`${target.name} conforms to the Livery specification`, () => {
    test.each(wanted.map((check) => [check.id, check.requires, check] as const))(
      "%s: %s",
      async (_id, _requires, check) => {
        await inTurn(() => check.run(target));
      },
      checkLimit,
    );
  });
}
