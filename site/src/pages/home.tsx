import { Gallery } from "@openlinkos/livery-style-ledger/components/gallery.tsx";
import { ProseTable } from "@openlinkos/livery-style-ledger/components/prose.tsx";
import { PublicPage, PublicPart } from "@openlinkos/livery-style-ledger/recipes/public-page.tsx";
import { Fragment } from "react";
import { StillPicture } from "../islands/showcase.tsx";
import type { GalleryPage, HomePage } from "../model.ts";
import { Lines } from "./code.tsx";
import { useAround } from "./context.tsx";
import { Line } from "./markdown.tsx";
import { Showing, useShell } from "./shell.tsx";

/** Says where a large title may break, which a browser does not know of Chinese words. */
function Title({ children }: { children: string }) {
  const words = [...new Intl.Segmenter("zh", { granularity: "word" }).segment(children)];
  return words.map(({ segment, index }) => (
    <Fragment key={index}>
      {segment}
      <wbr />
    </Fragment>
  ));
}

export function HomeView({ kind, title, lead, start, stage, contains, replace }: HomePage) {
  const { language } = useAround();
  const lang = (of: string) => (of === language ? undefined : of);
  return (
    <PublicPage
      {...useShell()}
      kind={kind}
      title={language === "zh" ? <Title>{title}</Title> : title}
      lead={lead}
      first={
        <>
          <Lines {...start.code} />
          <p>{start.note}</p>
        </>
      }
    >
      <PublicPart id="example" title={stage.title} what={stage.text} wide>
        <Showing styles={stage.styles} shown={stage.screens} size="page" />
      </PublicPart>
      <PublicPart
        id="contents"
        title={contains.title}
        what={
          <>
            {contains.text} <a href={contains.more.to}>{contains.more.label}</a>
          </>
        }
      >
        <ProseTable label={contains.title}>
          <tbody>
            {contains.parts.map((one) => (
              <tr key={one.file}>
                <th scope="row">
                  {one.to ? (
                    <a href={one.to}>
                      <code>{one.file}</code>
                    </a>
                  ) : (
                    <code>{one.file}</code>
                  )}
                </th>
                <td lang={lang(one.language)}>{one.what}</td>
              </tr>
            ))}
          </tbody>
        </ProseTable>
      </PublicPart>
      <PublicPart
        id="replace"
        title={replace.title}
        what={
          <>
            {replace.text}
            {replace.more.map((one) => (
              <Fragment key={one.to}>
                {" "}
                <a href={one.to}>{one.label}</a>
              </Fragment>
            ))}
          </>
        }
      >
        <div lang={lang(replace.trial.language)}>
          <ProseTable label={replace.title}>
            <thead>
              <tr>
                {replace.trial.head.map((one) => (
                  <th key={one} scope="col">
                    {one}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {replace.trial.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, index) => (
                    <td key={`${index}-${cell}`}>
                      <Line>{cell}</Line>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </ProseTable>
        </div>
      </PublicPart>
    </PublicPage>
  );
}

export function GalleryView({ title, lead, styles, screen, make }: GalleryPage) {
  const { words, picture, to } = useAround();
  return (
    <PublicPage {...useShell()} title={title} lead={lead}>
      <PublicPart id="official" title={words.gallery.all} wide>
        <Gallery
          items={styles.map((style) => {
            const still = picture(style.id, screen.id, "desktop");
            return {
              to: to(`/styles/${style.id}`),
              name: style.name,
              what: style.summary,
              note: `${words.gallery.for}${words.colon}${style.for[0]}`,
              picture: still && <StillPicture desktop={still} />,
            };
          })}
        />
      </PublicPart>
      <PublicPart id="make" title={words.gallery.make}>
        <p>
          {make.text} <a href={make.more.to}>{make.more.label}</a>
        </p>
      </PublicPart>
    </PublicPage>
  );
}
