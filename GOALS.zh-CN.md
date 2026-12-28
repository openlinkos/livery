# 目标

[English](GOALS.md)

## 项目定位

你的产品由 Agent 编写。看到喜欢的界面时，把它的网址交给 Agent，Agent 就用背后的整套设计系统搭出你的界面。以后想换，再说一句，整个产品会按另一套风格重新编排，换完后再逐项核对，原来能做的事是否还能做。

Livery 是 Agent UI Infra，即 Agent 原生界面基础设施，由公开的风格规范、按规范制作的官方风格和供 Agent 使用的工具组成。一套风格就是放在一个文件夹里的完整设计系统。

## 适用对象

用 Agent 编写产品的个人和小团队，首先是 OpenLinkOS 自己的项目。

## 目标

| 目标 | 含义 |
| --- | --- |
| **G1. 一眼想要** | 仓库里的每套风格都是成熟、完整的设计系统。每个设计决定都从它的使用者推导而来，推导过程写得出来 |
| **G2. 用得上** | 一般的模型只凭一句话，就能用一套风格搭出界面 |
| **G3. 换得掉** | 整个产品可以换成另一套风格。页面按新风格重新编排，换完后核对原来能做的事。风格更新以后，产品也能跟上新版本 |
| **G4. 做得出** | 擅长设计的 AI 或人按照公开的规范制作一套风格，前三个目标对它同样成立 |
| **G5. 自己在用** | OpenLinkOS 的产品运行在 Livery 上 |

## 不做的事

- 不兼容 shadcn，也不兼容其他现有协议。
- 不做只更换颜色、字体和圆角的变体，也不做主题生成器。
- 不承诺更换风格时页面代码保持不变。
- Livery 自己不调用模型，Agent 由使用者自备。
- 不用机器给风格的美观程度打分。

## 1.0 版本

下面三条都成为事实时，发布 1.0 版本。

1. OpenLinkOS 自己的产品日常运行在 Livery 的风格上，并且真的换过一次风格。
2. 除了管理后台，其他类型的产品也有风格可用，并且至少有一套风格由别人制作。
3. 有一个 OpenLinkOS 以外的团队按照 README，在自己的产品里用上了 Livery。

## 目标冲突时的取舍

排在前面的优先。

1. 界面好看。
2. 更换风格时不丢失内容和功能。
3. 一般的模型能够完成。
4. 各套风格之间有真正的差异。
5. 规范保持精简。
6. 增加新功能。

## 各部分的参照

| 部分 | 参照 |
| --- | --- |
| 更换风格和换后的核对 | 没有可以照着做的项目，依靠自己的产品和[试验](trials/README.md)推进 |
| 风格的入口和分发 | [shadcn/ui](https://ui.shadcn.com)。沿用它的思路，不沿用它的协议 |
| 一套风格的完整度 | Carbon 的[组件指南](https://carbondesignsystem.com/components/overview/components/)和[图表指南](https://carbondesignsystem.com/data-visualization/getting-started/)，Primer 按操作编写的[场景模式](https://primer.style/product/scenario-patterns/)，Polaris 的[页面模板](https://shopify.dev/docs/api/app-home/latest/patterns)，Material [说明设计推导过程的写法](https://m3.material.io/styles/color/system/how-the-system-works) |
| 制作风格的起点 | 从一件具体的东西画起。只更换颜色和字体的风格不收录 |
| 项目的推进方式 | [Beacon](https://github.com/openlinkos/beacon) 公开目标，并按顺序列出还没有完成的工作。Livery 的这份清单在 [AGENTS.md](AGENTS.md#what-is-left-in-order) |
