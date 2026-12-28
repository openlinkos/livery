/**
 * What a project needs of Ledger and the example application has no use for. `?show=` says which.
 */
import { type ComponentProps, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../styles/ledger/style.css";
import { Button, ButtonLink } from "../../styles/ledger/components/button";
import { CommandPalette } from "../../styles/ledger/components/command-palette";
import { Empty, Panel } from "../../styles/ledger/components/record";
import { connect } from "../../styles/ledger/lib/navigation";
import { Frame, type FrameArea } from "../../styles/ledger/recipes/frame";
import { ObjectPage } from "../../styles/ledger/recipes/object-page";
import { OverviewPage, Ranking, ShortList } from "../../styles/ledger/recipes/overview-page";
import { SinglePage } from "../../styles/ledger/recipes/single-page";

/** The one sign of this project. Which package the signs come from is a matter of the style. */
const sign = ((props: ComponentProps<"svg">) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <circle cx="12" cy="12" r="8" />
  </svg>
)) as unknown as FrameArea["pages"][number]["icon"];

const asked = new URLSearchParams(window.location.search);
connect({
  href: (to) => to,
  go: () => undefined,
  current: () => window.location.pathname,
  order: [],
});

const areas: FrameArea[] = [
  { key: "home", label: "概览", pages: [{ path: "/", label: "概览", icon: sign }] },
  {
    key: "access",
    label: "访问控制",
    pages: [
      { path: "/machines", label: "主机", icon: sign },
      { path: "/databases", label: "数据库", icon: sign },
      { path: "/sessions", label: "会话录像", icon: sign, part: "记录", count: 2 },
      { path: "/commands", label: "命令执行历史", icon: sign },
      { path: "/rules", label: "规则", icon: sign, part: "权限" },
    ],
  },
  {
    key: "own",
    label: "我的账户",
    unlisted: true,
    pages: [
      { path: "/account", label: "个人资料", icon: sign },
      { path: "/account/notices", label: "通知方式", icon: sign },
    ],
  },
];

const waiting = ["图片", "搜索", "数据库版本升级", "网关", "证书"].map((name) => ({
  id: name,
  to: `/machines/${name}`,
  name,
  what: "已超时",
}));

function Overview() {
  const [all, setAll] = useState(false);
  return (
    <OverviewPage
      title="概览"
      now={
        <ShortList
          title="待处理"
          count={waiting.length}
          items={all ? waiting : waiting.slice(0, 3)}
          rest={
            <Button kind="quiet" small aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? "收起" : `展开全部 ${waiting.length} 项`}
            </Button>
          }
        />
      }
      main={
        <Ranking
          title="会话最多"
          unit="次"
          items={waiting.slice(0, 3).map((one, place) => ({
            id: one.id,
            to: one.to,
            name: one.name,
            amount: 9 - place,
            value: String(9 - place),
          }))}
          rest={
            <ButtonLink kind="quiet" small to="/sessions">
              查看全部会话
            </ButtonLink>
          }
        />
      }
    />
  );
}

/** A search whose entries come from a server, which is asked with what is typed. */
function Search() {
  const [typed, setTyped] = useState("");
  const found = ["db-shanghai", "db-frankfurt"].filter((name) => typed && name.includes(typed));
  return (
    <CommandPalette
      open
      onClose={() => undefined}
      onType={setTyped}
      label="搜索"
      placeholder="搜索主机"
      empty="没有找到"
      groups={[
        {
          heading: "主机",
          onlyFound: true,
          entries: found.map((name) => ({ id: name, label: name, onChoose: () => undefined })),
        },
      ]}
    />
  );
}

const pages: Record<string, () => ReactNode> = {
  frame: () => <SinglePage title="会话录像">{null}</SinglePage>,
  account: () => <SinglePage title="个人资料">{null}</SinglePage>,
  overview: () => <Overview />,
  search: () => <Search />,
  /** An object with more actions than a phone has room for in one row, and a part that is empty. */
  object: () => (
    <ObjectPage
      back={{ to: "/machines", label: "主机" }}
      name="边缘网关"
      actions={
        <>
          <Button kind="main">连接终端</Button>
          <Button>执行命令</Button>
          <Button>上传文件</Button>
          <Button>测试连接</Button>
          <Button>编辑主机</Button>
        </>
      }
    >
      <Panel title="结果">
        <Empty icon={sign} title="还没有执行过命令" what="每台主机的输出显示在这里。" />
      </Panel>
    </ObjectPage>
  ),
};
const at = {
  frame: "/sessions",
  account: "/account",
  overview: "/",
  object: "/machines",
  search: "/",
};

const show = asked.get("show") as keyof typeof at;
document.documentElement.lang = "zh-CN";
createRoot(document.getElementById("root") as HTMLElement).render(
  <Frame
    brand={{ name: "控制台", mark: "控", to: "/" }}
    areas={areas}
    page={at[show]}
    words={{ skip: "跳到内容", functions: "功能", fold: "收起菜单", unfold: "展开菜单" }}
  >
    {pages[show]?.()}
  </Frame>,
);
