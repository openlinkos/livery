<!-- English: 03af870ae3 -->

# 在新项目中使用风格

你要开始一个新项目，或者项目已经有数据和业务逻辑、还没有界面，希望按某套风格搭建页面。这项工作由 Agent 完成。本文说明你需要对它说什么，项目里会多出哪些文件，以及哪些事由你决定。

## 对 Agent 说的话

在项目里打开 Agent，告诉它风格页面的地址：

> 用 https://livery.openlinkos.com/ledger.md 搭建这个项目的界面。

风格决定页面的外观和操作方式，但不知道你的页面做什么用。如果项目里还没有说明，请先写进 `AGENTS.md`：谁使用这个应用，他们来做什么，最常做的写在最前面。

页面里有两行命令，由 Agent 运行，需要 Node 22。官方风格使用 React 编写。项目使用其他框架时，Agent 会参照源码和规则重新实现各个部分，工作量更大。

## 项目里会多出的文件

| 路径 | 内容 |
| --- | --- |
| `src/<style>` | 风格的副本，包括规则、变量、组件和页面模板，归项目所有 |
| `.livery` | `livery` 命令，以及记录风格名称和版本的文件 |
| `.claude/skills` 和 `.agents/skills` | 三个技能：搭建界面、更换风格、评价页面的外观 |
| `AGENTS.md` | 下面这几行。以后的每个 Agent 都会读到，哪怕你只请它做一处小改动 |

```markdown
The interface is built in the Livery style <Style> <version>, in src/<style>.
- Before you change anything that is seen, use the skill `livery-build-ui`.
- To give the project another style, use the skill `livery-switch-style`.
- To judge how a page looks, use the skill `livery-review-ui`.
- Find a component: `node .livery/livery.mjs find "<what you need>"`
- When you are done: `node .livery/livery.mjs check`. It has to end with 0.
```

具体步骤写在 [`livery-build-ui`](../skills/livery-build-ui/SKILL.md) 里，每条命令的作用见[命令说明](../cli/README.md)。

## 由你决定的事

- **文案、数据、地址和权限。** 风格不包含这些内容。文案的语气可以参照它的设计依据。
- **项目需要而风格没有的功能。** Agent 会修改副本里的变量或组件，所有页面随之变化，并在旁边写明项目为什么需要。`livery changes` 会列出这些改动。
- **什么时候升级到新版本。** 有新版本时，`livery check` 和换风格用的几条命令会先提示。`livery update` 引入新版本，同时保留项目的改动。

## 完成标准

`livery check` 以 0 结束。它会打开能到达的每个页面，从手机宽度测量到桌面宽度，浅色和深色都测，因此项目里要安装 Playwright。[检查项](checks.md)列出了它测量的内容。

`livery look` 会把你的页面与风格示例的页面并排放在一起，Agent 对照截图回答命令提出的问题。这些截图保存在 `.livery/out`，请自己也看一遍。
