import { CodeBlock, Diff, FactList, Link, StatusBadge } from "@openlinkos/livery";
import { lazy, type ReactNode } from "react";
import { code, output } from "../home/check.ts";
import { useLooks } from "../looks.ts";
import { Ask } from "../parts/Ask.tsx";
import { Doc } from "../parts/Doc.tsx";
import { Stage } from "../parts/Example.tsx";
import { Near } from "../parts/Near.tsx";
import { NotYet } from "../parts/NotYet.tsx";
import { Said } from "../parts/Said.tsx";
import type { PageProps } from "../routes.ts";
import english from "../start/Backups.tsx?raw";
import chinese from "../start/Backups.zh.tsx?raw";
import { answer } from "../start/found.ts";
import { commands, help } from "../start/help.ts";
import { appearance, first, install, second } from "../start/project.ts";
import { question } from "../start/question.ts";
import "../start/start.css";
import { measured } from "../style/measured.ts";
import { styles } from "../styles.ts";
import { copy, parts, useWords } from "../words.ts";

const words = copy(
  {
    lead: "Six steps from a React project without Livery to one that changes its style. Hand them to your agent, or go through them yourself.",
    today: "What works today",
    todayIs:
      "Nothing can be installed yet: the packages are not on npm. The commands below are done, and have been tried on projects with React and Vite. They will work in yours after the first release. This site is built with the components, wears the styles and passes the check.",
    done: "Done",
    parts: "Specification, components, console",
    commandsAre: (names: readonly string[]) => `livery ${names.join(", ")}`,
    upgradeIs: "Done, but only tried on made-up releases",
    npm: "Packages on npm",
    npmIs: "Not yet",
    style: (title: string) => `Style: ${title}`,
    passes: (passed: string, total: string) => `${passed} of ${total} checks pass`,
    passed: (passed: string, total: string) => `${passed} of ${total} checks passed, changed since`,
    unknown: "Not measured",
    agent: "Hand it to your agent",
    agentIs:
      "Every page of this site is there as text for it. This is enough for an agent to start with, and works today: it reads, and tells you what it would do.",
    ask: "Read https://livery.openlinkos.com/llms.txt. Then look at this project and tell me: which pages would be easiest to write with Livery, which components each of them needs, and what is missing in Livery for them. Change nothing yet.",
    agentMore: "What an agent has to know",
    install: "Install",
    installIs:
      "Livery is for React 19. This command adds the packages, puts the CSS you have into a layer where it cannot reach into a component, and writes the rules for new pages into `AGENTS.md`. With `--dry-run` it shows every line first and changes nothing.",
    byHand:
      "The command knows projects with Vite. In any other, install the packages yourself and write the file of the next step. The style sheets are plain CSS: there is no build step, and a policy of `style-src 'self'` is enough.",
    name: "One file names the style",
    nameIs:
      "`livery init` writes it and puts `Appearance` around your product. No other file knows which style is in use.",
    page: "Write a page",
    pageIs:
      "The page below is running: press its button. Below it is all of its code: no class name, no colour, no distance.",
    pageMore: "Which component for what",
    find: "When you do not know which component it is, ask in your own words. The answer has the props, an example and what not to do. It is about a fifth as long as the page of the component: some 400 tokens, where the page has 2,000.",
    check: "Check it",
    checkIs:
      "The command reads the code and names each place that ties a page to one look. On this page it finds six, and exits with 1. The code of the whole console, more than 11,000 lines, takes it a tenth of a second on a laptop.",
    shot: "This one opens your pages in light and in dark, wide and narrow, takes a picture of each, and says where a text is cut off or things lie on top of each other. It needs the package `playwright` in your project.",
    printed: "What it prints",
    change: "Change the style",
    changeIs: (from: string, to: string) =>
      `This takes a project from ${from} to ${to}. It changes the two lines below, one line of \`package.json\` and the lock file, and no page. Then it puts pictures of your pages before and after beside each other. The way back leaves every file as it was. At the top of this page you can do the same to this site.`,
    changeMore: "What a style contains",
    follow: "Follow the style",
    followIs:
      "When a style gets better, its package gets a new version. This command takes it, writes new names into your code, and lists every place that is left for you to decide. With `--dry-run` it only says what it would do.",
    versionsAre: "What a version may do is fixed:",
    versions: [
      ["Patch", "Something was corrected."],
      ["Minor", "Something was added. Nothing in your code has to change."],
      [
        "Major",
        "Something that a project relies on has another name or meaning. The notes say what.",
      ],
    ],
    followNot:
      "Livery has no second release yet, so `livery upgrade` has only been tried on made-up ones. Commit your work before you run it.",
    commands: "The command",
    commandsIs: "What `livery` prints when you run it without arguments:",
  },
  {
    lead: "从一个还没有 Livery 的 React 项目，到给它换一套风格，一共六步。可以整个交给 Agent，也可以自己走一遍。",
    today: "现在能用什么",
    todayIs:
      "现在还装不了：软件包没有发布到 npm。下面的命令已经写好，在 React 加 Vite 的项目里试过，首次发布之后就能用在你的项目里。这个网站就是用这些组件搭的，穿的是这两套风格，代码也过这条检查命令。",
    done: "已完成",
    parts: "规范、组件、整套控制台",
    commandsAre: (names: readonly string[]) => `livery ${names.join("、")}`,
    upgradeIs: "已完成，但只用虚构的版本试过",
    npm: "npm 上的软件包",
    npmIs: "还没有",
    style: (title: string) => `风格：${title}`,
    passes: (passed: string, total: string) => `${total} 项检查通过 ${passed} 项`,
    passed: (passed: string, total: string) => `${total} 项检查通过 ${passed} 项，之后又改过`,
    unknown: "还没有测过",
    agent: "交给你的 Agent",
    agentIs:
      "这个网站的每一页都有给 Agent 读的文本版。下面这段话就够它开始，今天就能用：它先读，再告诉你打算怎么做。",
    ask: "读一下 https://livery.openlinkos.com/llms.txt。然后看看这个项目，告诉我：哪些页面最适合先用 Livery 写，每一页需要哪些组件，Livery 还缺什么。先不要改任何代码。",
    agentMore: "Agent 需要知道的事",
    install: "安装",
    installIs:
      "Livery 用于 React 19。这条命令会装好软件包，把你现有的 CSS 放进单独的一层，让它碰不到组件，再把写新页面的规则写进 `AGENTS.md`。加上 `--dry-run`，它只列出要改的每一行，什么都不动。",
    byHand:
      "这条命令认识用 Vite 的项目。其他项目要自己装软件包，再照下一步写那个文件。样式是普通的 CSS，不需要额外的构建步骤，在 `style-src 'self'` 的安全策略下可用。",
    name: "只有一个文件写着风格",
    nameIs:
      "这个文件由 `livery init` 写好，`Appearance` 也由它包在产品的最外层。项目里别的文件都不知道用的是哪套风格。",
    page: "写一个页面",
    pageIs:
      "下面这个页面正在运行，可以按按钮试试。再往下是它的全部代码：没有 class，没有颜色，也没有间距。",
    pageMore: "什么场景用什么组件",
    find: "不知道该用哪个组件，就用英文问，写几个关键词就行。回答里有属性、例子和不该做的事，长度大约是组件页面的五分之一：约 400 个 token，整页约 2,000 个。",
    check: "检查",
    checkIs:
      "这条命令读代码，指出每一处把页面和某种外观绑死的写法。在这个页面里它找出六处，退出码是 1。整套控制台的代码有一万一千多行，在笔记本电脑上检查一遍只要十分之一秒。",
    shot: "下面这条打开你的页面，浅色深色、宽窄窗口各截一张图，并指出哪里的文字被截断、哪里的内容叠在了一起。项目里要装有 `playwright`。",
    printed: "输出",
    change: "换一套风格",
    changeIs: (from: string, to: string) =>
      `这条命令把项目从 ${from} 换成 ${to}。它改动下面这两行、\`package.json\` 里的一行和锁文件，页面一行都不动，然后把换之前和换之后的截图并排给你看。换回来，每个文件都和原来一样。在这一页的顶部，你可以对这个网站做同样的事。`,
    changeMore: "一套风格里有什么",
    follow: "跟上风格的更新",
    followIs:
      "风格改进之后会发新版本。这条命令升级到新版本，把改了的名字写进你的代码，再列出每一处要由你决定的地方。加上 `--dry-run`，它只说会做什么。",
    versionsAre: "每种版本能改什么，是定好的：",
    versions: [
      ["修订版本", "改正了错误。"],
      ["次版本", "加了新东西，你的代码不用改。"],
      ["主版本", "项目依赖的某样东西换了名字或含义，更新说明里会写清楚。"],
    ],
    followNot:
      "Livery 还没有第二个版本，所以 `livery upgrade` 只用虚构的版本试过。运行之前先提交你的改动。",
    commands: "命令行",
    commandsIs: "不带参数运行 `livery`，它会这样介绍自己：",
  },
);

const InEnglish = lazy(async () => ({ default: (await import("../start/Backups.tsx")).Backups }));
const InChinese = lazy(async () => ({
  default: (await import("../start/Backups.zh.tsx")).Backups,
}));

interface StepProps {
  readonly id: string;
  /** Its number, when it is one of the steps. */
  readonly at?: number;
  readonly title: string;
  readonly about: ReactNode;
  readonly children?: ReactNode;
}

const Step = ({ id, at, title, about, children }: StepProps) => (
  <section id={id} className="part" aria-label={title}>
    <div className="part-head">
      <h2>
        {at && <span className="step">{at} </span>}
        {title}
      </h2>
      <p>{typeof about === "string" ? <Said>{about}</Said> : about}</p>
    </div>
    {children}
  </section>
);

/** From an empty project to one that changes its style. */
export default function StartPage(_: PageProps) {
  const { start } = useWords(parts);
  const say = useWords(words);
  const { language } = useLooks().place.view;
  const [Page, text] = language === "zh-CN" ? [InChinese, chinese] : [InEnglish, english];
  const titleOf = (name: string) => name.replace(/^\w/, (letter) => letter.toUpperCase());
  const count = (value: number) => value.toLocaleString(language);
  const ofStyles = styles.map(({ name, title }) => {
    const result = measured[name];
    if (!result) return [say.style(title), say.unknown, "neutral"];
    const { passed, total, isOld } = result;
    // What the suite has said of another state of the style is no promise for this one.
    const good = isOld ? "neutral" : "success";
    const said = isOld ? say.passed : say.passes;
    return [
      say.style(title),
      said(count(passed), count(total)),
      passed === total ? good : "warning",
    ];
  });
  const steps = ["install", "name", "page", "check", "change", "follow"] as const;
  const at = (id: (typeof steps)[number]) => ({ id, at: steps.indexOf(id) + 1, title: say[id] });
  return (
    <Doc
      title={start}
      description={say.lead}
      places={(["today", "agent", ...steps, "commands"] as const).map((id) => ({
        id,
        title: say[id],
      }))}
    >
      <Step id="today" title={say.today} about={say.todayIs}>
        <FactList
          items={[
            [say.parts, say.done, "success"],
            ...ofStyles,
            [say.commandsAre(commands.filter((name) => name !== "upgrade")), say.done, "success"],
            ["livery upgrade", say.upgradeIs, "neutral"],
            [say.npm, say.npmIs, "neutral"],
          ].map(([what = "", how = "", status]) => ({
            id: what,
            label: what,
            value: <StatusBadge status={status as "success"} label={how} />,
          }))}
        />
      </Step>
      <Step
        id="agent"
        title={say.agent}
        about={
          <>
            {say.agentIs} <Link href="/agents">{say.agentMore}</Link>
          </>
        }
      >
        <Ask>{say.ask}</Ask>
      </Step>
      <Step {...at("install")} about={say.installIs}>
        <CodeBlock code={`npx @openlinkos/livery-cli init --style ${first}`} kind="command" />
        <NotYet />
        <p className="step-note">
          <Said>{say.byHand}</Said>
        </p>
        <CodeBlock code={install(first)} kind="command" />
        <NotYet />
      </Step>
      <Step {...at("name")} about={say.nameIs}>
        <CodeBlock title="src/Appearance.tsx" code={appearance(first)} />
      </Step>
      <Step
        {...at("page")}
        about={
          <>
            {say.pageIs} <Link href="/patterns">{say.pageMore}</Link>
          </>
        }
      >
        <Stage>
          <Near className="step-page">
            <Page />
          </Near>
        </Stage>
        <CodeBlock title="src/Backups.tsx" code={text} />
        <p className="step-note">{say.find}</p>
        <CodeBlock code={`npx livery find ${question}`} kind="command" />
        <NotYet />
        <CodeBlock title={say.printed} code={answer} />
      </Step>
      <Step {...at("check")} about={say.checkIs}>
        <div className="step-check">
          <CodeBlock title="src/deploys.tsx" code={code} />
          <CodeBlock code="npx livery check src" kind="command" />
          <NotYet />
          <CodeBlock title={say.printed} code={output.trim()} />
          <p className="step-note">
            <Said>{say.shot}</Said>
          </p>
          <CodeBlock code="npx livery shot" kind="command" />
          <NotYet />
        </div>
      </Step>
      <Step
        {...at("change")}
        about={
          <>
            <Said>{say.changeIs(titleOf(first), titleOf(second))}</Said>{" "}
            <Link href="/spec/style-package">{say.changeMore}</Link>
          </>
        }
      >
        <CodeBlock code={`npx livery switch ${second}`} kind="command" />
        <NotYet />
        <Diff title="src/Appearance.tsx" before={appearance(first)} after={appearance(second)} />
      </Step>
      <Step {...at("follow")} about={say.followIs}>
        <CodeBlock code="npx livery upgrade --dry-run" kind="command" />
        <NotYet />
        <p className="step-note">{say.versionsAre}</p>
        <FactList
          items={say.versions.map(([kind = "", is]) => ({ id: kind, label: kind, value: is }))}
        />
        <p className="step-note">
          <Said>{say.followNot}</Said>
        </p>
      </Step>
      <Step id="commands" title={say.commands} about={say.commandsIs}>
        <CodeBlock code="npx livery" kind="command" />
        <NotYet />
        <CodeBlock title={say.printed} code={help.trim()} />
      </Step>
    </Doc>
  );
}
