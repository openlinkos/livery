<!-- English: 3ea6004ce3 -->

# Docket：给 Agent 的规则

修改任何看得见的内容之前先阅读本文。理由写在[设计依据](RATIONALE.md)里，每个组件所在的文件见 `style.json`。事项指等待处理的一件事，例如一份订单、一份理赔或一台机器。

## 识别特征

内容按状态分组，每组有一块状态块，写着放大的状态名称和数量。打开一件事项时，状态块展开到整个页面宽度，成为这件事项的页头。

## 接入

```tsx
import "./docket/style.css";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { Toasts } from "./docket/components/toast";
import { restoreMode } from "./docket/lib/mode";
import { connect } from "./docket/lib/route";

restoreMode();
connect({ href, go, current, order: [["/"], ["/claims", "/letters"], ["/people"]] });
```

`href` 生成链接地址，`current` 返回当前地址和查询参数。`go` 通过项目的路由切换地址。它可以在返回之前完成重新渲染，也可以返回一个 Promise，React Router 和 TanStack Router 的 `router.navigate` 就是这样。`order` 按框架里的顺序列出页面，每项功能一组，页面从哪一侧进入由它决定。浏览器后退或前进时，调用同一文件里的 `travel(from, to, change)`。如果路由自带页面切换动画，传入 `movesItself: true`，Docket 就只移动焦点。

应用外层包上 `<CSPProvider disableStyleElements>` 和 `<Toasts label="消息" closeLabel="关闭">`。应用内的跳转一律使用 Docket 的 `Link` 和 `navigate`。带协议的地址（例如 `https://…`）和设置了 `target` 的链接由浏览器处理。

屏幕上的每个词，以及屏幕阅读器读出的每个词，都由项目提供，Docket 自己没有任何文字。在 `<html>` 上设置 `lang`，用户切换语言时一起更新：名称的排序、数字的写法和词与词之间的标点都由它决定。`DateField` 的 `locale` 从 `react-day-picker/locale` 取得。

没有路由的项目，用下面这段代码就够了：

```tsx
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const listeners = new Set<() => void>();
const current = () => location.pathname + location.search;
const draw = () => flushSync(() => listeners.forEach((one) => one()));
const go = (to: string) => {
  // 前往其他页面或事项时从顶部开始，筛选时窗口位置不变。
  if (to.split("?")[0] !== location.pathname) scrollTo(0, 0);
  history.pushState(null, "", to);
  draw();
};
/** 用于地址里的搜索和筛选：返回时不会逐个字母后退。 */
export const replace = (to: string) => {
  history.replaceState(null, "", to);
  draw();
};
let last = current();
listeners.add(() => {
  last = current();
});
addEventListener("popstate", () => travel(last, current(), draw));
connect({ href: (to) => to, go, current, order });
/** 当前地址，供地址变化时需要重新渲染的组件使用。 */
export const useAddress = () =>
  useSyncExternalStore((one) => {
    listeners.add(one);
    return () => listeners.delete(one);
  }, current);
```

`Frame` 为全局搜索（`search`）和当前登录的用户（`account`）留有位置，应用没有的部分可以省略。从其他地方进入的功能，例如账号里的几个页面，设置 `unlisted`：它不出现在左侧列里，页面名称照常放在页头。底部栏属于框架，页面没有内容要放进去时也会保留。

有两件事由项目负责。一是按 `⌘K` 或 `Ctrl K` 时打开 `CommandPalette`，因为只有项目知道里面有什么；如果由服务器搜索，用 `onType` 取得输入的内容。二是保存每个列表最后的地址，这样从详情返回时，列表的搜索和排序都还在。

字体要在绘制第一个页面之前加载，否则文字会先以字宽相同的系统字体显示，然后变一次样子。使用 Vite 时，在 `index.html` 里加上这一行即可：

```html
<link rel="preload" href="/src/docket/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
```

图标来自 `@phosphor-icons/react`。直接传入图标组件（`icon={FlaskIcon}`），Docket 会把它画成实心。

Docket 可以在内容安全策略 `style-src 'self'` 下运行。

## 规则

### 页面

1. 每个页面必须用 `recipes/` 里的模板编排，没有合适的模板时在 `SinglePage` 里使用 `Planes`。*自行布局会在色块之间露出底色。*
2. 作用于整个页面的操作必须放在底部栏，通过模板的 `answers`、`find`、`filters` 和 `turn` 传入。主要操作必须是 `answers` 的最后一项，并且只能有一个。在手机上，事项的底部栏能放下前往下一件的入口、菜单、一个按钮和一个约二十个字母的主要操作，其他操作放进菜单。四个以上的按钮并排时，手机上会在主要操作上方多出一行，页面相应少一行的高度。*它在每个页面都位于窗口的同一个位置，不用找就能点到。*

   ```tsx
   // 错误
   <ListPage title="Claims"><Button kind="main">Add claim</Button>…
   // 正确
   <ListPage title="Claims" answers={<Button kind="main" to="/claims/new">Add claim</Button>}>
   ```
3. 相接的色块必须使用不同的色调：相邻的色块依次使用 `ground="case"`、`"evidence"` 和 `"evidence-2"`，每行的 `span` 合计为 12。色块之间不得有外边距、空隙、线条或阴影。
4. 有几类事项在等待时，首页必须使用 `DeskPage`，直接打开最紧急的一件，底部栏显示这件事项的操作。
5. 对象必须在列表旁边打开：给 `ListPage` 传入打开的事项（`open`）和 `queue`。不得用 `Dialog` 查看对象。*下一件事项就在列表里，所以列表要一直可见。*
6. 详情必须以状态块开头，包含状态名称、开始的时间、对象名称、一句说明和最多五项属性。下面的各部分从作决定的依据开始，到仅供了解的内容结束。
7. `MatterPage` 必须有 `Turn`，它的 `order` 由 `inOrder` 根据与列表相同的行和分组生成。*这样，下一件事项就是列表里的下一行。作出决定后事项移到另一组时，下一件仍然是原来排在它下面的那件。*
8. 表单必须使用 `FormPage`。填写名称的字段使用带 `matter` 的 `TextField`，其他字段放在 `Band` 里。报告这类没有名称的内容，表单里不设 `name`。表单没有 `Turn`。一个 `Field` 只放一个控件。两个控件回答同一个问题时，例如开始时间和结束时间，每个控件必须有自己的名称，读屏软件会读它，而不读字段的名称：`TextField` 和 `PasswordField` 用 `aria-label`，`Select`、`RadioGroup` 和 `SegmentedControl` 用 `label`。一组复选框放在 `Band` 里，不放在 `Field` 里。必须填写的 `Field` 要设置 `required`，它的值是空着提交时显示的提示：`required="请填写名称。"`。这样控件会对读屏软件标明必填，`DateField` 和 `FileField` 是按钮，不能标明。字段空着时，`FormPage`、`Dialog`、`SettingsPage` 和 `SignInPage` 都不会提交。只在控件上写 `required` 拦不住提交，因为这些表单不使用浏览器自带的检查。换成 Docket 时，原来必填的字段都要这样写。`error` 用来说明填错了什么。
9. 页面不得有副标题，也不得有解释页面的句子。
10. 一项功能不得超过四个页面。页面名称并排放在页头，因此每个名称只用一两个短词。

### 列表

11. 对象有状态的列表必须按状态分组，最需要处理的组排在最前面。没有状态的列表见第 38 条。对象可能有的每种状态都要传入，包括现在没有对象的状态，`List` 会把它显示为数量是零的横条。最多分八组。状态更多时，把处理方式相同的合并成一组，例如不需要处理的都归入“已结束”，并在名称下面写明具体状态。不能打开的对象既不设 `to` 也不设 `onOpen`，只供阅读。在对话框里修改、没有地址的对象，在 `List` 和它的 `RowName` 上都设置 `onOpen`。这时名称是按钮，键盘也能到达。
12. 不得单独设一列显示状态，状态块已经写明。按列排序必须在组内进行，`List` 就是这样做的。一组对象的合计，例如总重量，写在这一组的 `sum` 里。*跨组排序时，每一行都需要自己的状态块，数量和合计也就没有了。*

    ```tsx
    // 错误
    { key: "state", label: "State", cell: (one) => <State tone="danger">Late</State> }
    // 正确
    <List groups={[{ key: "late", label: "Late", tone: "danger" }, …]} groupOf={(one) => one.state} …>
    ```
13. 组名必须是一两个短词。它用窄字形写在宽 176 像素的状态块上，大约能放下 18 个字母。
14. 每行最多有一个图形（`Silhouette` 或 `Meter`）和一个放大的数字（`Large`），数字放在最后一列。*第二个放大的数字会让第一个不再突出。*
15. `List` 从第三列开始，每列必须声明从多宽开始显示（`from`）。手机上显示所有的列，不受 `from` 影响。没有写 `phone` 的列在名称下面单独占一行，行首是列名。`phone: "end"` 把它放在第一行的末尾，最多一列使用。`phone: "under"` 用于图形和不需要列名的文字。`phone: "no"` 去掉这一列，只有这一行打开的页面上能看到这个值时才可以使用。如果列表的行不能打开，任何一列都不得使用 `"no"`。

    ```tsx
    // 错误：监控的页面上没有写负责人，手机上就没有地方能看到
    { key: "owner", label: "Owner", from: "medium", phone: "no", cell: (one) => one.owner }
    // 正确
    { key: "owner", label: "Owner", from: "medium", cell: (one) => one.owner }
    ```
16. `Silhouette` 必须用于表示一段时间是否正常。表示数量请用 `BarChart`。每一列要有 `words`，例如“11 月 13 日 10:30：没有读数”。它在鼠标指向或手指点按时才显示，因此重要的内容也要写进 `label`。

    每一列代表相同的时长，可以是一小时、一天或一周。画按周的历史时，每周一列：正常的一周用 `share: 1`；不正常的一周再加上对应状态的 `tone`；本来就没有安排的一周用 `share: 0.12` 和 `neutral`。每周的数量用 `BarChart` 表示，`bars` 里每周一根柱，`moment` 写出是哪一周。

### 颜色和变量

17. 颜色、字号、字重、字宽、圆角和时长必须来自 `values/`。

    ```css
    /* 错误 */  .note { color: #5d7372; font-size: 13px; }
    /* 正确 */  .note { color: var(--text-2); font-size: var(--size-note); }
    ```
18. 状态必须是写有名称的整块底色：`Slab`、`State`、`Callout`，或组件的 `tone`。文字、图标和线条不得使用状态的颜色。

    ```tsx
    // 错误
    <span style={{ color: "var(--stop)" }}>Late</span>
    // 正确
    <State tone="danger">Late</State>
    ```
19. 色块上的内容必须使用 `--text`、`--text-2`、`--press` 和“色块上的内容”这一组里的其他变量，不得使用 `--on-state` 或自己的颜色。自己增加的深色色块或状态色块要设置 `data-plane="frame"`、`"over"` 或 `"state"`，状态用 `data-tone` 写明。*这样，同一个组件放在任何色块上都能看清。*
20. `--act` 只能用于主要操作。标记、图表、画面和选中项都不使用它。
21. 类型和人员不得使用色相。类型用文字旁边的图标表示，人员用字母表示。在列表里，图标是 `RowName` 的 `mark`，类型的名称写在它的 `label` 里。*这样屏幕阅读器能读出类型，指向图标时也会显示。*
22. 重要的内容必须更大，只加粗不够。使用 `values/values.css` 里的字号，从 `--size-number` 开始，同时使用 `--weight-large` 和 `--width-large`。
23. 每个页面都必须在浅色和深色下查看。项目自己的颜色要用 `light-dark()` 写明两个值。

### 动画和行为

24. 应用内的跳转必须使用 `navigate`、`Link` 或带 `to` 的 `Button`，色块才会从正确的方向横穿页面，焦点也会一起移动。
25. 自己增加的动画必须是色块的动画（横穿、从边缘展开、推出），或内容从边缘后面升起。使用已有的时长和曲线，并在 `prefers-reduced-motion` 时停用。不使用回弹、旋转和原地淡入淡出。
26. 可以撤销的操作必须立即执行，并在消息里提供撤销。无法撤销的操作必须用 `Confirm` 确认，写明对象名称，并在按钮上重复这个动作。
27. 加载中的列表必须显示 `Loading`。加载失败必须显示 `Failed`，不得显示空列表。`Plane` 没有内容时，用 `none` 写一句说明。需要解释原因或提供操作时，在里面放 `Empty`，它的大小与这一部分相称。

### 文案

28. 事项的说明必须写发生了什么，知道开始时间时一并写明：“06:12 起断电”。不得重复状态名称，例如“逾期”的底色上写“应于 10 天前归还”。
29. 按钮必须是动词，页面没有说明对象时加上对象。标题必须是名称。
30. 缺少的数值必须显示为短横线。零就是零。

### 形状和图标

31. 可以点击或填写的控件两端必须是圆形，其他内容都不得有圆角。*凭形状就能看出哪里可以点击。*
32. 带文字的按钮不得有图标。框架和菜单里的图标必须带文字。

### 有步骤的事项、对行的操作和没有状态的列表

35. 总是经过同样步骤的对象，例如订单或理赔，必须在详情里用 `Steps` 展示全部步骤，包括还没到的。已完成的步骤写明日期（`at`）。把对象推进到下一步的按钮，要写明那一步的名称。
36. 在列表里能对对象执行的操作，必须放在 `BulkBar` 里，通过 `ListPage` 的 `bulk` 传入。行上不得有自己的按钮。*勾选一次、点击一次就能完成，一行和十行一样，桌面和手机也一样。*
37. 名称不得截断，页面也不得把它缩短。`List`、`Queue`、`Lines` 和 `Person` 会让名称换行。`Lines` 的各列放不下时，它会自己把数值排到名称下面。需要用链接指向其中一行时，例如日志里的一条记录，由页面用 `unfolded` 和 `onUnfold` 控制展开哪几行。
38. 没有状态的列表必须按人们查找时最先想到的那个问题分组，色调使用 `neutral`：人员按所在地点，样品按种类，信件按日期。选一个有两到八种答案的问题。找不到这样的问题时，只用一组，组名就是这类对象的名称。

### 修改 Docket

33. 每个页面都需要的改动，必须改在变量、组件或页面模板上，不得从页面里覆盖 Docket 的类。
34. 项目新增的类名不得以 `docket-` 开头，这个前缀用来识别属于风格的内容。

## 避免

- 卡片、边框、分隔线、阴影、各部分之间的间隙、铺在另一种底色上的页面
- 彩色圆点、彩色文字、一侧的彩色边线
- 圆角色块、圆角图片、圆形头像
- 线性图标、标题前的图标、带文字的按钮里的图标
- 页面上出现第二处黄绿色
- 应该放大的地方只加粗
- 渐变、发光、半透明、插图、emoji
- 一排不能点击的数字方框
- 字距很宽的全大写字母
- “保存成功！”“哎呀”“欢迎回来”“管理你的……”

## 完成之前

1. `livery check` 没有发现问题。
2. 每个页面都在 1440 和 390 像素、浅色和深色下看过。色块之间没有露出底色，相接的两块没有使用同一种色调。
3. 连续打开并处理三件事项，其中一次只用键盘。
4. 从两米外看每个页面的截图，或把截图缩小到四分之一：当前事项的名称、状态和主要操作仍然能看清。
