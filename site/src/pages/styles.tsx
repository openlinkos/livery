import { Button, Link } from "@openlinkos/livery";
import { screenOf, useScreenName } from "../gallery/names.ts";
import { Doc } from "../parts/Doc.tsx";
import { Shot } from "../parts/Shot.tsx";
import { To } from "../parts/To.tsx";
import "../style/style.css";
import type { PageProps } from "../routes.ts";
import { keyScreens } from "../shots.ts";
import { useAbout } from "../style/about.ts";
import { styles } from "../styles.ts";
import { copy, parts, useWords } from "../words.ts";

const words = copy(
  {
    lead: "A style is a finished design system for a console. Pick one at the top of the page: this site is a Livery project, so all of it changes.",
    shows: (style: string) => `Overview of the console in ${style}`,
    open: (style: string) => `About ${style}`,
    fits: "Fits",
    beside: "The same screens beside each other",
    besideAbout:
      "Pictures of the running console, taken when this site was built. Press one to use it.",
    write: "Write one of your own",
    writeAbout:
      "A style is one folder: tokens, one style sheet per component, a manifest and a document of its decisions. The suite of checks says whether it covers everything.",
    writeMore: "What is in the folder",
    checks: "What is checked",
  },
  {
    lead: "一套风格就是一套完整的控制台设计系统。在页面顶部换一套试试：本站自己就是用 Livery 写的，会整个跟着换。",
    shows: (style: string) => `${style} 风格下的控制台总览`,
    open: (style: string) => `了解 ${style}`,
    fits: "适合",
    beside: "同样的界面放在一起看",
    besideAbout: "这些是控制台运行时的截图，构建本站时拍的。点开就能用。",
    write: "自己写一套",
    writeAbout:
      "一套风格就是一个文件夹：各种取值、每个组件一份样式表、一份清单，还有一份说明每个决定的文档。写得全不全，跑一遍检查就知道。",
    writeMore: "文件夹里有什么",
    checks: "检查哪些内容",
  },
);

/** The styles that there are, and the same screens in each of them. */
export default function StylesPage(_: PageProps) {
  const say = useWords(words);
  const { styles: title } = useWords(parts);
  const aboutOf = useAbout();
  const nameOf = useScreenName();
  return (
    <Doc title={title} description={say.lead} wide>
      {styles.map(({ name, title }) => {
        const { line, fits } = aboutOf(name);
        return (
          <section key={name} className="part style-offer">
            <div className="style-offer-say">
              <h2>{title}</h2>
              <p>{line}</p>
              {fits && (
                <p>
                  <b>{say.fits}</b> {fits}
                </p>
              )}
              <Button href={`/styles/${name}`}>{say.open(title)}</Button>
            </div>
            <To href={`/pages/console/overview?style=${name}`} className="tile">
              <Shot
                kind="view"
                screen="overview"
                style={name}
                alt={say.shows(title)}
                sizes="(width < 60rem) 90vw, 46rem"
              />
            </To>
          </section>
        );
      })}
      {styles.length > 1 && (
        <section className="part" id="beside">
          <div className="part-head">
            <h2>{say.beside}</h2>
            <p>{say.besideAbout}</p>
          </div>
          <ul className="beside">
            {keyScreens.slice(1).flatMap((id) => {
              const screen = screenOf(id);
              return styles.map(({ name, title }) => (
                <li key={`${id} ${name}`}>
                  <To href={`/pages/console/${id}?style=${name}`} className="tile">
                    <Shot kind="small" screen={id} style={name} alt="" />
                    <span>
                      <strong>{screen && nameOf(screen).full}</strong> {title}
                    </span>
                  </To>
                </li>
              ));
            })}
          </ul>
        </section>
      )}
      <section className="part" id="write">
        <div className="part-head">
          <h2>{say.write}</h2>
          <p>{say.writeAbout}</p>
        </div>
        <p className="links">
          <Link href="/spec/style-package">{say.writeMore}</Link>
          <Link href="/spec/conformance#checks-of-a-style">{say.checks}</Link>
        </p>
      </section>
    </Doc>
  );
}
