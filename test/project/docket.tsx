/**
 * What a project needs of Docket and the example application has no use for. `?show=` says which.
 */
import { type ComponentProps, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../styles/docket/style.css";
import { Button, IconButton } from "../../styles/docket/components/button";
import { RadioGroup, SegmentedControl } from "../../styles/docket/components/choice";
import { CommandPalette } from "../../styles/docket/components/command-palette";
import { Empty } from "../../styles/docket/components/empty";
import { Facts } from "../../styles/docket/components/facts";
import { Field, PasswordField, TextField } from "../../styles/docket/components/field";
import { Foot, Turn } from "../../styles/docket/components/foot";
import { Lines } from "../../styles/docket/components/lines";
import { type Column, List, Queue, RowName } from "../../styles/docket/components/list";
import { Figures } from "../../styles/docket/components/number";
import { Person } from "../../styles/docket/components/person";
import { Plane, Planes } from "../../styles/docket/components/plane";
import { Select } from "../../styles/docket/components/select";
import { connect } from "../../styles/docket/lib/route";
import { DeskPage } from "../../styles/docket/recipes/desk-page";
import { Frame, type FrameArea } from "../../styles/docket/recipes/frame";
import { ListPage } from "../../styles/docket/recipes/list-page";
import { MatterPage } from "../../styles/docket/recipes/matter-page";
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
const groups = [{ key: "up", label: "在线", tone: "success" as const }];

/** A list in which a column says nothing about a phone, as one is written that was only looked at on a desk. */
const columns: Column<Machine>[] = [
  { key: "name", label: "名称", cell: (one) => <RowName to={`/${one.id}`}>{one.name}</RowName> },
  { key: "owner", label: "负责人", from: "medium", cell: (one) => one.owner },
  { key: "checks", label: "检查", from: "wide", end: true, cell: (one) => one.checks },
  { key: "seen", label: "最近在线", phone: "end", cell: (one) => one.seen },
  { key: "version", label: "版本", from: "wide", phone: "no", cell: (one) => one.version },
];

const longName = "Maximiliane Alexandrowna von Hohenstein-Westerburg-Schaumburg";
const longNote = "Leads the night shift of the operations team in the northern region";

/** Numbers of seven letters and more, which need more room than a share of a hundred. */
const amounts = [
  { name: "Requests", value: "1,284,000", with: "30 days" },
  { name: "Answered", value: "1,271,408", with: "30 days" },
  { name: "Refused", value: "100.00%", with: "of none" },
];
const figures = [
  { name: "Response", value: "1,284", unit: "ms", with: "Current" },
  { name: "Average response", value: "1,132", unit: "ms", with: "24 hours" },
  { name: "Uptime", value: "99.98%", with: "24 hours" },
  { name: "Uptime", value: "99.95%", with: "30 days" },
  { name: "Uptime", value: "99.91%", with: "1 year" },
  { name: "Certificate", value: "64", unit: "days", with: "2 March, no warning" },
  { name: "Domain", value: "214", unit: "days", with: "30 July, no warning" },
];

/** An open matter beside its list, whose numbers stand in planes that are half as wide as the matter. */
const Open = () => (
  <ListPage
    title="Monitors"
    queue={
      <Queue
        label="Monitors"
        rows={machines}
        rowId={(one) => one.id}
        groups={groups}
        groupOf={() => "up"}
        to={(one) => `/${one.id}`}
        current="b"
        name={(one) => one.name}
      />
    }
    open={
      <MatterPage
        back={{ to: "/", label: "Monitors" }}
        tone="success"
        state="Up"
        name="Images"
        turn={
          <Turn
            order={["/a", "/b", "/c"]}
            current="/b"
            previousLabel="Previous"
            nextLabel="Next"
            words={(at, all) => `${at + 40} of ${all + 120} monitors`}
          />
        }
        answers={
          <>
            <IconButton icon={sign} label="More" />
            <Button>Check now</Button>
            <Button>Edit monitor</Button>
            <Button kind="main">Pause for an hour</Button>
          </>
        }
      >
        <Planes>
          <Plane span={6}>
            <Figures figures={figures.slice(0, 4)} />
          </Plane>
          <Plane span={6} ground="evidence-2">
            <Figures figures={figures.slice(4)} />
          </Plane>
          <Plane>
            <Figures figures={figures.slice(0, 6)} />
          </Plane>
          <Plane span={6} ground="evidence-2">
            <Figures figures={amounts} />
          </Plane>
          <Plane span={6} ground="evidence">
            <Figures figures={amounts.slice(0, 2)} />
          </Plane>
        </Planes>
      </MatterPage>
    }
  >
    {null}
  </ListPage>
);

/** Two controls in one field, each with a name of its own, and one control that the field names. */
function Fields() {
  const [typed, setTyped] = useState("");
  const options = ["一", "二"].map((label) => ({ value: label, label }));
  const same = { value: typed, onChange: setTyped };
  return (
    <SinglePage title="时间">
      <Planes>
        <Plane title="时间">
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
        </Plane>
      </Planes>
    </SinglePage>
  );
}

const pages: Record<string, () => ReactNode> = {
  columns: () => (
    <ListPage title="主机">
      <List
        label="主机"
        rows={machines}
        rowId={(one) => one.id}
        groups={groups}
        groupOf={() => "up"}
        columns={columns}
        to={(one) => `/${one.id}`}
      />
    </ListPage>
  ),
  open: () => <Open />,
  people: () => (
    <SinglePage title="People">
      <Planes>
        <Plane>
          <Person name={longName} note={longNote} />
        </Plane>
        <Plane ground="evidence-2">
          <Facts facts={[{ name: "Created by", value: <Person name={longName} /> }]} />
        </Plane>
        <Plane>
          <Facts stacked facts={[{ name: "Created by", value: <Person name={longName} /> }]} />
        </Plane>
        <Plane ground="evidence-2">
          <Lines
            label="Shared with"
            columns={["Machine", "Person"]}
            rows={[{ key: "a", name: "Gateway", cells: [<Person key="a" name={longName} />] }]}
          />
        </Plane>
      </Planes>
      <List
        label="On duty"
        groups={groups}
        groupOf={() => "up"}
        rows={["Gateway", "Images"]}
        rowId={(one) => one}
        columns={[
          { key: "name", label: "Machine", cell: (one) => one },
          { key: "owner", label: "Owner", cell: () => <Person name={longName} /> },
          { key: "seen", label: "Seen", cell: () => "09:30" },
        ]}
      />
    </SinglePage>
  ),
  fields: () => <Fields />,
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
document.documentElement.lang = ["open", "people"].includes(show) ? "en" : "zh-CN";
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
