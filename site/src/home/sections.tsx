import { counts } from "virtual:counts";
import { Button, CodeBlock, Link } from "@openlinkos/livery";
import type { ReactNode } from "react";
import { useLooks } from "../looks.ts";
import { Ask } from "../parts/Ask.tsx";
import { Shot } from "../parts/Shot.tsx";
import { Line, Listing } from "../parts/Source.tsx";
import { To } from "../parts/To.tsx";
import { useAbout } from "../style/about.ts";
import { styles } from "../styles.ts";
import { copy, useWords } from "../words.ts";
import { code, file, output, wrong } from "./check.ts";

interface ShowProps {
  readonly title: string;
  readonly about: string;
  readonly more?: ReactNode;
  /** What is shown needs the whole width, so the words stand above it. */
  readonly over?: boolean;
  readonly children: ReactNode;
}

/** What one can do, and beside it the thing that does it. */
const Show = ({ title, about, more, over, children }: ShowProps) => (
  <section className={over ? "show show-over" : "show"}>
    <div className="show-say">
      <h2 className="large">{title}</h2>
      <p>{about}</p>
      {more}
    </div>
    <div className="show-what">{children}</div>
  </section>
);

const checked = copy(
  {
    title: "Find the code that fits only one look",
    about: `livery check reads your files and names every line that sets a class, a colour or a style sheet of its own, with the component to use instead. It opens no browser. The console on this site, ${counts.files} files, passes.`,
    more: "What it looks for",
    page: "The page",
  },
  {
    title: "查出写死了样子的代码",
    about: `livery check 逐个文件读代码。哪一行自己写了类名、颜色或样式表，就指出哪一行，并说明该换成哪个组件。不用开浏览器。本站这套控制台的 ${counts.files} 个文件，全部通过。`,
    more: "它检查什么",
    page: "页面代码",
  },
);

/** A page that is tied to one look, and what the command says about it. */
export function Checked() {
  const { title, about, more, page } = useWords(checked);
  return (
    <Show
      title={title}
      about={about}
      more={<Link href="/spec/conformance#the-code-of-a-page">{more}</Link>}
    >
      <div className="out">
        <p className="out-name">{file}</p>
        <Listing label={page}>
          {code
            .trimEnd()
            .split("\n")
            .map((line, index) => (
              <Line key={index} data-wrong={wrong.has(index + 1) || undefined}>
                {line}
              </Line>
            ))}
        </Listing>
        <Listing label="livery check" className="out-dark">
          {"$ livery check src\n"}
          {output
            .trimEnd()
            .split("\n")
            .map((line, index) => {
              const [, place, rule] = /^(\S+:\d+:\d+) (\S+)$/.exec(line) ?? [];
              return (
                <span key={index}>
                  {place ? (
                    <>
                      <i>{place}</i> <b>{rule}</b>
                    </>
                  ) : (
                    line
                  )}
                  {"\n"}
                </span>
              );
            })}
        </Listing>
      </div>
    </Show>
  );
}

const meanings = copy(
  {
    title: "Every value of a prop has one meaning",
    about:
      "No component takes a colour or a size. It takes words with one meaning each, and every style knows all of them. Each component has one page with its props, states, keys and wording. Add .md to the address and an agent reads the same page as text.",
    more: "All components",
    rows: [
      ["neutral", "Pause", "An ordinary action."],
      [
        "primary",
        "Create machine",
        "The main action of the page or dialog. At most one is in view.",
      ],
      [
        "danger",
        "Delete machine",
        "It deletes, stops or revokes something, and that cannot simply be undone.",
      ],
    ],
  },
  {
    title: "每个属性值只有一个意思",
    about:
      "组件不接受颜色和尺寸，只接受含义固定的词，每套风格都认得这些词。每个组件一页，写明属性、状态、按键和文案。地址后面加 .md，Agent 读到的就是同一页的纯文本。",
    more: "全部组件",
    rows: [
      ["neutral", "暂停", "普通操作。"],
      ["primary", "创建机器", "页面或对话框里最主要的操作，同一屏里最多一个。"],
      ["danger", "删除机器", "会删除、停止或撤销什么，而且不能简单地恢复。"],
    ],
  },
);

/** The words of one prop, each with what it means and what it looks like now. */
export function Meanings() {
  const { title, about, more, rows } = useWords(meanings);
  return (
    <Show title={title} about={about} more={<Link href="/components">{more}</Link>}>
      <div className="means">
        {rows.map(([intent = "", label = "", means]) => (
          <div key={intent} className="means-row">
            <code>{`intent="${intent}"`}</code>
            <Button intent={intent as "neutral"} href="/components/button">
              {label}
            </Button>
            <p>{means}</p>
          </div>
        ))}
      </div>
      <CodeBlock kind="command" code="curl https://livery.openlinkos.com/components/button.md" />
    </Show>
  );
}

const finished = copy(
  {
    title: `Start from ${counts.screens} finished screens`,
    about: `A console with ${counts.pages} pages, and each page in every state it gets into: while it loads, with nothing in it yet, after a failure, without access. All of them are here in every style, light and dark. Press one to use it.`,
    more: `All ${counts.screens} screens`,
    screens: [
      ["machines", "Machines", "1,284 rows with search, filters and columns"],
      ["machines.first-use", "First use", "Nothing yet, and how to add the first one"],
      ["machines.failed", "Not loaded", "Why, and a way to try again"],
      ["machines.no-match", "No match", "A typo in the search, and the way back"],
      ["machines.loading", "Loading", "Head and filters are already there"],
      ["machines.removing", "Before removing", "What is lost, and a word to type"],
    ],
  },
  {
    title: `从 ${counts.screens} 屏现成的界面开始`,
    about: `一套 ${counts.pages} 个页面的控制台，每个页面会遇到的情况都画好了：加载中、还没有数据、出错了、没有权限。每一屏都有各套风格的浅色和深色版本，点开就能用。`,
    more: `全部 ${counts.screens} 屏`,
    screens: [
      ["machines", "机器列表", "1,284 行，能搜索、筛选、选列"],
      ["machines.first-use", "第一次使用", "还没有机器，以及怎么加第一台"],
      ["machines.failed", "加载失败", "说明原因，可以重试"],
      ["machines.no-match", "没有匹配", "搜索词打错了，以及怎么退回去"],
      ["machines.loading", "加载中", "表头和筛选已经在了"],
      ["machines.removing", "移除之前", "会丢什么，还要输入一个词"],
    ],
  },
);

/** One page of the console in all the states that it gets into. */
export function Finished() {
  const { title, about, more, screens } = useWords(finished);
  const { style } = useLooks().place.view;
  return (
    <Show over title={title} about={about} more={<Link href="/pages/console">{more}</Link>}>
      <ul className="states">
        {screens.map(([id = "", name, what], index) => (
          <li key={id}>
            <To href={`/pages/console/${id}`} className="tile">
              <Shot
                kind={index === 0 ? "view" : "small"}
                screen={id}
                style={style}
                alt=""
                sizes="(width < 40rem) 50vw, 27rem"
              />
              <span>
                <strong>{name}</strong> {what}
              </span>
            </To>
          </li>
        ))}
      </ul>
    </Show>
  );
}

const all = copy(
  {
    title: styles.length > 1 ? "Two styles so far" : "One style so far",
    about:
      "A style is a finished design system: tokens, a rule for every component, charts, terminal colours, icons and fonts. One suite of checks measures all of them, so that a page that works in one works in the next.",
    more: "Compare them",
    shows: (style: string) => `The overview of the console in ${style}`,
  },
  {
    title: styles.length > 1 ? "目前有两套风格" : "目前有一套风格",
    about:
      "一套风格就是一套完整的设计系统：各种取值、每个组件的样式、图表、终端配色、图标和字体。所有风格都用同一套检查来量，页面在这一套里没问题，换到另一套也没问题。",
    more: "放在一起比较",
    shows: (style: string) => `${style} 风格下的控制台总览`,
  },
);

/** The styles that there are, each on the same page. */
export function Styles() {
  const { title, about, more, shows } = useWords(all);
  const aboutOf = useAbout();
  return (
    <Show over title={title} about={about} more={<Link href="/styles">{more}</Link>}>
      <ul className="two">
        {styles.map(({ name, title }) => (
          <li key={name}>
            <To href={`/styles/${name}`} className="tile">
              <Shot
                kind="view"
                screen="overview"
                style={name}
                alt={shows(title)}
                sizes="(width < 60rem) 90vw, 39rem"
              />
              <strong>{title}</strong>
              <p>{aboutOf(name).line}</p>
            </To>
          </li>
        ))}
      </ul>
    </Show>
  );
}

const start = copy(
  {
    title: "Ask your agent what it would take",
    about:
      "The packages are not on npm yet, so there is nothing to install today. Your agent can already read everything: the specification, every component and the way to move an existing project over.",
    ask: "Read https://livery.openlinkos.com/llms.txt and tell me what it would take to move this project to Livery.",
    more: "What it reads",
    facts: [
      ["Packages", "Not published yet"],
      ["Components", `${counts.components}, for React 19`],
      ["Styling", "Plain CSS, works under style-src 'self'"],
      ["Languages", "English and Chinese, left to right and right to left"],
      [
        "Commands",
        "init, find, check, shot and switch are done; so is upgrade, but there is no second release to try it on",
      ],
      ["Licence", "MIT, with the source on GitHub"],
    ],
  },
  {
    title: "先问问你的 Agent 要改什么",
    about:
      "软件包还没有发布到 npm，今天还装不了。不过内容已经都能读：规范、每个组件，以及怎样把现有项目迁过来。",
    ask: "读一下 https://livery.openlinkos.com/llms.txt，告诉我把这个项目迁到 Livery 需要做哪些事。",
    more: "它会读到什么",
    facts: [
      ["软件包", "尚未发布"],
      ["组件", `${counts.components} 个，用于 React 19`],
      ["样式", "普通 CSS，在 style-src 'self' 策略下可用"],
      ["语言", "英文和中文，支持从左到右和从右到左"],
      [
        "命令",
        "init、find、check、shot、switch 已完成；upgrade 也写好了，但还没有第二个版本给它试",
      ],
      ["许可", "MIT，源码在 GitHub 上"],
    ],
  },
);

/** How one starts, and how far it is. */
export function AskAgent() {
  const { title, about, ask, more, facts } = useWords(start);
  return (
    <Show title={title} about={about} more={<Link href="/agents">{more}</Link>}>
      <Ask>{ask}</Ask>
      <dl className="facts">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Show>
  );
}

const name = copy(
  {
    text: "A livery is the paint that a fleet wears: the same on every vehicle, and changed without opening an engine.",
  },
  { text: "Livery 原指一支车队的统一涂装：每辆车都一样，换涂装的时候不用打开发动机盖。" },
);

export const Name = () => <p className="named">{useWords(name).text}</p>;
