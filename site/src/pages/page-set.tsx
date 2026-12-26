import { SegmentedControl } from "@openlinkos/livery";
import { manifests, type Screen } from "@openlinkos/livery-pages/manifest";
import { useScreenName } from "../gallery/names.ts";
import { useLooks } from "../looks.ts";
import "../parts/doc.css";
import "../gallery/gallery.css";
import { Here } from "../parts/Here.tsx";
import { PageText } from "../parts/PageText.tsx";
import { Shot } from "../parts/Shot.tsx";
import { To } from "../parts/To.tsx";
import { choices } from "../place.ts";
import type { PageProps } from "../routes.ts";
import { useTitle } from "../title.ts";
import { copy, parts, useWords } from "../words.ts";
import Lost from "./lost.tsx";

const words = copy(
  {
    title: "A complete console",
    lead: (screens: number, pages: number) =>
      `${pages} pages in ${screens} screens. For each page there is the usual state and then what else happens to it: loading, empty, failed, no access, very long names. The pages are written with Livery's components only, so they wear whatever style you choose at the top.`,
    mode: "Mode",
    modes: { auto: "Auto", light: "Light", dark: "Dark" },
    count: (count: number) => (count === 1 ? "1 screen" : `${count} screens`),
  },
  {
    title: "一整套控制台",
    lead: (screens: number, pages: number) =>
      `${pages} 个页面，共 ${screens} 屏。每个页面先是平常的样子，再是它会遇到的其他情况：加载中、空的、失败、没有权限、很长的名字。全部只用 Livery 的组件写成，顶部换哪套风格，它们就穿哪套。`,
    mode: "明暗",
    modes: { auto: "自动", light: "浅色", dark: "深色" },
    count: (count: number) => `${count} 屏`,
  },
);

/** Every screen of a page set, by page: how it usually is, and beside it all that can happen to it. */
export default function PageSetPage({ id }: PageProps) {
  const say = useWords(words);
  const { examples } = useWords(parts);
  const { place, choose } = useLooks();
  const nameOf = useScreenName();
  useTitle(examples);
  // There is one set, so the list of the sets is the list of its screens.
  const manifest = id ? manifests.find((one) => one.name === id) : manifests[0];
  if (!manifest) return <Lost id={id} />;
  const { view } = place;
  const pages = [...new Set(manifest.screens.map(({ page }) => page))].map((page) =>
    manifest.screens.filter((screen) => screen.page === page),
  );
  const anchor = (screens: readonly Screen[]) => (screens[0]?.id ?? "").split(".")[0] ?? "";
  const titleOf = (screens: readonly Screen[]) => (screens[0] ? nameOf(screens[0]).page : "");
  return (
    <div className="band gallery">
      <div className="gallery-main">
        <header className="doc-head">
          <h1 className="page-title">{say.title}</h1>
          <PageText />
          <p className="lead">{say.lead(manifest.screens.length, pages.length)}</p>
          <SegmentedControl
            label={say.mode}
            items={choices.mode.map((mode) => ({ id: mode, label: say.modes[mode] }))}
            value={view.mode}
            onValueChange={(mode) => choose({ mode })}
          />
        </header>
        {pages.map((screens) => (
          <section key={anchor(screens)} id={anchor(screens)} className="part">
            <h2>
              {titleOf(screens)} <small>{say.count(screens.length)}</small>
            </h2>
            <ul className="shelf" data-few={screens.length < 4 || undefined}>
              {screens.map((screen, index) => {
                const { state, shows } = nameOf(screen);
                return (
                  <li key={screen.id}>
                    <To href={`/pages/${manifest.name}/${screen.id}`} className="tile">
                      <Shot
                        kind="small"
                        screen={screen.id}
                        style={view.style}
                        alt=""
                        first={index === 0}
                      />
                      <span>
                        <strong>{state}</strong> {shows}
                      </span>
                    </To>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <Here places={pages.map((screens) => ({ id: anchor(screens), title: titleOf(screens) }))} />
    </div>
  );
}
