import { counts } from "virtual:counts";
import { Button } from "@openlinkos/livery";
import "../home/home.css";
import { AskAgent, Checked, Finished, Meanings, Name, Styles } from "../home/sections.tsx";
import { Workbench } from "../home/Workbench.tsx";
import type { PageProps } from "../routes.ts";
import { useTitle } from "../title.ts";
import { copy, useWords } from "../words.ts";

const words = copy(
  {
    is: "UI layer for projects written by coding agents",
    first: "Restyle a whole project",
    rest: "without touching its pages",
    lead: `Your agent builds pages from ${counts.components} components whose code says what a thing is: the main action, a failed check, a table of machines. The style you install decides what all of it looks like. Changing the style means changing one file.`,
    look: "Open the console",
    agents: "For your agent",
  },
  {
    is: "编码 Agent 所写项目的界面层",
    first: "整个项目换一套样子",
    rest: "页面代码一行不动",
    lead: `Agent 用 ${counts.components} 个组件写页面，代码里只写这是什么：主要操作、一次失败的检查、一张机器列表。长什么样，全由你装的风格决定。换风格，只改一个文件。`,
    look: "打开整套控制台",
    agents: "交给你的 Agent",
  },
);

/** What one can do with Livery, and the thing itself doing it. */
export default function HomePage(_: PageProps) {
  useTitle("Livery");
  const { is, first, rest, lead, look, agents } = useWords(words);
  return (
    <div className="band">
      <header className="say">
        <p className="say-is">{is}</p>
        <h1 className="huge">
          <span className="quiet">{first}</span> <span className="say-line">{rest}</span>
        </h1>
        <p className="lead">{lead}</p>
        <div className="say-act">
          <Button intent="primary" href="/pages/console/overview">
            {look}
          </Button>
          <Button href="/agents">{agents}</Button>
        </div>
      </header>
      <Workbench />
      <Checked />
      <Meanings />
      <Finished />
      <Styles />
      <AskAgent />
      <Name />
    </div>
  );
}
