/**
 * What a project needs of Ledger and the example application has no use for. `?show=` says which.
 */
import { type ComponentProps, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../styles/ledger/style.css";
import { Button, ButtonLink } from "../../styles/ledger/components/button";
import { RadioGroup, SegmentedControl } from "../../styles/ledger/components/choice";
import { CommandPalette } from "../../styles/ledger/components/command-palette";
import { Field, PasswordField, TextField } from "../../styles/ledger/components/field";
import { Figures } from "../../styles/ledger/components/numbers";
import { Person } from "../../styles/ledger/components/person";
import { Empty, Facts, Panel } from "../../styles/ledger/components/record";
import { Select } from "../../styles/ledger/components/select";
import { type Column, Name, Table } from "../../styles/ledger/components/table";
import { connect } from "../../styles/ledger/lib/navigation";
import { Frame, type FrameArea } from "../../styles/ledger/recipes/frame";
import { ListPage } from "../../styles/ledger/recipes/list-page";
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

interface Machine {
  id: string;
  name: string;
  owner: string;
  checks: number;
  seen: string;
  version: string;
}
const machines: Machine[] = [
  { id: "a", name: "边缘网关", owner: "王芳", checks: 4, seen: "09:30", version: "2.14" },
  { id: "b", name: "图片", owner: "李强", checks: 12, seen: "09:28", version: "2.13" },
  { id: "c", name: "搜索", owner: "陈静", checks: 7, seen: "08:51", version: "2.13" },
];

/** A list in which a column says nothing about a phone, as one is written that was only looked at on a desk. */
const columns: Column<Machine>[] = [
  { key: "name", label: "名称", cell: (one) => <Name to={`/${one.id}`} name={one.name} /> },
  { key: "owner", label: "负责人", from: "medium", cell: (one) => one.owner },
  { key: "checks", label: "检查", from: "wide", align: "end", cell: (one) => one.checks },
  { key: "seen", label: "最近在线", phone: "beside", cell: (one) => one.seen },
  { key: "version", label: "版本", from: "wide", phone: "hide", cell: (one) => one.version },
];

const longName = "Maximiliane Alexandrowna von Hohenstein-Westerburg-Schaumburg";
const figures = [
  { label: "Response", value: "1,284", unit: "ms", note: "Current" },
  { label: "Average response", value: "1,132", unit: "ms", note: "24 hours" },
  { label: "Uptime", value: "99.98%", note: "24 hours" },
  { label: "Uptime", value: "99.95%", note: "30 days" },
  { label: "Uptime", value: "99.91%", note: "1 year" },
  { label: "Certificate", value: "64", unit: "days", note: "2 March, no warning" },
  { label: "Domain", value: "214", unit: "days", note: "30 July, no warning" },
];

/** Two controls in one field, each with a name of its own, and one control that the field names. */
function Fields() {
  const [typed, setTyped] = useState("");
  const options = ["一", "二"].map((label) => ({ value: label, label }));
  const same = { value: typed, onChange: setTyped };
  return (
    <SinglePage title="时间">
      <Field label="时段">
        <TextField type="time" aria-label="开始" {...same} />
        <TextField type="time" aria-label="结束" {...same} />
      </Field>
      <Field label="密码">
        <PasswordField aria-label="旧密码" showLabel="显示旧密码" {...same} />
        <PasswordField aria-label="新密码" showLabel="显示新密码" {...same} />
      </Field>
      <Field label="范围" group>
        <Select label="第一层" options={options} {...same} />
        <Select label="第二层" options={options} {...same} />
        <RadioGroup label="第三层" options={options} {...same} />
        <SegmentedControl label="第四层" options={options} {...same} />
      </Field>
      <Field label="说明">
        <TextField {...same} />
      </Field>
    </SinglePage>
  );
}

const pages: Record<string, () => ReactNode> = {
  columns: () => (
    <ListPage title="主机">
      <Table
        label="主机"
        rows={machines}
        rowId={(one) => one.id}
        columns={columns}
        open={(one) => `/${one.id}`}
      />
    </ListPage>
  ),
  open: () => (
    <ObjectPage
      back={{ to: "/machines", label: "Monitors" }}
      beside={{
        order: ["/a", "/b", "/c"],
        current: "/b",
        previousLabel: "Previous",
        nextLabel: "Next",
      }}
      name="Images"
      actions={
        <>
          <Button kind="main">Pause for an hour</Button>
          <Button>Edit monitor</Button>
          <Button>Check now</Button>
        </>
      }
    >
      <Figures figures={figures.slice(0, 6)} />
      <Panel title="A long name">
        <Figures figures={figures} />
      </Panel>
    </ObjectPage>
  ),
  people: () => (
    <SinglePage title="People">
      <Person name={longName} />
      <Facts facts={[{ label: "Created by", value: <Person name={longName} /> }]} />
      <Facts line facts={[{ label: "Created by", value: <Person name={longName} /> }]} />
      <Table
        label="Shared with"
        rows={machines.slice(0, 1)}
        rowId={(one) => one.id}
        columns={[
          { key: "name", label: "Machine", cell: (one) => <Name name={one.name} /> },
          { key: "who", label: "Person", cell: () => <Person name={longName} /> },
          { key: "seen", label: "Seen", phone: "beside", cell: (one) => one.seen },
        ]}
      />
    </SinglePage>
  ),
  fields: () => <Fields />,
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
  columns: "/machines",
  open: "/machines",
  people: "/machines",
  fields: "/machines",
};

const show = asked.get("show") as keyof typeof at;
document.documentElement.lang = ["open", "people"].includes(show) ? "en" : "zh-CN";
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
