import { ProseHeading, ProseTable } from "@openlinkos/livery-style-ledger/components/prose.tsx";
import type { PartsPage } from "../model.ts";
import { useAround } from "./context.tsx";
import { Line } from "./markdown.tsx";

/** The names of the vocabulary that a style does without, with what it uses in their place. */
export function Without({ of, title }: { of: PartsPage["without"]; title: string }) {
  const { words, language } = useAround();
  if (of.length === 0) return null;
  return (
    <>
      <ProseHeading level={2} id="without">
        {title}
      </ProseHeading>
      <ProseTable label={title}>
        <thead>
          <tr>
            <th scope="col">{words.part.property}</th>
            <th scope="col">{words.parts.instead}</th>
          </tr>
        </thead>
        <tbody>
          {of.map((one) => (
            <tr key={one.name}>
              <th scope="row">
                <code>{one.name}</code>
              </th>
              <td lang={one.language === language ? undefined : one.language}>
                <Line>{one.instead}</Line>
              </td>
            </tr>
          ))}
        </tbody>
      </ProseTable>
    </>
  );
}
