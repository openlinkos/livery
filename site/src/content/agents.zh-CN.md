# 给 Agent

**软件包还没有发布。** `npm install @openlinkos/livery` 现在什么都找不到。首次发布之前，Livery 只能在[它自己的仓库](https://github.com/openlinkos/livery)里使用。下面写的是现在在仓库里怎么用，以及发布之后在项目里怎么用。

## 先读这一段

页面只说每样东西是什么，从不说它长什么样。如果你正要在页面里写颜色、尺寸、间距或 class，先停下来：你想表达的意思要么已经有对应的词，要么是缺了一个组件。

```tsx
<Button intent="danger">删除机器</Button>
```

```tsx wrong
<button className="bg-red-600 rounded-md h-9 px-4">删除机器</button>
```

这个网站的每一页都能直接当文本读，不需要浏览器：在地址后面加 `.md`，中文再加 `?language=zh-CN`。

| 你要做的事 | 读这篇 |
| --- | --- |
| 了解通用的词、命名和图标 | [`/spec/conventions.md`](../../../docs/spec/conventions.md) |
| 给页面布局 | [`/spec/layout.md`](../../../docs/spec/layout.md) |
| 判断什么场景用什么组件 | [`/spec/patterns.md`](../../../docs/spec/patterns.md) |
| 从做好的页面改起 | `/pages/console/<screen>.md`，例如 `/pages/console/machines.md`，里面是整页的代码。全部页面见 [`/pages/console.md`](../../../pages/README.md) |
| 使用某个组件 | `/components/<name>.md`，例如 [`/components/button.md`](../../../docs/components/button.md) |
| 迁移已有自己 CSS 的产品 | [`/spec/moving-a-product.md`](../../../docs/spec/moving-a-product.md) |
| 写一套风格 | [`/spec/style-package.md`](../../../docs/spec/style-package.md) |

同样的文档也在 `@openlinkos/livery-spec` 包的 `docs/` 里，版本和项目安装的一致。在项目里工作时读包里的，不要读网站上的。

## 安装（发布之后）

这几个包现在都还不在 npm 上。发布之后的命令是：

```sh
npx @openlinkos/livery-cli init --style <name>
```

它认识用 React 19 和 Vite 的项目：装好软件包，写好下面这个文件并包在产品的最外层，把现有的 CSS 移进单独的一层，再把写页面的规则写进 `AGENTS.md`。加上 `--dry-run`，它只列出每一处改动，什么都不动。其他项目要自己动手：

```sh
npm install @openlinkos/livery @openlinkos/livery-style-<name>
npm install --save-dev @openlinkos/livery-cli
```

项目里只有一个文件知道用的是哪套风格，其他文件都不从风格包里导入。

```tsx template
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-<name>/style.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "@openlinkos/livery-style-<name>";

export function Appearance({ children }) {
  return <LiveryProvider style={style} mode="system">{children}</LiveryProvider>;
}
```

换风格时，运行 `npx livery switch <name>`。它改这个文件和 `package.json` 里的名字，页面一行都不动。

## 写页面

1. 从相近的页面开始改。[控制台](../../../pages/README.md)里有完整的页面，包括空、加载中和失败的状态。在页面地址后面加 `.md`，看到的就是它的代码。
2. 动手写之前，先问该用哪个组件。回答里有属性、例子和不该做的事，token 大约是组件页面的五分之一。
3. 只用组件：不写 `className`，不写 `style`，不用 `<div>` 撑间距。布局用 `Page`、`Section`、`Stack`、`Inline`、`Grid` 和 `Split`。
4. 每种状态都要有：还没有内容、没有找到、加载中、失败、数据过期。
5. 对页面所在的目录运行检查。它会找出把页面和某套风格绑死的写法，有问题时退出码是 1。
6. 给页面截图。命令会指出哪里的文字被截断、哪里的内容叠在了一起。

在项目里，等软件包发布到 npm 之后：

```sh
npx livery find delete a machine and ask first
npx livery check src/pages
npx livery shot
```

在仓库里，今天就能用，先运行 `pnpm build:packages`：

```sh
node packages/cli/bin/livery.js find delete a machine and ask first
node packages/cli/bin/livery.js check pages/src
```

如果现有的词表达不了，不要在页面里绕过去，直接说清楚缺的是哪个词或哪个组件。
