import { ButtonLink } from "@openlinkos/livery-style-ledger/components/button.tsx";
import { ProseTable } from "@openlinkos/livery-style-ledger/components/prose.tsx";
import {
  PublicBar,
  PublicPage,
  PublicPart,
} from "@openlinkos/livery-style-ledger/recipes/public-page.tsx";
import { Fragment } from "react";
import type { GalleryPage, HomePage } from "../model.ts";
import { StyleCards } from "./cards.tsx";
import { Lines } from "./code.tsx";
import { useAround } from "./context.tsx";
import { Island } from "./island.tsx";
import { Line } from "./markdown.tsx";
import { useShell } from "./shell.tsx";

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

export function HomeView({ kind, title, lead, demo, styles, start, contains, replace }: HomePage) {
  const { language, words, picture } = useAround();
  const lang = (of: string) => (of === language ? undefined : of);
  const { foot, ...bar } = useShell();
  const [style, screen] = [demo.acts[0]?.style ?? "", demo.screens[0]?.id ?? ""];
  const [desktop, phone] = (["desktop", "phone"] as const).map((one) =>
    picture(style, screen, one),
  );
  const { mode, light, dark, alone } = words.stage;
  const { steps: _steps, note: _note, app, ...said } = words.demo;
  return (
    <div className="ledger-public">
      <PublicBar {...bar} />
      <main id="content">
        <section className="site-hero">
          <header className="site-hero-text">
            <p className="site-hero-kind">{kind}</p>
            <h1>{language === "zh" ? <Title>{title}</Title> : title}</h1>
            <p>{lead}</p>
            <div className="site-hero-actions">
              <ButtonLink kind="main" to="#styles">
                {words.home.choose}
              </ButtonLink>
              <ButtonLink kind="plain" to="#start">
                {words.home.start}
              </ButtonLink>
            </div>
          </header>
          <Island
            name="demo"
            props={{
              acts: demo.acts,
              screens: demo.screens,
              ...(desktop && { stills: { desktop, ...(phone && { phone }) } }),
              words: {
                ...said,
                copied: words.page.copied,
                app: app("{style}"),
                mode,
                light,
                dark,
                alone,
              },
              note: demo.note,
              record: demo.record,
            }}
          />
        </section>
        <PublicPart id="styles" title={styles.title} what={styles.text} wide>
          <StyleCards styles={styles.styles} screens={styles.screens} />
        </PublicPart>
        <PublicPart id="start" title={start.title} what={start.note}>
          <Lines {...start.code} />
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
              {replace.text} <a href={replace.more.to}>{replace.more.label}</a>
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
          <p>
            <a href={replace.trial.record.to}>{replace.trial.record.label}</a>
          </p>
        </PublicPart>
      </main>
      <footer className="ledger-public-foot">{foot}</footer>
    </div>
  );
}

export function GalleryView({ title, lead, styles, screens, make }: GalleryPage) {
  const { words } = useAround();
  return (
    <PublicPage {...useShell()} title={title} lead={lead}>
      <PublicPart id="official" title={words.gallery.all} wide>
        <StyleCards styles={styles} screens={screens} first />
      </PublicPart>
      <PublicPart id="make" title={words.gallery.make}>
        <p>
          {make.text} <a href={make.more.to}>{make.more.label}</a>
        </p>
      </PublicPart>
    </PublicPage>
  );
}
