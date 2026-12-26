import { useLooks } from "../looks.ts";
import { To } from "../parts/To.tsx";
import { copy, useWords } from "../words.ts";
import { foundations } from "./names.ts";

const words = copy(
  { others: "Other foundations", before: "Previous", after: "Next" },
  { others: "其他基础", before: "上一篇", after: "下一篇" },
);

/** The foundations before and after this one, at its end. */
export function Others({ id }: { readonly id: string }) {
  const { language } = useLooks().place.view;
  const { others, before, after } = useWords(words);
  const at = foundations.findIndex((one) => one.id === id);
  const lead = (label: string, one: (typeof foundations)[number] | undefined) =>
    one && (
      <To href={one.href}>
        <small>{label}</small>
        {one.title(language)}
      </To>
    );
  return (
    <nav className="others" aria-label={others}>
      {lead(before, foundations[at - 1])}
      {lead(after, foundations[at + 1])}
    </nav>
  );
}
