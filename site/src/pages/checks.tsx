import {
  Prose,
  ProseHeading,
  ProseTable,
} from "@openlinkos/livery-style-ledger/components/prose.tsx";
import type { ChecksPage } from "../model.ts";
import { anchor, headings } from "../sources/markdown.ts";
import { useAround } from "./context.tsx";
import { Document, Line } from "./markdown.tsx";
import { Sheet } from "./shell.tsx";

export function ChecksView({ title, style, lead, counted, groups, rest }: ChecksPage) {
  const { words, language } = useAround();
  const text = words.checks;
  const lang = (of: string) => (of === language ? undefined : of);
  return (
    <Sheet
      title={title}
      style={style}
      lead={text.counted(counted.done, counted.all)}
      contents={[
        ...groups.map((one) => ({ id: anchor(one.title), label: one.title })),
        ...(rest ? headings(rest.markdown) : []),
      ]}
    >
      <Document text={lead} />
      <Prose>
        {groups.map((group) => [
          <ProseHeading key={`${group.title}-title`} level={2} id={anchor(group.title)}>
            {group.title}
          </ProseHeading>,
          <ProseTable key={group.title} label={group.title} stacks>
            <thead>
              <tr>
                <th scope="col">{text.number}</th>
                <th scope="col">{text.check}</th>
                <th scope="col">{text.passed}</th>
                <th scope="col">{text.result}</th>
                <th scope="col">{text.by}</th>
              </tr>
            </thead>
            <tbody lang={lang(group.language)}>
              {group.checks.map((one) => (
                <tr key={one.number} id={`check-${one.number}`}>
                  <td>{one.number}</td>
                  <td>
                    <Line file="spec/checks.md">{one.what}</Line>
                  </td>
                  <td data-label={text.passed}>
                    <Line file="spec/checks.md">{one.passed}</Line>
                  </td>
                  <td lang={lang(lead.language)} data-label={text.result}>
                    {one.result ? <Line file={lead.of}>{one.result}</Line> : text.noResult}
                  </td>
                  <td lang={lang(lead.language)} data-label={one.by && text.by}>
                    {one.by}
                  </td>
                </tr>
              ))}
            </tbody>
          </ProseTable>,
        ])}
      </Prose>
      {rest && <Document text={{ ...rest, ...(rest.behind && { behind: undefined }) }} />}
    </Sheet>
  );
}
