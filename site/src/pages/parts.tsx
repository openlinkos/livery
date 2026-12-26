import { Gallery } from "@openlinkos/livery-style-ledger/components/gallery.tsx";
import {
  Prose,
  ProseHeading,
  ProseTable,
} from "@openlinkos/livery-style-ledger/components/prose.tsx";
import { StillPicture } from "../islands/showcase.tsx";
import type { PartPage, PartsPage, Property } from "../model.ts";
import { onGitHub } from "../sources/repository.ts";
import { Lines } from "./code.tsx";
import { useAround } from "./context.tsx";
import { Line, Markdown } from "./markdown.tsx";
import { Behind, Sheet, Showing } from "./shell.tsx";

export function PartsView({ title, lead, style, groups, without, language }: PartsPage) {
  const { words, picture } = useAround();
  const contents = groups.map((one) => ({ id: one.id, label: one.title }));
  const written = groups.flatMap((group) => group.parts.map((one) => one.whatLanguage));
  return (
    <Sheet title={title} style={style} lead={lead} contents={contents}>
      {written.includes("en") && language !== "en" && <Behind language="en" />}
      {groups.map((group) => (
        <section key={group.id}>
          <Prose>
            <ProseHeading level={2} id={group.id}>
              {group.title}
            </ProseHeading>
          </Prose>
          <Gallery
            size="small"
            items={group.parts.map((one) => {
              const still = picture(style.id, one.shown.id, "desktop");
              return {
                to: one.to,
                name: one.name,
                what: one.what,
                picture: still && <StillPicture desktop={still} />,
              };
            })}
          />
        </section>
      ))}
      {without.length > 0 && (
        <Prose>
          <ProseHeading level={2} id="without">
            {words.parts.without}
          </ProseHeading>
          <ProseTable label={words.parts.without}>
            <thead>
              <tr>
                <th scope="col">{words.part.property}</th>
                <th scope="col">{words.parts.instead}</th>
              </tr>
            </thead>
            <tbody>
              {without.map((one) => (
                <tr key={one.name}>
                  <th scope="row">
                    <code>{one.name}</code>
                  </th>
                  <td>{one.instead}</td>
                </tr>
              ))}
            </tbody>
          </ProseTable>
        </Prose>
      )}
    </Sheet>
  );
}

function Properties({ of, title }: { of: Property[]; title: string }) {
  const { words, language } = useAround();
  return (
    <ProseTable label={title} stacks>
      <thead>
        <tr>
          <th scope="col">{words.part.property}</th>
          <th scope="col">{words.part.type}</th>
          <th scope="col">{words.part.what}</th>
        </tr>
      </thead>
      <tbody>
        {of.map((one) => (
          <tr key={one.name}>
            <th scope="row">
              <code>{one.name}</code>
              {one.optional && <small> {words.part.optional}</small>}
            </th>
            <td>{one.type && <code>{one.type}</code>}</td>
            <td lang={language === "en" ? undefined : "en"}>
              {one.what && <Line>{one.what}</Line>}
            </td>
          </tr>
        ))}
      </tbody>
    </ProseTable>
  );
}

export function PartView(page: PartPage) {
  const { style, what, part, shown, decision, properties, rules, usedBy } = page;
  const { words, language } = useAround();
  const text = words.part;
  const folder = `styles/${style.id}`;
  const lang = (of: string) => (of === language ? undefined : of);
  const names = page.takes === "values" ? text.arguments : text.properties;
  const contents = [
    { id: "use", label: text.use, there: true },
    { id: "questions", label: text.decision, there: (decision?.questions.length ?? 0) > 0 },
    { id: "answer", label: text.answer, there: Boolean(decision?.answer) },
    { id: "properties", label: names, there: true },
    { id: "rules", label: text.rules, there: rules.length > 0 },
    { id: "used-by", label: text.usedBy, there: usedBy.length > 0 },
    { id: "source", label: text.source, there: true },
  ].filter((one) => one.there);
  const heading = (id: string) => (
    <ProseHeading level={2} id={id}>
      {contents.find((one) => one.id === id)?.label}
    </ProseHeading>
  );
  return (
    <Sheet
      title={page.title}
      style={style}
      lead={<span lang={lang(part.whatLanguage)}>{part.what}</span>}
      contents={contents}
    >
      <Showing styles={[style]} shown={shown} size={what === "recipes" ? "page" : "part"} />
      <Prose>
        {heading("use")}
        {page.remark && <p lang={lang("en")}>{<Line>{page.remark}</Line>}</p>}
        <Lines {...page.use} />
        {decision && decision.questions.length > 0 && (
          <>
            {heading("questions")}
            <ul>
              {decision.questions.map((one) => (
                <li key={one}>
                  <Line file="spec/recipes.md">{one}</Line>
                </li>
              ))}
            </ul>
          </>
        )}
        {decision?.answer && (
          <>
            {heading("answer")}
            <Prose lang={lang(decision.answer.language)}>
              <Markdown file={decision.answer.of}>{decision.answer.markdown}</Markdown>
            </Prose>
          </>
        )}
        {heading("properties")}
        {properties.length > 0 ? <Properties of={properties} title={names} /> : <p>{text.none}</p>}
        {rules.length > 0 && (
          <>
            {heading("rules")}
            <Prose lang={lang(page.rulesLanguage)}>
              {rules.map((rule) => (
                <ol key={rule.number} start={rule.number}>
                  <li>
                    <Markdown file={`${folder}/RULES.md`}>{rule.markdown}</Markdown>
                  </li>
                </ol>
              ))}
            </Prose>
          </>
        )}
        {usedBy.length > 0 && (
          <>
            {heading("used-by")}
            <ul>
              {usedBy.map((path) => (
                <li key={path}>
                  <a href={onGitHub(`${folder}/${path}`)}>
                    <code>{path}</code>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
        {heading("source")}
        <p>
          <a href={onGitHub(page.source)}>
            <code>{page.source}</code>
          </a>
        </p>
        <details>
          <summary>{text.show}</summary>
          <Lines {...page.sourceCode} />
        </details>
      </Prose>
    </Sheet>
  );
}
