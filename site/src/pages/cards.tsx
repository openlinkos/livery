import { ButtonLink } from "@openlinkos/livery-style-ledger/components/button.tsx";
import { type Still, StillPicture } from "../islands/still.tsx";
import type { Shown, StyleSummary } from "../model.ts";
import { textFor } from "../site.ts";
import { useAround } from "./context.tsx";
import { Island } from "./island.tsx";

/** The colours of a style as an image, because the policy of the site refuses styles in the markup. */
const Paints = ({ of }: { of: StyleSummary }) => (
  <Island inline name="paints" props={{ of: of.paints }} />
);

/** Every style beside the others: a finished screen of it, what it is like, and whom it is for. */
export function StyleCards({ styles, screens }: { styles: StyleSummary[]; screens: Shown[] }) {
  const { words, language, picture, to } = useAround();
  const [large, ...small] = screens;
  const image = (still: Still | undefined, half?: Still) =>
    still && <StillPicture desktop={still} {...(half && { half })} />;
  return (
    <div className="site-cards">
      {styles.map((style) => {
        const address = to(`/styles/${style.id}`);
        const lang = style.language === language ? undefined : style.language;
        return (
          <article key={style.id} className="site-card" aria-labelledby={`style-${style.id}`}>
            <a
              href={address}
              className="site-card-picture"
              aria-label={words.gallery.open(style.name)}
            >
              <span>
                {large &&
                  image(
                    picture(style.id, large.id, "desktop"),
                    picture(style.id, large.id, "half"),
                  )}
              </span>
              <span>{large && image(picture(style.id, large.id, "hand"))}</span>
            </a>
            <div className="site-card-head">
              <h3 id={`style-${style.id}`}>{style.name}</h3>
              <Paints of={style} />
            </div>
            <p className="site-card-what" lang={lang}>
              {style.summary}
            </p>
            <dl>
              <dt>{words.gallery.for}</dt>
              {style.for.slice(0, 2).map((one) => (
                <dd key={one} lang={lang}>
                  {one}
                </dd>
              ))}
            </dl>
            <div className="site-card-screens">
              {small.map((screen) => {
                const still = picture(style.id, screen.id, "small");
                return (
                  <a
                    key={screen.id}
                    href={`${address}?screen=${screen.id}`}
                    className="site-screen"
                  >
                    <i>{image(still)}</i>
                    <span>{screen.title}</span>
                  </a>
                );
              })}
            </div>
            <div className="site-card-actions">
              <ButtonLink kind="main" to={address}>
                {words.gallery.open(style.name)}
              </ButtonLink>
              <Island
                inline
                name="copy-text"
                props={{
                  text: textFor("build", style.id, language),
                  label: words.home.copy,
                  copied: words.page.copied,
                }}
              />
            </div>
          </article>
        );
      })}
    </div>
  );
}
