import { Button, CodeBlock, Collapsible, FactList } from "@openlinkos/livery";
import { lazy, Suspense } from "react";
import { componentNames, grouped } from "../docs/groups.ts";
import { screenOf, useScreenName } from "../gallery/names.ts";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { PartTiles } from "../parts/PartTiles.tsx";
import { Shot } from "../parts/Shot.tsx";
import { To } from "../parts/To.tsx";
import type { PageProps } from "../routes.ts";
import { type Kind, keyScreens, kinds } from "../shots.ts";
import { stateOf, useAbout } from "../style/about.ts";
import { measured } from "../style/measured.ts";
import { rolesOf } from "../style/roles.ts";
import { Series } from "../style/Series.tsx";
import {
  Chips,
  Conditions,
  Corner,
  Icons,
  Ledger,
  Length,
  Letters,
  Line,
  Palette,
  Runs,
  Shade,
} from "../style/specimens.tsx";
import "../style/style.css";
import { aboutPackage } from "../style/package.ts";
import { valuesOf } from "../style/values.ts";
import { isStyle, neutral, styles } from "../styles.ts";
import { copy, parts, useWords } from "../words.ts";
import Lost from "./lost.tsx";

const loadDecisions = () => import("../style/Decisions.tsx");
const Decisions = lazy(loadDecisions);

export const load = valuesOf;

const words = copy(
  {
    open: "Open the console in it",
    worn: "The site wears it now, and keeps it when you go on.",
    state: "State",
    states: {
      official: "Official",
      base: "Not a style: the layer under all of them",
      new: "New",
    },
    version: "Version",
    published: "not published yet",
    sans: "Text",
    mono: "Code",
    system: "Fonts of the system",
    checks: "Conformance",
    passes: (passed: string, total: string, day: string) =>
      `${passed} of ${total} checks passed on ${day}`,
    old: "The style has changed since.",
    unknown: "Not measured",
    screens: "On real screens",
    screensAbout: "The same data in every style. Press one to use it.",
    parts: "Every component",
    partsAbout: (count: number) =>
      `All ${count} at work. The pictures are taken when the site is built. Press one for its page.`,
    allColours: "Every colour and its value",
    compact: "With less room for everything",
    rtl: "From right to left",
    colour: "Colour",
    colourAbout: "Light on the left, dark on the right.",
    type: "Type",
    room: "Space and sizes",
    shape: "Corners, lines, shadows",
    movement: "Movement",
    conditions: "Conditions and charts",
    glyphs: "Icons",
    glyphsAbout: "The code names an icon by what it means. The style draws it.",
    wear: "Put it on a project",
    wearAbout:
      "One file of the project names the style. The packages are not on npm yet; this is what it will be.",
    why: "Every decision and its reason",
    whyAbout: "The document its designer works from. A value that fits no rule in it is taken out.",
    read: "Read all of it",
  },
  {
    open: "用这套风格打开控制台",
    worn: "整个网站现在都穿着它，继续往下看也不会换。",
    state: "状态",
    states: {
      official: "官方风格",
      base: "不是风格，是所有风格底下的那一层",
      new: "新加入",
    },
    version: "版本",
    published: "尚未发布",
    sans: "正文字体",
    mono: "代码字体",
    system: "系统字体",
    checks: "检查结果",
    passes: (passed: string, total: string, day: string) =>
      `${day}测过：${total} 项里通过 ${passed} 项`,
    old: "之后风格又改过。",
    unknown: "还没有测过",
    screens: "用在真实界面上",
    screensAbout: "每套风格用的都是同一份数据。点开就能用。",
    parts: "全部组件",
    partsAbout: (count: number) =>
      `${count} 个组件都在这里，图是构建网站时直接从组件上截的。点开看它的页面。`,
    allColours: "每种颜色和取值",
    compact: "紧凑密度",
    rtl: "从右到左",
    colour: "颜色",
    colourAbout: "左边浅色，右边深色。",
    type: "字体",
    room: "间距和尺寸",
    shape: "圆角、线、阴影",
    movement: "动效",
    conditions: "状态和图表",
    glyphs: "图标",
    glyphsAbout: "代码里按含义写图标的名字，画成什么样由风格决定。",
    wear: "给项目换上它",
    wearAbout: "项目里只有一个文件写着用哪套风格。软件包还没有发布到 npm，发布后就是这样。",
    why: "每个决定和理由",
    whyAbout: "设计者自己依据的文档。哪个取值在里面找不到规则，就删掉。原文是英文。",
    read: "展开全文（英文）",
  },
);

const phoneScreens = kinds.phone.only;

/** Everything about one style. The page wears it, whatever one had chosen before. */
export default function StylePage({ id }: PageProps) {
  const say = useWords(words);
  const names = useWords(parts);
  const nameOf = useScreenName();
  const { mode, language } = useLooks().place.view;
  const about = useAbout()(id);
  if (!isStyle(id)) return <Lost id={id} />;
  const title = styles.find(({ name }) => name === id)?.title ?? names.neutral;
  const { version, sans, mono } = aboutPackage(id);
  const result = measured[id];
  const count = (value: number) => value.toLocaleString(language);
  const day = (on: string) =>
    new Date(on).toLocaleDateString(language, { dateStyle: "long", timeZone: "UTC" });
  const picture = (screen: string, kind: Kind, shown?: "light" | "dark") => (
    <Shot
      kind={kind}
      screen={screen}
      style={id}
      {...(shown && { mode: shown })}
      alt=""
      sizes="(width < 60rem) 90vw, 30rem"
    />
  );
  const places = [
    { id: "screens", title: say.screens },
    { id: "parts", title: say.parts },
    { id: "colour", title: say.colour },
    { id: "type", title: say.type },
    { id: "space", title: say.room },
    { id: "shape", title: say.shape },
    { id: "conditions", title: say.conditions },
    { id: "movement", title: say.movement },
    { id: "icons", title: say.glyphs },
    { id: "wear", title: say.wear },
    ...(id === neutral ? [] : [{ id: "decisions", title: say.why }]),
  ];
  return (
    <Doc
      title={title}
      description={about.line}
      up={{ href: "/styles", label: names.styles }}
      places={places}
      actions={
        <>
          <p className="quiet">{say.worn}</p>
          <div className="say-act">
            <Button intent="primary" href="/pages/console/overview">
              {say.open}
            </Button>
          </div>
        </>
      }
    >
      <FactList
        items={[
          { id: "state", label: say.state, value: say.states[stateOf(id)] },
          { id: "version", label: say.version, value: `${version}, ${say.published}` },
          { id: "sans", label: say.sans, value: sans ?? say.system },
          { id: "mono", label: say.mono, value: mono ?? say.system },
          {
            id: "checks",
            label: say.checks,
            value: result
              ? [
                  say.passes(count(result.passed), count(result.total), day(result.on)),
                  ...(result.isOld ? [say.old] : []),
                ].join(language === "en" ? ". " : "。")
              : say.unknown,
          },
        ]}
      />
      <section className="part" id="screens">
        <div className="part-head">
          <h2>{say.screens}</h2>
          <p>{say.screensAbout}</p>
        </div>
        <ul className="beside">
          {(["light", "dark"] as const).map((one) => (
            <li key={one}>
              <To href={`/pages/console/overview?style=${id}&mode=${one}`} className="tile">
                {picture("overview", "view", one)}
              </To>
            </li>
          ))}
          {keyScreens.slice(1, 7).map((one) => {
            const screen = screenOf(one);
            return (
              <li key={one}>
                <To href={`/pages/console/${one}`} className="tile">
                  {picture(one, "small", mode === "auto" ? undefined : mode)}
                  <span>{screen && nameOf(screen).full}</span>
                </To>
              </li>
            );
          })}
        </ul>
        <ul className="narrow">
          {phoneScreens.map((one) => {
            const screen = screenOf(one);
            return (
              <li key={one}>
                <To href={`/pages/console/${one}`} className="tile">
                  {picture(one, "phone", mode === "auto" ? undefined : mode)}
                  <span>{screen && nameOf(screen).full}</span>
                </To>
              </li>
            );
          })}
        </ul>
        <ul className="beside">
          <li>
            <To href="/pages/console/machines?density=compact" className="tile">
              {picture("machines", "compact")}
              <span>{say.compact}</span>
            </To>
          </li>
          <li>
            <To href="/pages/console/overview?direction=rtl" className="tile">
              {picture("overview", "rtl")}
              <span>{say.rtl}</span>
            </To>
          </li>
        </ul>
      </section>
      <section className="part" id="parts">
        <div className="part-head">
          <h2>{say.parts}</h2>
          <p>{say.partsAbout(componentNames.length)}</p>
        </div>
        <PartTiles names={grouped.flatMap(({ names }) => names)} style={id} small />
      </section>
      <section className="part" id="colour">
        <div className="part-head">
          <h2>{say.colour}</h2>
          <p>{say.colourAbout}</p>
        </div>
        <Palette />
        <Collapsible label={say.allColours}>
          <Ledger
            style={id}
            roles={rolesOf("color.")}
            show={(role) => <Chips role={role} />}
            inBoth
          />
        </Collapsible>
      </section>
      <section className="part" id="type">
        <h2>{say.type}</h2>
        <Letters style={id} />
      </section>
      <section className="part" id="space">
        <h2>{say.room}</h2>
        <Ledger
          style={id}
          roles={[...rolesOf("space."), "size.control", "size.row", "size.icon"]}
          show={(role) => <Length role={role} />}
        />
      </section>
      <section className="part" id="shape">
        <h2>{say.shape}</h2>
        <Ledger style={id} roles={rolesOf("radius.")} show={(role) => <Corner role={role} />} />
        <Ledger style={id} roles={rolesOf("stroke.")} show={(role) => <Line role={role} />} />
        <Ledger style={id} roles={rolesOf("shadow.")} show={(role) => <Shade role={role} />} />
      </section>
      <section className="part" id="conditions">
        <h2>{say.conditions}</h2>
        <Conditions />
        <Series />
      </section>
      <section className="part" id="movement">
        <h2>{say.movement}</h2>
        <Runs style={id} />
      </section>
      <section className="part" id="icons">
        <div className="part-head">
          <h2>{say.glyphs}</h2>
          <p>{say.glyphsAbout}</p>
        </div>
        <Icons />
      </section>
      <section className="part" id="wear">
        <div className="part-head">
          <h2>{say.wear}</h2>
          <p>{say.wearAbout}</p>
        </div>
        {id !== neutral && <CodeBlock code={`npx livery switch ${id}`} kind="command" />}
        <CodeBlock title="src/Appearance.tsx" code={appearance(id)} />
      </section>
      {id !== neutral && (
        <section className="part" id="decisions" onPointerOver={loadDecisions}>
          <div className="part-head">
            <h2>{say.why}</h2>
            <p>{say.whyAbout}</p>
          </div>
          <Collapsible label={say.read}>
            <Suspense>
              <Decisions id={id} />
            </Suspense>
          </Collapsible>
        </section>
      )}
    </Doc>
  );
}

/** The file of a project that names its style, as docs/spec/style-package.md has it. */
const appearance = (name: string): string => {
  const isBase = name === neutral;
  return [
    'import "@openlinkos/livery/base.css";',
    ...(isBase ? [] : [`import "@openlinkos/livery-style-${name}/style.css";`]),
    'import { LiveryProvider } from "@openlinkos/livery";',
    ...(isBase ? [] : [`import { style } from "@openlinkos/livery-style-${name}";`]),
    "",
    "export function Appearance({ children }) {",
    `  return <LiveryProvider${isBase ? "" : " style={style}"} mode="system">{children}</LiveryProvider>;`,
    "}",
  ].join("\n");
};
