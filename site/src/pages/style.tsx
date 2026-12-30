import {
  Prose,
  ProseHeading,
  ProseTable,
} from "@openlinkos/livery-style-ledger/components/prose.tsx";
import { Swatch } from "@openlinkos/livery-style-ledger/components/swatch.tsx";
import type { StylePage, ValuesPage } from "../model.ts";
import { anchor } from "../sources/markdown.ts";
import { Can } from "./can.tsx";
import { Lines } from "./code.tsx";
import { useAround } from "./context.tsx";
import { Line } from "./markdown.tsx";
import { Behind, Sheet, Showing } from "./shell.tsx";
import { Without } from "./without.tsx";

const Points = ({ of }: { of: string[] }) => (
  <ul>
    {of.map((one) => (
      <li key={one}>{one}</li>
    ))}
  </ul>
);

export function StyleView({
  title,
  style,
  screens,
  start,
  suits,
  capabilities,
  signature,
  decisions,
  facts,
}: StylePage) {
  const { words, language } = useAround();
  const lang = style.language === language ? undefined : style.language;
  return (
    <Sheet title={title} style={style} lead={<span lang={lang}>{style.summary}</span>}>
      <Behind language={style.language} />
      <Showing style={style} shown={screens} size="page" />
      <Prose>
        <ProseHeading level={2} id="start">
          {start.title}
        </ProseHeading>
        <p>
          <Line>{start.text}</Line>
        </p>
        {start.code.map((one) => (
          <Lines key={one.lines} {...one} />
        ))}
        <ProseHeading level={2} id="for">
          {suits.title}
        </ProseHeading>
        <Prose lang={lang}>
          <Points of={suits.for} />
        </Prose>
        <p>{suits.notForTitle}</p>
        <Prose lang={lang}>
          <Points of={suits.notFor} />
        </Prose>
        <ProseHeading level={2} id="can">
          {capabilities.title}
        </ProseHeading>
        <p>
          {capabilities.text} <a href={capabilities.more.to}>{capabilities.more.label}</a>
        </p>
        <Can groups={capabilities.groups} lang={lang} />
        <ProseHeading level={2} id="signature">
          {signature.title}
        </ProseHeading>
        <p lang={lang}>{signature.text}</p>
        <ProseHeading level={2} id="decisions">
          {decisions.title}
        </ProseHeading>
        <p>{decisions.text}</p>
        <ProseTable label={decisions.title}>
          <thead>
            <tr>
              <th scope="col">{words.style.question}</th>
              <th scope="col">{words.style.answer}</th>
            </tr>
          </thead>
          <tbody>
            {decisions.rows.map((row) => (
              <tr key={row.name}>
                <td>{row.question}</td>
                <td lang={lang}>{row.answer}</td>
              </tr>
            ))}
          </tbody>
        </ProseTable>
        <ProseHeading level={2} id="facts">
          {facts.title}
        </ProseHeading>
        <ProseTable label={facts.title}>
          <tbody>
            {facts.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{row.to ? <a href={row.to}>{row.value}</a> : row.value}</td>
              </tr>
            ))}
          </tbody>
        </ProseTable>
      </Prose>
    </Sheet>
  );
}

export function ValuesView({ title, lead, style, groups, on, titles, without }: ValuesPage) {
  const { words, language } = useAround();
  const lang = titles === language ? undefined : titles;
  return (
    <Sheet
      title={title}
      style={style}
      lead={lead}
      contents={groups.map((one) => ({ id: anchor(one.title), label: one.title }))}
    >
      <Prose>
        {groups.map((group) => {
          const colours = group.values.some((one) => one.light);
          return [
            <ProseHeading key={`${group.title}-title`} level={2} id={anchor(group.title)}>
              <span lang={lang}>{group.title}</span>
            </ProseHeading>,
            group.text && (
              <p key={`${group.title}-text`} lang={lang}>
                {group.text}
              </p>
            ),
            <ProseTable key={group.title} label={group.title} stacks>
              <thead>
                <tr>
                  {colours && <th scope="col">{words.stage.mode}</th>}
                  <th scope="col">{words.values.name}</th>
                  <th scope="col">{words.values.job}</th>
                  <th scope="col">{words.values.written}</th>
                </tr>
              </thead>
              <tbody>
                {group.values.map((one) => (
                  <tr key={one.name} id={one.name.slice(2)}>
                    {colours && (
                      <td>
                        {one.light && one.dark && (
                          <Swatch
                            light={one.light}
                            dark={one.dark}
                            on={on}
                            label={words.values.colour(one.name)}
                          />
                        )}
                      </td>
                    )}
                    <th scope="row">
                      <code>{one.name}</code>
                    </th>
                    <td>{one.what && <Line>{one.what}</Line>}</td>
                    <td>
                      <code>{one.written}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </ProseTable>,
          ];
        })}
        <Without of={without} title={words.values.without} />
      </Prose>
    </Sheet>
  );
}
