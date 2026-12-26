import { manifests, type Screen } from "@openlinkos/livery-pages/manifest";
import { useLooks } from "../looks.ts";

/** The pages of the console in Chinese, by the first word of the name of the screen. */
const pages: Readonly<Record<string, string>> = {
  overview: "总览",
  machines: "机器",
  machine: "单台机器",
  monitors: "监控项",
  monitor: "单个监控项",
  alerts: "告警",
  "monitor-form": "新建监控项",
  runs: "发布",
  "run-form": "新建发布",
  run: "单次发布",
  terminal: "终端",
  vault: "密钥库",
  audit: "审计日志",
  team: "成员",
  channels: "通知渠道",
  settings: "设置",
  account: "我的账号",
  areas: "分区",
  "sign-in": "登录",
  setup: "初始化",
  join: "接受邀请",
  reset: "忘记密码",
  verify: "地址已确认",
  problem: "找不到页面",
};

/** For each screen what it is called, and what to look at, in Chinese. */
const screens: Readonly<Record<string, readonly [state: string, shows: string]>> = {
  overview: [
    "平常",
    "带对比的数字、要人处理的事、各项服务、刚发生了什么，还有图表：点一根柱子，就去看它数的那些告警。",
  ],
  "overview.first-use": ["第一次使用", "空空的工作区：几步就能用起来，第一步已经做完。"],
  "overview.loading": ["加载中", "每一块都占着自己的位置，并说明正在加载。"],
  "overview.part-failed": ["有一块没加载出来", "出错的两块说明原因、可以重试，其余照常。"],
  "overview.searching": ["搜索", "命令面板浮在页面上：页面、操作和机器都能找。"],
  "overview.notified": ["打开通知", "离开这段时间发生的事，未读的一眼看得出。"],
  machines: ["平常", "1,284 行的列表，能搜索、筛选、隐藏列，每行有一个操作。"],
  "machines.selected": ["选中了几行", "筛选之后选中十二行，底下是能对它们一起做的事。"],
  "machines.removing": ["移除前确认", "说清会丢什么，输入一个词才能移除十二台机器。"],
  "machines.adding": ["添加一台", "一条命令，里面的令牌只显示一次，对话框不会误关。"],
  "machines.first-use": ["第一次使用", "还没有机器：有了能做什么，怎么加。"],
  "machines.no-match": ["没有匹配", "搜索词打错了，以及怎么退回去。"],
  "machines.loading": ["加载中", "第一次加载，表头和筛选已经在了。"],
  "machines.failed": ["加载失败", "说明列表为什么没出来，并且可以重试。"],
  "machines.stale": ["数据过期", "连接断了，旧数据留着，并标明是多久以前的。"],
  "machines.long-names": ["很长的名字", "真实的名字：很长、没有空格、中文，或者只有一个字母。"],
  machine: ["平常", "带标签页的对象：状态、负载、基本信息、谁在检查它、谁能用它。"],
  "machine.log": ["日志", "4,000 行，还在不断增加，里面有要找的错误。"],
  "machine.files": ["文件", "左边是目录树，右边是选中的内容，还有正在上传的文件。"],
  "machine.offline": ["离线", "机器失联：已知什么、是多久以前的、接下来去哪儿。"],
  "machine.loading": ["加载中", "名字从地址里就知道了，其余还在路上。"],
  "machine.long-names": ["很长的名字", "手机上要占好几行的名字，还有很长的标签。"],
  "machine.not-found": ["找不到", "这台机器已经不在了。"],
  monitors: ["平常", "分组的列表，每一项带最近 30 天的状态和菜单。"],
  "monitors.first-use": ["第一次使用", "还没有监控项。"],
  "monitors.loading": ["加载中", "分组列表的第一次加载。"],
  "monitors.nested": [
    "归在所属服务下面",
    "每个服务自己就是一行，监控项排在它下面；有中断的先展开。",
  ],
  monitor: ["平常", "沿时间轴展开：90 天状态、带上限的响应时间、一次事件和一段变慢。"],
  "monitor.down": ["宕机", "出了什么问题排在最前面，曲线断在没有响应的那一刻。"],
  "monitor.new": ["第一次检查之前", "还没有任何数据，每一块都自己说明。"],
  "monitor.loading": ["加载中", "数字、状态条、图表和信息都占着位置。"],
  "monitor.failed": ["图表加载失败", "响应时间没加载出来，页面其余部分照样有用。"],
  alerts: ["平常", "要做决定的队列：一条条处理，列表始终在旁边。"],
  "alerts.open": ["打开一条", "测到了什么、从什么时候开始、试过什么，以及三种处理办法。"],
  "alerts.muting": ["静音一条", "对话框里的小表单：静音多久、为什么。"],
  "alerts.all-clear": ["没有告警", "空着是好事。"],
  "alerts.loading": ["加载中", "队列的第一次加载。"],
  "monitor-form": ["平常", "单独一页的长表单：分节、各种字段，少用的收了起来。"],
  "monitor-form.mistakes": ["填错了", "五处错误：顶上有汇总，点一下就到，每个字段旁也有说明。"],
  "monitor-form.filled": ["填好了", "每个字段都是长内容或中文，更多设置已展开，检查过一次。"],
  "monitor-form.sending": ["提交中", "按钮在忙，不会重复提交。"],
  "monitor-form.not-saved": ["服务器没接受", "错误写在按钮旁边，填过的内容一个字都没丢。"],
  runs: ["平常", "发到机器上的每个新版本，最新的在前；点开一行，就地看它怎么样了。"],
  "runs.open": [
    "展开一条",
    "失败的一次就在它那一行下面：为什么停、走到哪一步、最后的输出，以及去它自己的页面。",
  ],
  "run-form": [
    "平常",
    "新版本发给哪些机器：带勾选框的树，勾一个地区或分组就是勾里面的全部；没有上报的机器勾不了。",
  ],
  "run-form.mistakes": ["一台都没选", "没选机器就提交了：缺什么，写在树的上方。"],
  run: ["平常", "一次耗时的发布：进度、会有什么影响、每一步和实时输出。"],
  "run.failed": ["失败后停止", "先说为什么停、现在是什么状态，再给两条路。"],
  terminal: ["平常", "占满窗口的终端，是机器的一个标签页。"],
  "terminal.connecting": ["连接中", "屏幕已经在了，说明正在等什么。"],
  "terminal.lost": ["连接断开", "屏幕上的内容还能看，说明为什么断开，可以重连。"],
  "terminal.watching": ["旁观别人的终端", "另一个人的终端，大小和对方的窗口一致。"],
  "terminal.replay": [
    "会话回放",
    "同一块屏幕回放录像，标明是谁、在哪台机器上。从引到这里的那条命令开始，每条命令都标在进度条上，等待的时间缩短了。",
  ],
  vault: ["平常", "左边是文件夹，每个都能加星、有菜单；右边是列表，快到期的排在前面。"],
  "vault.item": ["一条密钥", "可以显示和复制，写着程序怎么读取、谁读过。"],
  "vault.empty-folder": ["空文件夹", "里面还什么都没有。"],
  "vault.first-use": ["第一次使用", "密钥库是做什么的，以及两种开始方式。"],
  "vault.locked": ["已锁定", "看密钥之前再要一次验证码，并说明原因。"],
  audit: ["平常", "18,402 条记录，能翻页、搜索，有两个筛选和时间范围。"],
  "audit.record": ["一条记录", "记录在抽屉里打开，用对比显示改了什么。"],
  "audit.file": [
    "改过的文件",
    "程序在一个长文件里改了什么，直接来自它提交的补丁：两处改动，以及中间隔了多少行。",
  ],
  "audit.no-match": ["没有匹配", "说明记录最早到哪天，并可以清除筛选。"],
  "audit.loading": ["加载中", "第一次加载。"],
  "audit.failed": ["加载失败", "说明为什么是空的，并可以重试。"],
  team: ["平常", "成员的角色和小组、还没接受的邀请，以及小组卡片。"],
  "team.inviting": ["邀请成员", "对话框里的表单，每个角色都有说明。"],
  "team.removing": ["移除前确认", "这个人会失去什么，什么会留下。"],
  "team.no-access": ["没有权限", "查看者打开了这个地址：谁能改权限，怎么申请。"],
  channels: ["平常", "接到其他服务的连接，每个一张卡片，其中一个已过期。"],
  "channels.editing": ["修改一个", "在抽屉里改设置，保存前可以先发一条测试。"],
  "channels.first-use": ["第一次使用", "什么都没接之前，先看看能接什么。"],
  "channels.loading": ["加载中", "卡片还在路上。"],
  settings: ["平常", "设置有自己的导航，标签在字段左边，最后是危险操作。"],
  "settings.changed": ["改了没保存", "底部的保存条说明改了哪些，一次全部保存。"],
  "settings.not-saved": ["保存失败", "地址被占用：字段旁有说明，保存条也说什么都没存。"],
  "settings.leaving": ["没保存就离开", "先问一句，默认是留下。"],
  "settings.deleting": ["删除工作区", "最重的一个问题：用数字说清会丢什么，还要输入名字。"],
  "settings.loading": ["加载中", "设置还没出来，导航已经能用。"],
  account: ["平常", "个人的即时设置、设备、令牌和两步验证。"],
  "account.second-factor": [
    "开启两步验证",
    "给手机扫的二维码、同样内容的文字，以及确认用的验证码。",
  ],
  "account.new-token": ["新令牌", "只显示一次，对话框不会误关。"],
  "account.unprotected": ["没有两步验证", "说明会有什么风险，从哪天起必须开启。"],
  areas: [
    "平常",
    "各人只用产品的一部分：分区在顶栏，侧栏只有当前分区的页面。这里是网点的扫描终端，有一台固定在最上面。",
  ],
  "areas.single-page": ["只有一页的分区", "概览没有侧栏，各个分区仍在原来的位置。"],
  "areas.none": ["不属于任何分区", "个人账号不属于谁的工作，没有分区被标记。"],
  "areas.crowded": [
    "放不下的分区",
    "又启用了六个分区：前几个和当前的留在栏里，其余的收进一个按钮。",
  ],
  "areas.first-use": ["第一次使用", "还没有手持终端：说明怎么配对。"],
  "areas.loading": ["加载中", "框架立刻就在，列表随后到。"],
  "sign-in": ["平常", "只问一件事，也可以用公司账号登录。"],
  "sign-in.refused": ["被拒绝", "不说是哪一项填错了，只说接下来怎么办。"],
  "sign-in.code": ["两步验证", "六位数字，手机不在身边也有办法。"],
  "sign-in.code-refused": ["验证码错误", "验证码不对，可以直接重新输入。"],
  setup: ["平常", "新工作区的第一个账号，边输入边显示密码强度。"],
  "setup.recovery-codes": ["恢复码", "只显示一次，勾选之后才能继续。"],
  join: ["平常", "一封邀请：谁邀请的、加入哪里，只补几项信息。"],
  "join.expired": ["已过期", "告诉你找谁再要一封。"],
  reset: ["平常", "输入邮箱，并说明接下来会发生什么。"],
  "reset.sent": ["链接已发送", "账号存不存在，说的都一样。"],
  "reset.new-password": ["新密码", "点开邮件里的链接后，设置新密码。"],
  "reset.too-weak": ["密码太弱", "规则事先说明，原因事后说明。"],
  verify: ["平常", "邮件链接的终点：完成了，接下来去哪儿。"],
  problem: ["平常", "框架还在，只是地址不对。"],
  "problem.no-access": ["没有权限", "什么不让看、谁能看、谁能改。"],
  "problem.failed": ["出错了", "页面没画出来：是谁的问题，以及一个可以报给别人的编号。"],
};

export interface ScreenName {
  readonly page: string;
  readonly state: string;
  readonly shows: string;
  /** Both, as a title. */
  readonly full: string;
}

/** What a screen is called in the language of the page. */
export function nameOfScreen(screen: Screen, language: string): ScreenName {
  const [state, shows] = screens[screen.id] ?? [];
  if (language !== "zh-CN" || !state || !shows) {
    const { page, state, shows, usual } = screen;
    return { page, state, shows, full: usual ? page : `${page}: ${state}` };
  }
  const page = pages[screen.id.split(".")[0] ?? ""] ?? screen.page;
  return { page, state, shows, full: screen.usual ? page : `${page}：${state}` };
}

export function useScreenName(): (screen: Screen) => ScreenName {
  const { language } = useLooks().place.view;
  return (screen) => nameOfScreen(screen, language);
}

/** The screen of the console with this name. */
export const screenOf = (id: string): Screen | undefined =>
  manifests[0]?.screens.find((one) => one.id === id);
