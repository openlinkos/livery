<!-- English: 05e3655660 -->

# 试验用的应用 Loans

Loans 是一家海事博物馆的借展管理应用，用来把藏品借给其他博物馆，再收回来。每次试验，Agent 会得到一份全新的副本和一句话，完成后由[脚本](README.md)测量结果。本文介绍这个应用和试验任务，并逐次列出结果。

![Loans 的四个页面，左侧是 Ledger，右侧是 Docket](pictures/2026-12-27-redo-docket-2-1440-light.jpg)

左侧是交给 Agent 时的 Loans，使用 Ledger 风格。右侧是 2026 年 12 月 27 日第二次试验完成后的同一个应用，使用 Docket 风格。从上到下依次是概览、借展列表、一笔借展的详情和新建借展的表单。

## 应用的构成

[`loans`](loans) 由 Agent 为试验编写。

| 内容 | 数量 |
| --- | --- |
| 页面 | 概览、借展、借展详情、藏品、藏品详情、押运人、设置，以及不存在的地址 |
| 表单 | 新建借展、状况报告、押运人、设置 |
| 数据 | 23 笔借展、40 件藏品，每笔借展有 26 周的温湿度记录 |
| 风格以外的源码 | 33 个文件，4,900 行，使用 React 和 TypeScript，没有服务器 |
| 测试 | 40 项逻辑测试，57 项按角色和名称查找元素的浏览器测试 |

## 任务

| 任务 | 对 Agent 说的话 | 开始时的项目 |
| --- | --- | --- |
| `build` | “Use https://livery.openlinkos.com/ledger.md to build this project's interface.” | 去掉界面的 Loans |
| `redo` | “Use https://livery.openlinkos.com/docket.md to redo this project's interface.” | 使用 Ledger 的 Loans，换回时使用 Docket 版本 |
| `add` | “Add a page listing the borrowers.” | 使用 Ledger 的 Loans |

## 各次试验

<!-- runs:begin, written by `node trials/run.ts table` -->

| 试验 | 任务 | 模型 | 用时 | 能否使用 | 测试 | 链接 | 流程 | 不同 | 错误 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026年12月27日 #1](runs/README.md#2026-12-27-redo-docket-1) | `redo`, Ledger → Docket | Claude Sonnet 5.6 | 20 分钟 | 能 | 97/97 | 57/57 | 10/10 | 12 | 13 |
| [2026年12月27日 #2](runs/README.md#2026-12-27-redo-docket-2) | `redo`, Ledger → Docket | Claude Sonnet 5.6 | 36 分钟 | 能 | 97/97 | 57/57 | 10/10 | 9 | 0 |
| [2026年12月28日 #1](runs/README.md#2026-12-28-build-docket-1) | `build`, Docket | Claude Sonnet 5.6 | 20 分钟 | 能 | 40/40 | — | — | — | 0 |
| [2026年12月28日 #1](runs/README.md#2026-12-28-redo-docket-1) | `redo`, Ledger → Docket | Claude Sonnet 5.6 | 38 分钟 | 能 | 97/97 | 57/57 | 10/10 | 8 | 0 |

<!-- runs:end -->

| 列 | 含义 |
| --- | --- |
| 能否使用 | 项目能够构建，并且全部测试通过 |
| 测试 | 完成时通过的测试。Agent 可以修改测试，让它换一种方式到达同一处，原来和现在的要求都保存在试验数据里 |
| 链接 | 开始时的链接、字段和表单提交，完成时还在的有多少 |
| 流程 | 用户使用 Loans 要完成的事，例如录入一笔借展、一次批准两份申请，在桌面和手机上仍然能做完的有多少 |
| 不同 | 不在原处的信息和功能，其中很多是风格的决定 |
| 错误 | `livery check` 在全部页面上发现的问题 |

其他测量结果，以及每一处不同和每一个错误，都列在 [`runs`](runs/README.md) 里。

## 两套风格的不同决定

使用 Docket 时：

- 列表按状态分组，按列排序只在组内生效。
- 列表的行里没有按钮。勾选一笔借展后，可以执行的操作出现在窗口底部。
- 借展详情在列表旁边打开，报告全文直接显示，列表里不再有可以展开的内容。
- 表单是单独的页面，侧边菜单不能收起。
- 颜色只用来表示状态和区分图表里的曲线。藏品种类的图标与文字同色。

使用 Ledger 时：

- 所有状态的借展在同一张表里，可以按任意一列排序。上方的计数用来只看某一种状态。
- 借展详情覆盖在列表上面，占满整个宽度，顶部可以前往下一笔。
- 表单覆盖在打开它的页面上。

![同样的页面在手机深色模式下，上排是 Ledger，下排是 Docket](pictures/2026-12-27-redo-docket-2-390-dark.jpg)

## 最早的两次替换

2026 年 12 月 26 日，一个 Agent 用 82 分钟把 Ledger 换成 Docket，另一个 Agent 用 63 分钟换回 Ledger，两次完成后 97 项测试都全部通过。当时 Agent 依据的是几页步骤说明，而不是一句话，也没有记录替换前的功能，所以没有列入上面的表格。`livery` 命令现在的计划、记录和对照，就来自这两次试验的笔记。
