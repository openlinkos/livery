import { neutral, styles } from "../styles.ts";
import { parts, useWords } from "../words.ts";

/** Every style that one can wear here, and the look without one. */
export function useStyleNames(): readonly { readonly id: string; readonly label: string }[] {
  const names = useWords(parts);
  return [
    ...styles.map(({ name, title }) => ({ id: name, label: title })),
    { id: neutral, label: names.neutral },
  ];
}
