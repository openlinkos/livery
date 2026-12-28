import {
  Prose,
  ProseHeading,
  ProseTable,
} from "@openlinkos/livery-style-ledger/components/prose.tsx";
import { PublicPage, PublicPart } from "@openlinkos/livery-style-ledger/recipes/public-page.tsx";
import type { ChangesPage, DocumentPage, GuidePage, LostPage, VocabularyPage } from "../model.ts";
import { isOfSpec } from "../sources/links.ts";
import { headings } from "../sources/markdown.ts";
import { Lines } from "./code.tsx";
import { useAround } from "./context.tsx";
import { Document, Line, Markdown } from "./markdown.tsx";
import { Behind, Sheet, useShell } from "./shell.tsx";

export function DocumentView({ title, text, style, path }: DocumentPage) {
  return (
    <Sheet title={title} style={style} spec={isOfSpec(path)} contents={headings(text.markdown)}>
      <Document text={text} label={title} />
    </Sheet>
  );
}

export function GuideView({ title, lead, sections }: GuidePage) {
  return (
    <Sheet
      title={title}
      lead={lead}
      contents={sections.map((one) => ({ id: one.id, label: one.title }))}
    >
      <Prose>
        {sections.map((section) => [
          <ProseHeading key={section.id} level={2} id={section.id}>
            {section.title}
          </ProseHeading>,
          ...section.blocks.map((block, index) =>
            typeof block === "string" ? (
              <Markdown key={`${section.id}-${index}`} label={section.title}>
                {block}
              </Markdown>
            ) : (
              <Lines key={`${section.id}-${index}`} {...block} />
            ),
          ),
        ])}
      </Prose>
    </Sheet>
  );
}

export function VocabularyView({ title, lead, groups, written }: VocabularyPage) {
  const { words, language } = useAround();
  const lang = written === language ? undefined : written;
  return (
    <Sheet
      title={title}
      lead={
        <>
          <span lang={lang}>
            <Line file="spec/vocabulary.md">{lead}</Line>
          </span>{" "}
          {words.spec.vocabularyLead}
        </>
      }
      spec
      contents={groups.map((one) => ({ id: one.id, label: one.title }))}
    >
      <Behind language={written} />
      <Prose>
        {groups.map((group) => {
          const examples = group.entries.some((one) => one.examples);
          const places = group.entries.some((one) => one.places.length > 0);
          return [
            <ProseHeading key={`${group.id}-title`} level={2} id={group.id}>
              {group.title}
            </ProseHeading>,
            group.text && (
              <Markdown key={`${group.id}-text`} file="spec/vocabulary.md">
                {group.text}
              </Markdown>
            ),
            <ProseTable key={group.id} label={group.title}>
              <thead>
                <tr>
                  <th scope="col">{words.part.property}</th>
                  <th scope="col">{words.part.what}</th>
                  {examples && <th scope="col">{words.spec.examples}</th>}
                  {places && <th scope="col">{words.spec.in}</th>}
                </tr>
              </thead>
              <tbody>
                {group.entries.map((one) => (
                  <tr key={one.name} id={`${group.id}-${one.name}`}>
                    <th scope="row">
                      <code>{one.name}</code>
                    </th>
                    <td lang={lang}>
                      <Line>{one.what}</Line>
                    </td>
                    {examples && <td lang={lang}>{one.examples}</td>}
                    {places && (
                      <td>
                        {one.places.map((place, index) => (
                          <span key={place.to}>
                            {index > 0 && ", "}
                            <a href={place.to}>{place.label}</a>
                          </span>
                        ))}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </ProseTable>,
          ];
        })}
      </Prose>
    </Sheet>
  );
}

export function ChangesView({ title, lead, changes }: ChangesPage) {
  const { language } = useAround();
  const day = new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  });
  return (
    <Sheet title={title} lead={lead}>
      {changes.map((one) => (
        <article key={`${one.what}-${one.version}`}>
          <Prose>
            <ProseHeading
              level={2}
              id={`${one.text.of.replace(/\W+/g, "-").toLowerCase()}-${one.version}`}
            >
              {one.what} {one.version}
            </ProseHeading>
            <p>
              <time dateTime={one.date}>{day.format(new Date(one.date))}</time>
            </p>
          </Prose>
          <Document text={one.text} />
        </article>
      ))}
    </Sheet>
  );
}

export function LostView({ title, lead, places }: LostPage) {
  return (
    <PublicPage {...useShell()} title={title} lead={lead}>
      <PublicPart id="places" title={useAround().words.llms.pages}>
        <Prose>
          <ul>
            {places.map((one) => (
              <li key={one.to}>
                <a href={one.to}>{one.label}</a>
              </li>
            ))}
          </ul>
        </Prose>
      </PublicPart>
    </PublicPage>
  );
}
