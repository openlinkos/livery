import { StyleSwitch } from "../frame/StyleSwitch.tsx";
import { useLooks } from "../looks.ts";
import { Line, Listing, Source } from "../parts/Source.tsx";
import { neutral, usualStyle } from "../styles.ts";
import { copy, useWords } from "../words.ts";
import { useMonitor } from "./monitor.ts";
import { Shop } from "./shop.tsx";
import code from "./shop.tsx?raw";
import { Shop as ShopInChinese } from "./shop.zh.tsx";
import codeInChinese from "./shop.zh.tsx?raw";

const words = copy(
  {
    label: "One page in two styles",
    try: "Change the style",
    changed: "2 lines changed",
    same: "Not changed",
    shown: "The page",
    all: "The site around it is written the same way, so it changes too.",
  },
  {
    label: "同一个页面，两套风格",
    try: "换一套风格",
    changed: "改了 2 行",
    same: "没有改动",
    shown: "页面效果",
    all: "整个网站也是这么写的，所以会跟着一起换。",
  },
);

/** The one file of a project that knows what it wears, line by line. The name stands between. */
const appearance = [
  ['import "@openlinkos/livery/base.css";'],
  ['import "@openlinkos/livery-style-', '/style.css";'],
  ['import { LiveryProvider } from "@openlinkos/livery";'],
  ['import { style } from "@openlinkos/livery-style-', '";'],
  [""],
  ["export function Appearance({ children }) {"],
  ["  return <LiveryProvider style={style}>{children}</LiveryProvider>;"],
  ["}"],
] as const;

/** A page of a product, the code that it is made of, and the file in which its style is named. */
export function Workbench() {
  const say = useWords(words);
  const monitor = useMonitor();
  const { view } = useLooks().place;
  const isChinese = view.language === "zh-CN";
  const [Page, source] = isChinese ? [ShopInChinese, codeInChinese] : [Shop, code];
  const isOther = view.style !== usualStyle;
  return (
    <section className="bench" aria-label={say.label}>
      <div className="bench-bar">
        <span className="bench-try">{say.try}</span>
        <StyleSwitch />
        <span className="bench-all">{say.all}</span>
      </div>
      <div className="bench-code">
        <figure>
          <figcaption>
            <span>appearance.tsx</span>
            <span className="bench-note" data-changed={isOther || undefined}>
              {isOther ? say.changed : ""}
            </span>
          </figcaption>
          <Appearance style={view.style} isOther={isOther} />
        </figure>
        <figure>
          <figcaption>
            <span>shop.tsx</span>
            <span className="bench-note">{say.same}</span>
          </figcaption>
          <Source label="shop.tsx">{source.trimEnd()}</Source>
        </figure>
      </div>
      <section className="bench-page" aria-label={say.shown}>
        <Page {...monitor} />
      </section>
    </section>
  );
}

function Appearance({ style, isOther }: { readonly style: string; readonly isOther: boolean }) {
  return (
    <Listing label="appearance.tsx">
      {appearance.map(([before, after], index) => {
        const isNamed = after !== undefined;
        // Without a style there is nothing to name.
        const isGone = isNamed && style === neutral;
        return (
          <Line
            key={index}
            data-named={isNamed || undefined}
            data-changed={(isNamed && isOther) || undefined}
            data-gone={isGone || undefined}
          >
            {isNamed ? `${before}${isGone ? usualStyle : style}${after}` : before}
          </Line>
        );
      })}
    </Listing>
  );
}
