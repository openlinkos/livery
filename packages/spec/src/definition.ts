import type { ReactNode, Ref } from "react";
import type { Family } from "./families.ts";
import type { Habits } from "./habits.ts";
import type { IconName } from "./icons.ts";

interface PropBase {
  /** One or two sentences for the person or agent who writes the prop. */
  readonly description: string;
  readonly required?: true;
}

/** One of a closed list of words, each with its meaning. */
export interface EnumProp extends PropBase {
  readonly type: "enum";
  readonly values: Readonly<Record<string, string>>;
  /** Without a default and without `required`, leaving the prop out is a choice of its own. */
  readonly default?: string;
  /** Why two of the words may look the same. Without it every pair looks different. */
  readonly alike?: string;
  /** The words can be told apart without colours too, as those of `status` always can. */
  readonly withoutColor?: true;
}

/** Yes or no. Always no when left out, so a boolean is named for the exception. */
export interface BooleanProp extends PropBase {
  readonly type: "boolean";
  readonly controlled?: true;
}

/** Words for people: they are read, spoken and translated. */
export interface TextProp extends PropBase {
  readonly type: "text";
}

/** A string for machines, such as an address, an ID or what a person typed. Never translated. */
export interface StringProp extends PropBase {
  readonly type: "string";
  /** Can be `null`: nothing is chosen. Left out would mean that the component keeps the value. */
  readonly nullable?: true;
  readonly controlled?: true;
}

export interface StringsProp extends PropBase {
  readonly type: "strings";
  readonly controlled?: true;
}

export interface NumberProp extends PropBase {
  readonly type: "number";
  /** Can be `null`: nothing was entered. */
  readonly nullable?: true;
  readonly controlled?: true;
}

/** Content: text or components. */
export interface NodeProp extends PropBase {
  readonly type: "node";
}

/** The name of an icon, see `icons.ts`. */
export interface IconProp extends PropBase {
  readonly type: "icon";
}

/** Something the project does in response. It gets the new value and nothing else. */
export interface EventProp extends PropBase {
  readonly type: "event";
  /**
   * The kind of the value. For a kind that is not here, `typescript` names the type for readers, and
   * the component's `definition.ts` writes the real one by hand.
   */
  readonly gives?: keyof Gives | { readonly typescript: string };
  /** What the project returns is waited for, so it can be an `async` function. */
  readonly awaited?: true;
}

/** A list of things of one kind, as data. Each entry is drawn as one `part`. */
export interface ItemsProp extends PropBase {
  readonly type: "items";
  readonly part: string;
  readonly fields: Readonly<Record<string, PropDefinition>>;
}

/** A few values that belong together, such as the two ends of a range. */
export interface RecordProp extends PropBase {
  readonly type: "record";
  readonly fields: Readonly<Record<string, PropDefinition>>;
}

/**
 * A type that the kinds above cannot say, such as a generic one. `typescript` is for readers. The
 * component's `definition.ts` writes the real type into its props by hand.
 */
export interface TypedProp extends PropBase {
  readonly type: "typed";
  readonly typescript: string;
  readonly controlled?: true;
}

export type PropDefinition =
  | EnumProp
  | BooleanProp
  | TextProp
  | StringProp
  | StringsProp
  | NumberProp
  | NodeProp
  | IconProp
  | EventProp
  | ItemsProp
  | RecordProp
  | TypedProp;

/**
 * Props that bring a part or a state about. A word stands for that choice and a number for that
 * value; `true` and `false` stand for a boolean, and for any other prop they mean "given" and "not
 * given". All of them have to hold.
 */
export type Condition = Readonly<Record<string, string | number | boolean>>;

/**
 * When something is there: with these props, with any one of several sets of props, or, as a
 * sentence, when something happens that props do not say. For a sentence the component's suite shows
 * how to get there.
 */
export type When = Condition | readonly Condition[] | string;

export interface PartDefinition {
  readonly description: string;
  /**
   * The part that contains it: `root` when left out, `document` when it stands beside the root.
   * Without the container it is not there either, so `when` does not repeat what that needs.
   */
  readonly in?: string;
  /** Without this the part is always there. */
  readonly when?: When;
  /**
   * There is one for each entry of a list, so there can be none or several. `in view`: a long list
   * draws only those in view, so where one stands among its neighbours says nothing about it.
   */
  readonly many?: true | "in view";
  /** The look it shares with parts of other components. */
  readonly family?: Family;
  /** Why it can be there and not be seen, such as “it is closed”. Others are seen whenever they are. */
  readonly mayHide?: string;
  /** Nobody sees it: it is there for assistive technology, for the browser or for a form. */
  readonly unseen?: true;
  /** A person fills it in or ticks it, so its edge can be seen. Always so in the family `field`. */
  readonly edge?: true;
  /**
   * That a person can act on it. `focus`: by keyboard and pointer. `pointer`: by pointer only,
   * because the keyboard has another way. `inline`: a link in a line of text, which the rule for
   * the size of targets leaves out.
   */
  readonly interactive?: "focus" | "pointer" | "inline";
  /**
   * The choices that it shows and that come from no prop of the component and no field of its
   * entries: a word that a function takes, or one that is worked out. Name, then words with their
   * meaning. A choice of an entry stands on the part of the entry by itself; name it here for a part
   * inside that one which shows it as well.
   */
  readonly choices?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

export interface StateDefinition {
  readonly description: string;
  readonly when: When;
  /** The part that shows it. `root` when left out. */
  readonly on?: string;
  /**
   * What says the same to a person, so that the look of the part itself may stay as it is. The name
   * of a part that is there only then, or says something else then. Or a sentence, where the content
   * says it.
   */
  readonly shownBy?: string;
}

/** A value that the component gives to the style sheet, as a custom property on the part. */
export interface VariableDefinition {
  /** What it says, with its range. */
  readonly description: string;
  readonly on: string | readonly string[];
}

/** Words that the component says by itself. `{name}` marks a value that is filled in. */
export interface MessageDefinition {
  readonly description: string;
  readonly en: string;
  readonly "zh-CN": string;
}

type ElementName = Extract<keyof typeof globalThis, `HTML${string}Element` | "SVGSVGElement">;

/**
 * The interface of a component: what a project may say, and what a style may rely on.
 *
 * It is plain data, so that TypeScript types, the conformance suite, the documentation, the command
 * line and the site all read the same definition.
 */
export interface ComponentDefinition {
  readonly name: string;
  /** One sentence: what it is for. */
  readonly summary: string;
  readonly props: Readonly<Record<string, PropDefinition>>;
  readonly parts: Readonly<Record<string, PartDefinition>> & { readonly root: PartDefinition };
  /** A list for a state that several parts can have, each with its own reason. */
  readonly states: Readonly<Record<string, StateDefinition | readonly StateDefinition[]>>;
  /** Values that a style can only have from here: `share` is `--livery-share`. */
  readonly variables?: Readonly<Record<string, VariableDefinition>>;
  /**
   * Where `ref` points: the element that takes the focus, or the root when none does. With
   * `contains` it is the root of a component that this one consists of, one of those named.
   *
   * `functions` are what the element can do besides what every element can, as a `<video>` can play:
   * what a button outside the component asks of it, and no value says. `typescript` is for readers.
   * The component's `definition.ts` writes the real types into an interface: that of `Terminal` is
   * `TerminalElement`.
   */
  readonly ref:
    | {
        readonly part: string;
        readonly element: ElementName;
        readonly functions?: Readonly<
          Record<string, { readonly description: string; readonly typescript: string }>
        >;
      }
    | { readonly contains: readonly string[]; readonly element: ElementName };
  /** As wide as what is in it, wherever it stands. Others are as wide as the room they are given. */
  readonly ownWidth?: true;
  /**
   * That it runs from left to right in every language, as code and time do. `true`, or the words of
   * the choices with which it does.
   */
  readonly leftToRight?: true | Condition;
  readonly messages?: Readonly<Record<string, MessageDefinition>>;
  /**
   * Functions exported beside the component. `typescript` is for readers. The component's
   * `definition.ts` writes the real types into an interface: that of `Toasts` is `ToastsFunctions`.
   */
  readonly functions?: Readonly<
    Record<string, { readonly description: string; readonly typescript: string }>
  >;
}

interface Gives {
  readonly boolean: boolean;
  readonly string: string;
  readonly "string or null": string | null;
  // A new list each time, so a project can keep it as `useState<string[]>([])`.
  readonly strings: string[];
  readonly number: number;
  readonly "number or null": number | null;
}

/** The number of a word that is one, so that `columns={3}` can be written for `columns="3"`. */
type NumberOf<Word> = Word extends `${infer Value extends number}` ? Value : never;

/** The same type without the name it was made with, which would fill the messages of the compiler. */
type Plain<Type> = { [Key in keyof Type]: Type[Key] } & {};

type ValueOf<P> = P extends { nullable: true }
  ? (P extends { type: "number" } ? number : string) | null
  : P extends { type: "enum"; values: infer Values }
    ? keyof Values | NumberOf<keyof Values>
    : P extends { type: "boolean" }
      ? boolean
      : P extends { type: "text" | "string" }
        ? string
        : P extends { type: "strings" }
          ? readonly string[]
          : P extends { type: "number" }
            ? number
            : P extends { type: "node" }
              ? ReactNode
              : P extends { type: "icon" }
                ? IconName
                : P extends { type: "event"; gives: infer Kind extends keyof Gives }
                  ? (value: Gives[Kind]) => void
                  : P extends { type: "event"; awaited: true }
                    ? // biome-ignore lint/suspicious/noConfusingVoidType: it returns nothing, or a promise
                      () => void | Promise<unknown>
                    : P extends { type: "event" }
                      ? () => void
                      : P extends { type: "items"; fields: infer Fields }
                        ? readonly Plain<FieldsOf<Fields>>[]
                        : P extends { type: "record"; fields: infer Fields }
                          ? Plain<FieldsOf<Fields>>
                          : unknown;

type RequiredKeys<Props> = {
  [Key in keyof Props]: Props[Key] extends { required: true } ? Key : never;
}[keyof Props];

type FieldsOf<Props> = {
  readonly [Key in RequiredKeys<Props>]: ValueOf<Props[Key]>;
} & {
  readonly [Key in Exclude<keyof Props, RequiredKeys<Props>>]?: ValueOf<Props[Key]> | undefined;
};

/**
 * The React props that a definition stands for. Each component gives them a name of its own, as in
 * `interface ButtonProps extends PropsOf<typeof button>`, which is then what a message says.
 */
export type PropsOf<Definition extends ComponentDefinition> = FieldsOf<Definition["props"]> & {
  readonly ref?: Ref<InstanceType<(typeof globalThis)[Definition["ref"]["element"]]>> | undefined;
} & Omit<Habits, keyof Definition["props"]>;

type FilledKeys<Props> = {
  [Key in keyof Props]: Props[Key] extends { controlled: true }
    ? never
    : Props[Key] extends { type: "boolean" } | { type: "enum"; default: string }
      ? Key
      : never;
}[keyof Props];

/** The props of a component after `withDefaults`. */
export type FilledProps<Definition extends ComponentDefinition, Props> = Omit<
  Props,
  FilledKeys<Definition["props"]>
> & {
  readonly [Key in FilledKeys<Definition["props"]> & keyof Props]-?: Exclude<
    Props[Key],
    undefined | number
  >;
};

/** Every state with its part and its reason. One that several parts can have is there for each. */
export function statesOf(
  definition: ComponentDefinition,
): readonly (readonly [string, StateDefinition & { readonly on: string }])[] {
  return Object.entries(definition.states).flatMap(([name, state]) =>
    ([state].flat() as StateDefinition[]).map((one) => [name, { on: "root", ...one }] as const),
  );
}

/** The default of a prop: a word for an enum, `false` for a boolean the project does not control. */
export function defaultOf(prop: PropDefinition | undefined): string | false | undefined {
  if (prop?.type === "enum") return prop.default;
  if (prop?.type === "boolean" && !prop.controlled) return false;
  return undefined;
}

/** Fills in what the project left out. `null` was not left out: it says that there is nothing. */
export function withDefaults<Definition extends ComponentDefinition, Props extends object>(
  definition: Definition,
  props: Props,
): FilledProps<Definition, Props> {
  const filled = { ...props } as Record<string, unknown>;
  for (const [name, prop] of Object.entries(definition.props)) {
    if (filled[name] === undefined) filled[name] = defaultOf(prop);
    // `columns={3}` is `columns="3"`.
    else if (prop.type === "enum" && typeof filled[name] === "number")
      filled[name] = String(filled[name]);
  }
  return filled as FilledProps<Definition, Props>;
}
