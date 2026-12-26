import {
  Amount,
  Button,
  Callout,
  Code,
  ConfirmDialog,
  EmptyState,
  Field,
  Inline,
  Stack,
  TextInput,
  Time,
} from "@openlinkos/livery";
import { Stage } from "../../parts/Example.tsx";
import { copy, useWords } from "../../words.ts";
import { PlainTable, Rules, type Topic } from "../topic.tsx";

const said = copy(
  {
    remove: "Delete machine",
    ask: "Delete db-primary?",
    lost: "Its 48 backups are deleted with it. This cannot be undone.",
    host: "Host",
    help: "A name or an address, without a port.",
    wrong: "A host name has no spaces. Did you mean “db-primary”?",
    failed: "The changes are not saved",
    failedIs: "The server did not answer. What you entered is still here.",
    again: "Save again",
    none: "No monitors yet",
    noneIs: "A monitor asks an address every few minutes, and tells you when it does not answer.",
    create: "Create monitor",
  },
  {
    remove: "删除机器",
    ask: "删除 db-primary？",
    lost: "它的 48 个备份会一起删除，不能恢复。",
    host: "主机",
    help: "填名称或地址，不带端口。",
    wrong: "主机名里不能有空格。是不是「db-primary」？",
    failed: "改动没有保存",
    failedIs: "服务器没有响应。填过的内容还在。",
    again: "再保存一次",
    none: "还没有监控项",
    noneIs: "监控项每隔几分钟访问一个地址，没有响应就通知你。",
    create: "新建监控项",
  },
);

function Asked() {
  const say = useWords(said);
  return (
    <Stage>
      <div className="row">
        <ConfirmDialog
          trigger={<Button intent="danger">{say.remove}</Button>}
          title={say.ask}
          description={say.lost}
          action={say.remove}
          onConfirm={() => {}}
        />
      </div>
    </Stage>
  );
}

function Wrong() {
  const say = useWords(said);
  return (
    <Stage>
      <Stack gap="wide">
        <Field label={say.host} help={say.help} error={say.wrong}>
          <TextInput defaultValue="db primary" />
        </Field>
        <Callout status="danger" title={say.failed} actions={<Button>{say.again}</Button>}>
          {say.failedIs}
        </Callout>
      </Stack>
    </Stage>
  );
}

function Nothing() {
  const say = useWords(said);
  return (
    <Stage>
      <EmptyState
        reason="nothing-yet"
        title={say.none}
        description={say.noneIs}
        actions={<Button intent="primary">{say.create}</Button>}
      />
    </Stage>
  );
}

function Figures() {
  return (
    <Stage>
      <Inline gap="wide">
        <Amount value={99.996} measure="percent" />
        <Amount value={1_536_000_000} measure="bytes" />
        <Amount value={0.414} measure="seconds" />
        <Amount value={129.5} measure="money" unit="EUR" />
        <Time at="2026-12-25T06:20:00Z" format="exact" />
        <Time at="2026-12-25T06:20:00Z" format="day" />
      </Inline>
    </Stage>
  );
}

export const topic: Topic = (language) =>
  language === "zh-CN"
    ? [
        {
          id: "buttons",
          title: "按钮写动作和对象",
          about: "不看上下文，也要知道按下去会发生什么。问句的回答用同样的词，不用「确定」。",
          body: (
            <>
              <Asked />
              <PlainTable
                label="按钮上的字"
                columns={["这样写", "不这样写"]}
                rows={[
                  ["删除机器", "确定"],
                  ["添加密钥", "提交"],
                  ["重命名…（按下后还要填内容）", "点击这里重命名"],
                  ["再试一次", "重试加载操作"],
                ]}
              />
            </>
          ),
        },
        {
          id: "mistakes",
          title: "出错时说清三件事",
          about: "哪里不对、现在是什么情况、接下来怎么办。能猜到用户想填什么，就直接说出来。",
          body: <Wrong />,
        },
        {
          id: "nothing",
          title: "空着的地方也要说话",
          about: "还没有内容、没有匹配、没有权限，是三回事，各有各的话和出路。",
          body: <Nothing />,
        },
        {
          id: "figures",
          title: "数字和时间由组件来写",
          about:
            "项目给出量到的原始数值，组件按语言选单位、小数位和分隔符。99.996% 写成 99.99%，不写成 100%：没有满就不说满。",
          body: <Figures />,
        },
        {
          id: "rules",
          title: "规则",
          body: (
            <Rules
              items={[
                "名称和状态不加句号，完整的句子加。",
                "说发生了什么，不说「出错了」。有编号就放在旁边，不用编号代替说明。",
                "不责怪人，不道歉，不用感叹号。",
                "消息里的变量写成 {count}，整句翻译，不把半句话拼起来。",
              ]}
            />
          ),
        },
      ]
    : [
        {
          id: "buttons",
          title: "A button has a verb and its object",
          about:
            "One knows what happens without reading around it. The answer to a question uses the words of the question, and never “OK”.",
          body: (
            <>
              <Asked />
              <PlainTable
                label="Words on a button"
                columns={["Write", "Not"]}
                rows={[
                  ["Delete machine", "OK"],
                  ["Add key", "Submit"],
                  ["Rename… (it asks for more)", "Click here to rename"],
                  ["Try again", "Retry load operation"],
                ]}
              />
            </>
          ),
        },
        {
          id: "mistakes",
          title: "A failure says three things",
          about:
            "What is wrong, how things stand now, and what to do next. Where one can guess what a person meant, the message says it.",
          body: <Wrong />,
        },
        {
          id: "nothing",
          title: "An empty place says why",
          about:
            "Nothing yet, nothing that matches and no access are three different things, each with its words and its way on.",
          body: <Nothing />,
        },
        {
          id: "figures",
          title: "Figures and times are written by the component",
          about:
            "The project gives what was measured. The component picks the unit, the digits and the separators of the language. 99.996% is written as 99.99% and not as 100%: what is not all of it does not say so.",
          body: <Figures />,
        },
        {
          id: "rules",
          title: "Rules",
          body: (
            <Rules
              items={[
                "A capital letter at the start only. No full stop after a name or a label, one after a sentence.",
                "Say what has happened, and not that something went wrong. A number to refer to stands beside the words and not in their place.",
                "No blame, no apology, no exclamation mark.",
                <>
                  A message is a whole sentence with its values in braces, <Code>{"{count}"}</Code>,
                  and never pieces put together.
                </>,
              ]}
            />
          ),
        },
      ];
