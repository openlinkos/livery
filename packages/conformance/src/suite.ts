import type {
  ComponentDefinition,
  Implementation,
  PropsOf,
  TerminalSettings,
} from "@openlinkos/livery-spec";
import type { AnyProps, Around } from "./mount.ts";
import type { Moves } from "./movement.ts";
import type { Check, ConformanceTarget } from "./target.ts";

/** How to bring about a part or a state that props alone do not. */
export interface Scenario {
  readonly props?: AnyProps;
  readonly around?: Around;
  /** What the person has chosen for terminals. */
  readonly terminal?: TerminalSettings;
  /** What a person does after it is rendered. */
  readonly act?: () => Promise<void>;
}

/**
 * The least a project has to write to use the component. A function for a component that holds
 * others, which it takes from the components under test: `({ TextInput }): FieldProps => ({ … })`.
 */
export type Base<Props = AnyProps> = Props | ((components: Implementation) => Props);

/** What the suite needs to know about a component beside its definition. */
export interface ComponentSuite {
  readonly definition: ComponentDefinition;
  readonly base: Base;
  /** What has to stand around the component, whatever is tested. */
  readonly around?: Around | undefined;
  /** Values for optional props, where the plain example that the suite would take does not do. */
  readonly samples?: AnyProps | undefined;
  /** For every part and state whose `when` is a sentence: how to get there. */
  readonly reach?: Readonly<Record<string, Scenario>> | undefined;
  /**
   * By the name of a choice: what there has to be so that its words look different, such as several
   * things with a distance between them.
   */
  readonly apart?: Readonly<Record<string, Scenario>> | undefined;
  /** For every such part and state that all the others have: how to be without it. */
  readonly without?: Readonly<Record<string, Scenario>> | undefined;
  /** The moments of a component that the specification does not have, for a test of the suite. */
  readonly movements?: Moves | undefined;
  /** The requirements that only this component has. */
  readonly checks: readonly Check[];
}

export function defineSuite<const Definition extends ComponentDefinition>(
  definition: Definition,
  suite: {
    readonly base: Base<PropsOf<Definition>>;
    readonly around?: Around;
    readonly samples?: Partial<PropsOf<Definition>>;
    readonly reach?: Readonly<Record<string, Scenario>>;
    readonly apart?: Readonly<Partial<Record<keyof Definition["props"] & string, Scenario>>>;
    readonly without?: Readonly<Record<string, Scenario>>;
    readonly movements?: Moves;
    readonly checks: Readonly<Record<string, Omit<Check, "id">>>;
  },
): ComponentSuite {
  return {
    definition,
    base: suite.base as Base,
    around: suite.around,
    samples: suite.samples as AnyProps | undefined,
    reach: suite.reach,
    apart: suite.apart as Readonly<Record<string, Scenario>> | undefined,
    without: suite.without,
    movements: suite.movements,
    checks: Object.entries(suite.checks).map(([key, check]) => ({
      id: `${definition.name}/${key}`,
      ...check,
    })),
  };
}

/** The least props, for the components under test. */
export function baseProps(suite: ComponentSuite, target: ConformanceTarget): AnyProps {
  const { base } = suite;
  return typeof base === "function" ? base(target.components) : base;
}

/** Counts how often it was called and keeps the values. */
export function recorder<Value = undefined>() {
  const values: Value[] = [];
  return {
    values,
    call: (value?: Value) => {
      values.push(value as Value);
    },
    get count() {
      return values.length;
    },
  };
}
