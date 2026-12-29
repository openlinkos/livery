<!-- English: c8fc2c5ec2 -->

# Ledger：给 Agent 的规则

修改任何看得见的内容之前先阅读本文。理由写在[设计依据](RATIONALE.md)里，每个组件所在的文件见 `style.json`。

## 识别特征

每个对象的名称和状态旁边都有一排高度相同的条，每根条代表最近的一段时间。

## 接入

```tsx
import "./ledger/style.css";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { Toasts } from "./ledger/components/toast";
import { restoreMode } from "./ledger/lib/mode";
import { connect } from "./ledger/lib/navigation";

restoreMode();
connect({ href, go, current, order: [["/"], ["/experiments", "/samples"], ["/flights", "/weather"]] });
```

`href` 生成链接地址，`current` 返回当前地址和查询参数。`go` 通过项目的路由切换地址。它可以在返回之前完成重新渲染，也可以返回一个 Promise，React Router 和 TanStack Router 的 `router.navigate` 就是这样。`order` 按框架里的顺序列出页面，每项功能一组，页面从哪一侧进入由它决定。如果路由自带页面切换动画，传入 `movesItself: true`，Ledger 就不再添加动画。

应用外层包上 `<CSPProvider disableStyleElements>` 和 `<Toasts label="消息" closeLabel="关闭">`。应用内的跳转一律使用 Ledger 的 `Link` 和 `navigate`。带协议的地址（例如 `https://…`）和设置了 `target` 的链接由浏览器处理。

屏幕上的每个词，以及屏幕阅读器读出的每个词，都由项目提供，Ledger 自己没有任何文字。在 `<html>` 上设置 `lang`，用户切换语言时一起更新：名称的排序、数字的写法和词与词之间的标点都由它决定。`DateField` 的 `locale` 从 `react-day-picker/locale` 取得。

没有路由的项目，用下面这段代码就够了：

```tsx
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const listeners = new Set<() => void>();
const current = () => location.pathname + location.search;
const draw = () => flushSync(() => listeners.forEach((one) => one()));
const go = (to: string) => {
  history.pushState(null, "", to);
  draw();
};
/** 用于地址里的搜索和筛选：返回时不会逐个字母后退。 */
export const replace = (to: string) => {
  history.replaceState(null, "", to);
  draw();
};
addEventListener("popstate", draw);
connect({ href: (to) => to, go, current, order });
/** 当前地址，供地址变化时需要重新渲染的组件使用。 */
export const useAddress = () =>
  useSyncExternalStore((one) => {
    listeners.add(one);
    return () => listeners.delete(one);
  }, current);
```

`Frame` 为全局搜索（`search`）和当前登录的用户（`account`）留有位置。应用没有的部分可以省略。一项功能的页面超过六个左右时，把菜单分成几段：在每段的第一个页面上用 `part` 写明这一段的名称。从其他地方进入的功能，例如账号里的几个页面，设置 `unlisted`：它不出现在顶部栏里，菜单照常显示。

有两件事由项目负责。一是按 `⌘K` 或 `Ctrl K` 时打开 `CommandPalette`，因为只有项目知道里面有什么；如果由服务器搜索，用 `onType` 取得输入的内容。二是保存每个列表最后的地址，这样从详情返回时，列表的搜索和排序都还在。

字体要在绘制第一个页面之前加载，否则文字会先以字宽相同的系统字体显示，然后变一次样子。使用 Vite 时，在 `index.html` 里加上这一行即可：

```html
<link rel="preload" href="/src/ledger/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin>
```

图标来自 `lucide-react`。

Ledger 可以在内容安全策略 `style-src 'self'` 下运行。数字滚动用的库会向自身写入样式，把它的哈希加进 `style-src`，浏览器就不会报告：`'sha256-HR6/MuuYfB8aijiNP5MPm3YOR8WqVmL7UkE3Q8OslTs='`，对应 `number-flow` 0.6.2。

## 规则

### 页面

1. 每个页面必须用 `recipes/` 里的模板编排，没有合适的模板时用组件编排。*自行布局会破坏所有页面共用的左边缘。*
2. 主要操作必须通过 `ListPage` 的 `action` 传入，它会放在标题后面。一个页面不得有多个主要操作。*位置始终相同，不用找就知道在哪里。*
3. 搜索和筛选必须放在同一行的末尾，所有筛选条件从一个按钮打开。
4. 页面不得有副标题，也不得有解释页面的句子。

   ```tsx
   // 错误
   <ListPage title="Experiments"><p>View and manage your experiments.</p>
   // 正确
   <ListPage title="Experiments" action={…} counts={…}>
   ```
5. 对象有状态、通常超过十行的列表必须有计数，并且每个计数都必须能筛选列表。不能筛选的数字属于指标，应该放在其他页面。对象可能有的每种状态都要传入，包括现在没有对象的状态，它的计数是零。最多放八个计数。状态更多时，选出最需要处理的八种，全部状态在筛选里提供。需要处理的状态不到八种时，才把剩下的合并成一个计数，例如“已结束”。某种状态的对象合计，例如总重量，写在计数的 `sum` 里。
6. 列表必须先显示异常的对象，再显示需要留意的，最后是其余的。
7. 对象必须通过 `Frame` 的 `object` 属性打开，并有自己的地址。列表在下层保持挂载。把列表最后的地址传给 `back`，返回时搜索和筛选都还在。还要传入 `beside`，地址按列表的顺序排列，由 `inOrder` 给出。
8. 详情必须以一个说明现状的面板开头：先是心跳条，再是最多六个指标。其他问题的面板放在后面。
9. 最多十二个左右字段的表单必须使用 `FormDialog`，显示在列表或详情上方。更长的表单按设置页编排。一个 `Field` 只放一个控件。两个控件回答同一个问题时，例如开始时间和结束时间，每个控件必须有自己的名称，读屏软件会读它，而不读字段的名称：`TextField` 和 `PasswordField` 用 `aria-label`，`Select`、`RadioGroup` 和 `SegmentedControl` 用 `label`。一组复选框放在 `FormGroup` 里，不放在 `Field` 里。必须填写的 `Field` 要设置 `required`，它的值是空着提交时显示的提示：`required="请填写名称。"`。这样控件会对读屏软件标明必填，`DateField` 和 `FileField` 是按钮，不能标明。字段空着时，`FormDialog`、`Dialog`、`SettingsPage` 和 `SignInPage` 都不会提交。在对话框和登录页里，只在控件上写 `required` 拦不住提交，因为那里的表单不使用浏览器自带的检查。换成 Ledger 时，原来必填的字段都要这样写。`error` 用来说明填错了什么。
10. 概览不得重复已有单独页面的列表。`ShortList` 或 `Ranking` 只显示前几项时，用 `rest` 放一个通向该页面的链接，或者一个在原位显示其余各项的按钮。如果一项只需要一步就能处理，而且可以撤销，它可以带一个 `action`，形式是图标按钮。*其他决定都在能看到对象详情的地方作出。*

### 列表

11. 状态必须紧跟在名称后面，放在 `Name` 里，不得单独设一列。

    ```tsx
    // 错误
    { key: "state", label: "State", cell: (one) => <State tone="success" label="Running" /> }
    // 正确
    <Name name={one.name} state={<State tone={tone} label={word} dot={tone === "success"} />} />
    ```
12. `dot` 只能用于完全正常的状态，其他状态都要显示文字。
13. 心跳条的每根条必须代表相同的时长，例如一小时或一周，最后一根代表现在。不得用高度表示数量，数量请用 `BarChart`。人员、地址这类没有时间过程的对象不使用心跳条。列较窄时各条会靠近，仍然放不下时才省略最早的几根。放下 48 根条至少需要 143 像素。列标题写明了条数，例如“最近 26 周”，而这一列可能更窄时，要设置 `whole`。
14. 对象有详情时，名称必须是链接。同时给表格传入 `open`，这样整行都可以点击。没有详情的对象，例如在对话框里修改的规则，两处都改用 `onOpen`。这时名称是按钮，键盘也能到达。名称不得截断，页面也不得把它缩短，一行放不下时会换行。
15. 数字必须右对齐（`align: "end"`）并带单位，列标题已经写明单位时除外。
16. `Table` 从第三列开始，每列必须声明从多宽开始显示（`from`）。手机上显示所有的列，不受 `from` 影响。没有写 `phone` 的列排在名称下面的第二行。`phone: "beside"` 把它放在第一行的末尾。自己绘制的图形设置 `phone: "line"`，单独占一行，宽度与整行相同。`phone: "hide"` 去掉这一列，只有这一行打开的页面上或展开的内容里能看到这个值时才可以使用。
17. 行操作必须是图标按钮，最多两个。更多的放进 `Menu`，触发按钮写成 `<IconButton edged label="More actions" icon={Ellipsis} />`。

35. 对象可以批量操作的列表，必须在 `ListPage` 里使用 `chosen` 和 `BulkBar`，手机上也一样。
36. 总是经过同样步骤的对象，例如订单或理赔，必须在详情里用 `Steps` 展示全部步骤，包括还没到的。已完成的步骤写明日期（`time`）。

### 颜色和变量

18. 颜色、字号、字重、圆角、阴影和时长必须来自 `values/values.css`。

    ```css
    /* 错误 */  .note { color: #6b7280; font-size: 13px; }
    /* 正确 */  .note { color: var(--text-3); font-size: var(--size-note); }
    ```
19. 红色只能用于现在的异常和内容即将丢失时的确认。
20. 色相必须表示状态、类型或人员。每类对象的色相统一写在项目的一个文件里，并避开红色（10 到 40），因为红色表示异常。
21. 主要操作必须使用墨色。蓝色用于链接、选中项和焦点。
22. 每个页面都必须在浅色和深色下查看。项目自己的颜色要用 `light-dark()` 写明两个值。

### 动画和行为

23. 应用内的跳转必须使用 `navigate` 或 `Link`，页面才会从正确的方向进入。
24. 自己增加的动画必须说明内容从哪里来或发生了什么变化，使用已有的时长和曲线，并在 `prefers-reduced-motion` 时停用。
25. 可以撤销的操作必须立即执行，并在提示里提供撤销。无法撤销的操作必须用 `Confirm` 确认，写明对象名称，并在按钮上重复这个动作。
26. 加载中的列表必须显示 `Loading`，计数保持在原位（`value: null`）。加载失败必须显示 `Failed`，不得显示空列表。

### 文案

27. 按钮必须是动词，页面没有说明对象时加上对象。标题必须是名称。
28. 缺少的数值必须显示为短横线。零就是零。表格里的短横线要加上 `ledger-none` 类：手机上没有列标题，加上后它不会单独占一行。

### 文档、代码和展示

31. 超过几段的文字必须用 `Prose` 放在 `DocumentPage` 里，不得放进列表或详情。
32. 代码、命令和程序输出必须使用 `CodeBlock`，名称写文件路径或说明内容。读者需要在别处使用时加上 `CopyCode`。代码里的词用 `CodeWord` 标记，不使用色相。
33. 页面里展示另一个运行中的页面时必须使用 `Stage`。切换控件必须放在上方或旁边，不得放在下方。*展示框的尺寸不变，点击时控件不会移动。*
34. `Gallery` 里的图片必须展示同一内容的同一部分，并提供浅色和深色。*这样才能看出选择时要比较的差异。*

### 修改 Ledger

29. 每个页面都需要的改动，必须改在变量、组件或页面模板上，不得从页面里覆盖 Ledger 的类。
30. 项目新增的类名不得以 `ledger-` 开头，这个前缀用来识别属于风格的内容。

## 避免

- 在页面上放卡片，在面板里嵌套面板
- 每个标题前都放图标，顶部栏放图标
- 用带底色的徽章表示状态
- 渐变、发光、彩色阴影、只有一侧有边线的面板
- 一排四个不能点击的大数字
- 插图、emoji、人物照片
- 小于 12 像素的文字，字距很宽的全大写字母
- 重复已有文字的提示
- 第二个主要按钮，或彩色的主要按钮
- “保存成功！”“哎呀”“欢迎回来”“管理你的……”

## 完成之前

1. `livery check` 没有发现问题。
2. 每个页面都在 1440 和 390 像素、浅色和深色下看过。
3. 完成设计依据第 1 节的前三项任务，其中一次只用键盘。
4. 把每个列表的截图模糊处理，仍能看出的应该是标题、主要操作和异常。
