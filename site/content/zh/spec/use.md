<!-- English: d283060cb6 -->

# 在新项目中使用风格

本文写给执行这项工作的 Agent。<https://livery.openlinkos.com/llms.txt> 列出了全部风格，每套风格的简短页面给出两行命令，在项目根目录运行。命令随后保存在项目里，用 `node .livery/livery.mjs` 运行，下文简写为 `livery`。`livery --help` 会列出它的全部功能。

1. **把风格复制到项目里。** `livery use <style>` 会把文件夹复制到 `src/<style>`，写入 `.livery/lock.json`，在 `.claude/skills` 和 `.agents/skills` 里放入三个供 Agent 使用的技能，并列出需要安装的包，按列出的版本安装。风格的示例应用不进入项目的界面，放在 `.livery/cache` 里供查阅。先把副本原样提交，再做任何改动，以后可以凭这次提交区分哪些是项目的改动。
2. **阅读。** `RULES.md` 要通读，`style.json` 用来了解有哪些内容，`RATIONALE.md` 至少读“页面编排”和“操作方式”两节。`livery guide <recipe>` 会输出一个页面模板的属性、规则和示例应用里使用它的页面，`livery find "<需要的内容>"` 用来查找组件。示例应用先读入口文件，再为每个要用的模板读一个页面，从数据一直读到框架。
3. **引入一次 `style.css`**，位置在应用的入口。如果风格需要接入路由，方法写在 `RULES.md` 里，没有路由的项目该怎么写也在那里。
4. **为每个页面选择模板。** 列出应用的全部页面，写明各自采用哪个模板。没有合适的模板时用组件编排，并把原因写进第 8 步的说明。地址或对象不存在时，在框架里使用 `empty` 模板，并提供一个可以前往的链接。
5. **先完成框架**，再用真实数据完成一个列表和它的详情、表单。在 1440 和 390 像素宽度、浅色和深色下都看过之后，再做其余页面。
6. **区分风格没有规定的部分。** 文案、数据、地址和权限由项目决定。文案的语气参照设计依据。
7. **检查。** 运行 `livery check`，直到它以 0 结束。它会打开应用的页面进行测量，也会检查源码。然后逐项完成[检查项](checks.md)。
8. **看一下后来的 Agent 会读到什么。** `livery use` 已经把下面几行写进 `AGENTS.md` 的两个标记之间。项目还有其他要求时，写在标记的前面或后面：

   ```markdown
   The interface is built in the Livery style <Style> <version>, in src/<style>.
   - Before you change anything that is seen, use the skill `livery-build-ui`.
   - To give the project another style, use the skill `livery-switch-style`.
   - To judge how a page looks, use the skill `livery-review-ui`.
   - Find a component: `node .livery/livery.mjs find "<what you need>"`
   - When you are done: `node .livery/livery.mjs check`. It has to end with 0.
   ```

复制到项目里的风格归项目所有。项目有不同需要时可以修改，改在变量或组件上，所有页面就会一起变化。每处改动旁边都要用注释写明项目为什么需要它，以后更新或替换风格的人要看这些注释。
