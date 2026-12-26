/** The message when a value is written that none of the entries has. */
export interface NoEntryHasTheId<Id extends string> {
  readonly id: Id;
}

type Fits<Value extends string, Id extends string> = string extends Value
  ? [Id] extends [never]
    ? NoEntryHasTheId<Value>
    : unknown
  : [Exclude<Value, Id>] extends [never]
    ? unknown
    : NoEntryHasTheId<Exclude<Value, Id>>;

/**
 * The `value` of something to pick from, whose entries have the IDs `Id`. A plain `string` is taken
 * as it is, because it comes from a state or an address. A word that no entry has is an error.
 */
export type Picked<Value extends string, Id extends string> = Value &
  Fits<NoInfer<Value>, NoInfer<Id>>;

/**
 * What the project gets back: one of the IDs. When the types do not know them, because the entries
 * come from a server or from an array without `as const`, it is what the project calls its `value`.
 */
export type Handed<Value extends string, Id extends string> = string extends Id
  ? NoInfer<Value>
  : NoInfer<Id>;

/** The props of a control of which one entry is picked, or `Nothing`. */
export interface OnePicked<Id extends string, Value extends string, Nothing = null> {
  readonly value?: Picked<Value, Id> | Nothing | undefined;
  readonly defaultValue?: Picked<Value, Id> | Nothing | undefined;
  readonly onValueChange?: ((id: Handed<Value, Id>) => void) | undefined;
}

/** The props of a control of which several entries are picked. */
export interface SeveralPicked<Id extends string, Value extends string> {
  readonly value?: readonly Picked<Value, Id>[] | undefined;
  readonly defaultValue?: readonly Picked<Value, Id>[] | undefined;
  readonly onValueChange?: ((ids: Handed<Value, Id>[]) => void) | undefined;
}

/**
 * How a control gives its value. Only one that is `clearable` gives `null`, so that a project which
 * always has a value can keep it as `useState(443)`.
 */
export type Clearable<Value> =
  | {
      readonly clearable?: false | undefined;
      readonly onValueChange?: ((value: Value) => void) | undefined;
    }
  | {
      readonly clearable: boolean;
      readonly onValueChange?: ((value: Value | null) => void) | undefined;
    };
