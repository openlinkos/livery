import { Mark } from "../brand/Mark.tsx";
import { useLooks } from "../looks.ts";
import { To } from "../parts/To.tsx";
import { areaOf, type Route } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";
import { Family } from "./Family.tsx";
import { Find } from "./Find.tsx";
import { LooksControl } from "./LooksControl.tsx";
import { SiteMenu } from "./SiteMenu.tsx";
import { StyleSwitch } from "./StyleSwitch.tsx";

const words = copy(
  { home: "Livery, home", main: "Main", other: "中文", change: "切换到简体中文" },
  { home: "Livery 首页", main: "主导航", other: "EN", change: "Switch to English" },
);

/** The areas of the site, in the order in which one needs them. */
export const areas = [
  ["start", "/start"],
  ["foundations", "/foundations"],
  ["components", "/components"],
  ["patterns", "/patterns"],
  ["examples", "/pages/console"],
  ["styles", "/styles"],
  ["spec", "/spec"],
] as const;

/** Where one is, what there is, and what the site wears. */
export function Header({ route }: { readonly route: Route }) {
  const { place, choose } = useLooks();
  const { home, main, other, change } = useWords(words);
  const names = useWords(parts);
  const area = areaOf(route);
  const next = place.view.language === "en" ? "zh-CN" : "en";
  return (
    <header className="head">
      <div className="head-in">
        <To href="/" className="head-brand" label={home}>
          <Mark />
          <span>Livery</span>
        </To>
        <nav className="head-nav" aria-label={main}>
          {areas.map(([id, href]) => (
            <To key={id} href={href} current={area === id ? "true" : undefined}>
              {names[id]}
            </To>
          ))}
        </nav>
        <div className="head-end">
          <StyleSwitch />
          <Find />
          <button
            type="button"
            className="head-word"
            lang={next}
            aria-label={change}
            onClick={() => choose({ language: next })}
          >
            {other}
          </button>
          <LooksControl />
          <Family />
          <SiteMenu route={route} />
        </div>
      </div>
    </header>
  );
}
