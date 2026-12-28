/**
 * What a project needs of Docket and the example application has no use for. `?show=` says which.
 */
import { type ComponentProps, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../styles/docket/style.css";
import { Button, IconButton } from "../../styles/docket/components/button";
import { CommandPalette } from "../../styles/docket/components/command-palette";
import { Empty } from "../../styles/docket/components/empty";
import { Foot, Turn } from "../../styles/docket/components/foot";
import { Lines } from "../../styles/docket/components/lines";
import { Plane, Planes } from "../../styles/docket/components/plane";
import { connect } from "../../styles/docket/lib/route";
import { DeskPage } from "../../styles/docket/recipes/desk-page";
import { Frame, type FrameArea } from "../../styles/docket/recipes/frame";
import { SinglePage } from "../../styles/docket/recipes/single-page";

/** The one sign of this project. Which package the signs come from is a matter of the style. */
const sign = (({ weight: _, ...props }: ComponentProps<"svg"> & { weight?: string }) => (
  <svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" {...props}>
    <circle cx="128" cy="128" r="96" />
  </svg>
)) as unknown as FrameArea["icon"];

const asked = new URLSearchParams(window.location.search);
connect({
  href: (to) => to,
  go: () => undefined,
  current: () => window.location.pathname,
  order: [],
});

const areas: FrameArea[] = [
  {
    key: "home",
    label: "概览",
    icon: sign,
    pages: [{ key: "home", label: "概览", to: "/" }],
  },
  {
    key: "own",
    label: "我的账户",
    icon: sign,
    unlisted: true,
    pages: [
      { key: "account", label: "个人资料", to: "/account" },
      { key: "notices", label: "通知方式", to: "/account/notices" },
    ],
  },
];
const place = (at: number, all: number) => `第 ${at} 个，共 ${all} 个`;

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

/** A list of records of which the address unfolds one. */
function Records() {
  const [unfolded, setUnfolded] = useState(["39"]);
  return (
    <SinglePage title="通知记录">
      <Planes>
        <Plane title={`展开：${unfolded.join("、")}`}>
          <Lines
            label="通知记录"
            columns={["渠道", "时间"]}
            unfolded={unfolded}
            onUnfold={setUnfolded}
            rows={Array.from({ length: 40 }, (_, at) => ({
              key: String(at),
              name: `第 ${at} 条`,
              cells: ["09:30"],
              more: { label: `第 ${at} 条的内容`, content: `内容 ${at}` },
            }))}
          />
        </Plane>
      </Planes>
    </SinglePage>
  );
}

const pages: Record<string, () => ReactNode> = {
  account: () => <SinglePage title="个人资料">{null}</SinglePage>,
  search: () => <Search />,
  records: () => <Records />,
  /** A matter with more answers than a phone has room for in one row. */
  answers: () => (
    <main id="docket-page" className="docket-page" tabIndex={-1}>
      <h1>边缘网关</h1>
      <div />
      <Foot
        answers={
          <>
            <IconButton icon={sign} label="更多操作" />
            <Button>测试连接</Button>
            <Button>上传文件</Button>
            <Button>执行命令</Button>
            <Button kind="main">连接终端</Button>
          </>
        }
      >
        <Turn
          order={["/a", "/b", "/c"]}
          current="/b"
          previousLabel="上一个"
          nextLabel="下一个"
          words={place}
        />
      </Foot>
    </main>
  ),
  empty: () => (
    <SinglePage title="命令">
      <Planes>
        <Plane title="结果" ground="evidence">
          <Empty icon={sign} title="还没有执行过命令" action={<Button>打开命令记录</Button>}>
            选择主机并输入命令后，每台主机的输出显示在这里。
          </Empty>
        </Plane>
        <Plane title="最近" ground="evidence-2">
          <Empty icon={sign} title="执行记录加载失败" tone="danger" />
        </Plane>
      </Planes>
    </SinglePage>
  ),
  desk: () => (
    <DeskPage
      title="概览"
      matters={["图片", "搜索", "数据库版本升级"].map((name) => ({
        id: name,
        tone: "danger",
        state: "故障",
        name,
        what: "已超时",
        measure: "7 小时",
        answers: <Button kind="main">打开</Button>,
      }))}
      current={null}
      onCurrent={() => undefined}
      words={{
        waiting: "待处理",
        nothing: "没有待处理的事",
        previous: "上一个",
        next: "下一个",
        place,
      }}
    >
      <Planes>
        <Plane title="在线会话" ground="evidence" none="没有在线会话" />
      </Planes>
    </DeskPage>
  ),
};

const show = asked.get("show") ?? "";
document.documentElement.lang = "zh-CN";
createRoot(document.getElementById("root") as HTMLElement).render(
  <Frame
    brand={{ name: "控制台", mark: "控", to: "/" }}
    areas={areas}
    page={show === "account" ? "account" : "home"}
    words={{ skip: "跳到内容", functions: "功能" }}
  >
    {pages[show]?.()}
  </Frame>,
);
