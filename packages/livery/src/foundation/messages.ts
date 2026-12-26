import type {
  ComponentDefinition,
  ComponentName,
  components,
  MessageDefinition,
} from "@openlinkos/livery-spec/runtime";
import { useLivery } from "./provider.tsx";

/** `Link.newTab`: every sentence that a component says by itself. */
export type MessageName = {
  [Name in ComponentName]: (typeof components)[Name] extends { messages: infer Messages }
    ? `${Name}.${keyof Messages & string}`
    : never;
}[ComponentName];

export type MessageOverrides = Readonly<Partial<Record<MessageName, string>>>;

type Values = Readonly<Record<string, string | number>>;

/**
 * The words of a component in the language of the interface, with `{name}` filled in. Numbers are
 * written the way the language does.
 */
export function useMessages<
  Definition extends ComponentDefinition & {
    readonly messages: Readonly<Record<string, MessageDefinition>>;
  },
>(definition: Definition) {
  const { locale, messages } = useLivery();
  const language = locale.startsWith("zh") ? "zh-CN" : "en";
  return (key: keyof Definition["messages"] & string, values: Values = {}): string => {
    const own = messages[`${definition.name}.${key}` as MessageName];
    const text = own ?? definition.messages[key]?.[language] ?? "";
    return text.replaceAll(/\{(\w+)\}/g, (_, name: string) => {
      const value = values[name] ?? "";
      return typeof value === "number" ? new Intl.NumberFormat(locale).format(value) : value;
    });
  };
}
