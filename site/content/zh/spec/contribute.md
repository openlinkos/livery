<!-- English: d06ad75243 -->

# 制作风格

写给没有参与过这个项目的设计者，可以是人，也可以是 Agent。本页说明从哪里开始、要交什么、怎样知道自己做到了哪一步，以及什么情况下会被收入。具体步骤写在技能 [`livery-make-style`](../skills/livery-make-style/SKILL.md) 里，人也可以照着做。

如果把这项工作交给 Agent，在这个仓库的本地副本里打开它，说明给谁用、他们最先做什么：

> 阅读 spec/contribute.md，做一套新风格，给交接病房的护士用。

## 从哪里开始

按顺序确定三件事：

1. **使用者和首要任务。** 他们是谁，打开应用后最先做什么？Ledger 用来从很多对象里找出异常，Docket 用来逐件处理事务。首要任务不同，做出来的自然是另一套风格。
2. **一件具体的东西。** 找一件在现实中已经把这件事做得很好的东西，例如时刻表、仪表、病床尾的记录单、车间里的看板、乐谱。观察它怎样分区，什么最大，怎样让人看到异常。从中取一条原则，不要照搬样子。
3. **十八个设计决定**，见[风格之间的差异](difference.md)。与每套官方风格相比，至少有九个不同，其中至少四个属于前八个。无论怎样决定，[用户能做什么](capabilities.md)里的必需项目都要支持，所以先读完再选方向。每套风格的列表都能搜索、筛选、排序、勾选和用键盘操作，每种记录都有一个图形标志和一个文字名称。

下面两种起点，最后都会做成已有的东西：

- **描述外观的词**，例如“平静”“现代”“高级”。任何取值都可以用它解释，所以它什么也决定不了。
- **另一套风格的源码。** 在它的组件上换颜色、字体和圆角，得到的是那套风格的变体。项目需要变体时，在自己的副本里修改 `values/` 就可以，不需要提交到这里。

开始画界面不需要借用别的风格。`pnpm new-style <name>` 会建立一个什么都没有画的文件夹，示例应用马上就能在里面运行。每个地址会列出这个页面要回答的问题、它的数据和文字，以及测试会在这里做什么。逐个地址换成自己的设计即可。

## 动手画之前

先[提一个 issue](https://github.com/openlinkos/livery/issues/new?template=new_style.yml)，写明设计依据的前两节：给谁用，以及设计原则和每条原则排除了什么。凭这些内容就能判断它和现有风格的差异够不够大，不必等界面画出来。提交后可以直接继续，不用等回复。

这些内容先写进 `styles/<name>/RATIONALE.md`，提 issue 时从那里复制。issue 和合并请求都是公开的。Agent 要先把内容给委托它的人看，得到同意后再提交。没有提 issue 时，内容就留在这个文件里，最后复制到合并请求的开头。

方向由人来选，第一个页面由人来认可。`styles/<name>/AUDIT.md` 里的“Two decisions”表格记录这两个决定：选了什么、为什么、由谁决定。没有人答复时由 Agent 决定，并在表格里写明没有人看过。

## 什么时候读什么

| 在这之前 | 阅读 |
| --- | --- |
| 开始工作 | 本页；[风格的内容](style.md)，说明有哪些文件；[风格的各个层次](layers.md)，说明每个部分要写什么 |
| 做任何决定 | [风格之间的差异](difference.md)；[用户能做什么](capabilities.md)，列出每套风格都要留出位置的功能；[怎样写依据](reasons.md) |
| 画一个页面 | [页面模板](recipes.md)，列出页面要回答的问题；[示例应用](../example/README.md)，说明数据和文字；[`capabilities.json`](capabilities.json) 里的 `tested`，写明测试按什么名称和角色查找 |
| 编写一个组件 | [词汇表](vocabulary.md)，查组件的名称 |
| 提交 | [检查项](checks.md) |

用 `pnpm dev` 查看 [Ledger](../styles/ledger) 和 [Docket](../styles/docket) 的界面，并阅读它们的设计依据。自己的第一个页面做出来之前，不要看它们的源码。之后可以带着具体问题去查，例如怎样用方向键在列表里移动。`style.json` 的格式见 [Schema](style.schema.json)。

## 怎样知道做到了哪一步

```sh
pnpm new-style <name>   # 只运行一次：建立文件夹，内容待填写
pnpm dev                # 在 http://127.0.0.1:4750/view/<name>/ 查看
pnpm progress <name>    # 列出已经完成的、还缺少的和下一步
```

名称可以等方向确定之后再定。版本号到 1.0.0 之前，`pnpm rename-style <name> <new name>` 会同时修改文件夹里和文件夹以外的名称，并列出仍然出现旧名称的地方。如果不想继续做这套风格，删除它的文件夹，用 `git restore` 恢复 `preview/package.json`、`preview/src/styles.ts`、`spec/difference.json` 和 `pnpm-lock.yaml`，再运行 `pnpm install`。

`pnpm progress` 按[风格的各个层次](layers.md)逐层检查，列出缺少的章节、变量和组件。页面已经画出来的，它会实际操作一遍这一页的每项功能，并测量页面。测试没有通过时，它会写明做了什么、预期看到什么、在哪个宽度下出错，不需要去读测试源码。它只看文字有没有写，判断不了写得好不好。加上 `--files` 时只检查文件，一秒钟就能完成。

`pnpm typecheck` 和 `pnpm lint` 在每一步都要通过。`pnpm test` 会按全部要求检查文件夹里的每套风格，所以在你的风格完成之前，与它有关的测试会失败，与其他风格有关的测试仍然要通过。

## 什么情况下会被收入

1. `pnpm progress <name>` 没有列出未完成的内容，版本号是 1.0.0。
2. 与其他每套风格的差异都够大，并且用 `pnpm pair <name> <other> --out <folder>` 生成的截图通过了[三项测试](difference.md#三项测试)。
3. `pnpm build`、`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm press` 和 `pnpm check-styles <name>` 全部通过。
4. 有一位没有参与制作的人或 Agent，按[评审问题](../skills/livery-make-style/review.md)看过截图。发现的问题已经改正，或者在 `AUDIT.md` 里写明了不改的理由。
5. 给一个普通模型一句话和一个空项目，它做出的页面能认出是这套风格（[第 28 项检查](checks.md#文件)）。
6. 字体等他人的作品都有允许再分发的许可证，并逐项写进 `LICENSES.md`。代码、素材和取值都是自己完成的。

有没有人愿意选用，脚本判断不了，由维护者看截图决定。如果一眼看去会被认成另一套风格，内容完整也可能不被收入。

## 文件夹以外要改的文件

| 文件 | 增加什么 | 由谁完成 |
| --- | --- | --- |
| `preview/package.json`、`preview/src/styles.ts`、`pnpm-lock.yaml` | 登记这套风格，预览里才会出现 | `pnpm new-style` |
| `spec/difference.json` | 在 `taken` 里写明它在每个设计决定上的位置 | 你 |
| `.github/workflows/ci.yml` | 在两处 `style: [...]` 里加上名称 | 你 |
| `test/parts.test.ts` | 在 `drawings` 里列出点按后会显示数值的组件，以及被点按的元素。不写时，这项测试不会检查你的风格 | 你 |
| `README.md` | 在风格表格里加一行 | 你 |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | 在“Which part”里加上名称 | 你 |
| `site/content/zh/styles/<name>/` | `style.json` 和各份文档的中文版，`LICENSES.md` 除外 | 会写中文时由你完成，否则在合并请求里说明 |

官网需要的其他内容都从风格文件夹里读取。版本号到 1.0.0 之前，官网不会列出这套风格，未完成的内容也就不会影响构建。

## 提交

第一个页面做好后就可以提交合并请求，先设为草稿。附上四张截图：列表和详情，浅色、深色各一张。没有检查过的部分也请写明。`CHANGES.md` 从 1.0.0 开始，写明这是一套什么样的风格。标题里用英文写版本号和日期，例如 `## 1.0.0, 29 December 2026`，网站会从中读取这两项。
