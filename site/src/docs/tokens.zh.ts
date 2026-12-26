// What each token role is for, in Chinese. The words of the specification are in
// packages/spec/src/tokens.ts. A test looks whether a role is missing here.

const judged: Readonly<Record<string, string>> = {
  neutral: "没什么可判断的",
  info: "正在进行，或值得知道",
  success: "一切正常",
  warning: "该有人看一眼了",
  danger: "出了问题，或操作会造成破坏",
};

const uses: Readonly<Record<string, string>> = {
  "color.surface.page": "页面最底下的那一层。",
  "color.surface.panel": "页面里自成一块的部分：卡片、表格、图表、侧栏。",
  "color.surface.sunken": "比周围更低的部分：表头、代码、对话框底部。",
  "color.surface.overlay": "浮在页面上方打开的：菜单、弹出面板、对话框。",
  "color.surface.control": "输入框和普通按钮的底色。",
  "color.surface.inverse": "唯一深浅反过来的底色：工具提示。",
  "color.text.default": "标题、名称、数值，还有用户输入的内容。",
  "color.text.muted": "描述、信息的名目、文字旁边的图标。",
  "color.text.subtle": "提示、占位文字、时间、单位。",
  "color.text.disabled": "不可用控件上的文字。",
  "color.text.inverse": "反色底上的文字。",
  "color.border.hairline": "行与行之间、面板四周的线。一页只有这一种线色。",
  "color.border.control": "输入框、复选框、单选框的边。",
  "color.focus": "键盘焦点的外圈。",
  "color.hover": "指针停在上面时，行、选项、安静按钮的底色。",
  "color.selection": "选中的底色：行、选项、导航里的当前项、选中的文字。",
  "color.scrim": "对话框背后盖住页面的那一层。",
  "color.primary.fill": "主要操作。",
  "color.primary.on-fill": "主要操作上的文字和图标。",
  "color.accent.fill": "打开的、填上的：开关、勾选框、进度、当前标签的记号。",
  "color.accent.on-fill": "强调色上的勾和文字。",
  "color.accent.text": "链接，以及列表里的当前项。",
  "color.chart.grid": "图形背后的网格线。",
  "color.chart.axis": "坐标轴和图形上的文字。",
  "color.chart.track": "仪表和进度条里空着的部分。",
  "color.chart.band": "图形背后标出的一段时间或一个范围。",
  "color.chart.tooltip": "跟随指针的数值卡片的底色。",
  "color.chart.series.1": "第一组数据；只有一组时就是它。",
  "color.chart.series.other": "第七组及以后合在一起，比前六组安静。",
  "color.terminal.background": "终端的屏幕。",
  "color.terminal.foreground": "终端里没有指定颜色的文字。",
  "color.terminal.cursor": "光标。",
  "color.terminal.selection": "终端里选中文字的底色。",
  "font.sans": "人写的一切文字。",
  "font.mono": "机器写的：ID、版本、时间、命令、日志。",
  "font.terminal": "终端里的文字。每个人可以为它另选一种。",
  "text.caption": "帮助、提示、表头、一行里的第二句。",
  "text.body": "正文、单元格、输入框。",
  "text.label": "和正文一样大，更重：名称、标签、按钮。",
  "text.heading": "分节、卡片、对话框的标题。",
  "text.title": "页面标题，一页一个。",
  "text.figure": "一块里最要紧的那个数字。",
  "text.code": "机器写的内容，行内或成段。",
  "space.tight": "同一样东西的各部分之间：图标和文字、名称和第二行。",
  "space.close": "一起使用的东西之间：一排按钮。",
  "space.normal": "同一组的各项之间：表单的字段。",
  "space.wide": "组与组之间：卡片、面板、分栏。",
  "space.section": "页面的分节之间。",
  "space.control": "控件内部左右两端。",
  "space.panel": "面板、对话框内部，以及表格边缘的单元格。",
  "size.control": "按钮、输入框、标签页的高度。排在一行的都一样高。",
  "size.row": "表格、列表、菜单里一行的最低高度。",
  "size.icon": "文字旁边图标的宽和高。",
  "size.sidebar": "页面旁边导航的宽度。",
  "size.narrow": "页面、对话框、抽屉的最大宽度：一个问题、一张短表单、一段文字。",
  "size.regular": "页面、对话框、抽屉的最大宽度：两栏表单、一个对象的信息。",
  "size.wide": "页面、对话框、抽屉的最大宽度：表格或图表。",
  "radius.mark": "小东西：勾选框、标签、按键提示、菜单里的一项。",
  "radius.control": "按钮和输入框。",
  "radius.panel": "面板、菜单、对话框。",
  "stroke.hairline": "所有线和边的宽度。",
  "stroke.focus": "焦点外圈的宽度。",
  "stroke.focus-offset": "控件和焦点外圈之间的空隙。",
  "shadow.control": "让按钮和输入框落在底上，可以没有。",
  "shadow.overlay": "菜单、弹出面板、消息条。",
  "shadow.dialog": "对话框和抽屉。",
  "motion.fast": "状态变化：悬停、按下、勾选，以及大多数离开。",
  "motion.normal": "小东西出现：菜单、提示、一行、通知。",
  "motion.slow": "大东西进来：对话框、抽屉、消息、分节。",
  "motion.glide": "留下的东西换位置：排序后的行、选中的记号。",
  "motion.count": "数字、柱、线变到另一个值。",
  "motion.draw": "图表第一次画出来。",
  "motion.page": "一页离开，下一页进来。",
  "motion.notice": "新出现或刚成功的标记能看见多久。",
  "motion.pulse": "重复动作的一拍：实时、等待。再快就会闪。",
  "motion.stagger": "列表里每一项比前一项晚多久开始。",
  "motion.near": "小东西从多远的地方来：一行、菜单、通知。",
  "motion.far": "大东西从多远的地方来：页面、对话框、消息。",
  "motion.pressed": "小东西按下时缩到原来的多少。",
  "motion.small": "出现的东西从原来大小的多少开始放大。",
  "ease.enter": "进来的。",
  "ease.exit": "离开的。",
  "ease.move": "留下来，但换了位置、大小或颜色的。",
  "ease.spring": "可以稍微过头再回来的：勾、滑块、消息、徽标。",
};

const terminal: Readonly<Record<string, string>> = {
  black: "黑",
  red: "红",
  green: "绿",
  yellow: "黄",
  blue: "蓝",
  magenta: "品红",
  cyan: "青",
  white: "白",
};

export function roleInChinese(role: string): string | undefined {
  const [, , name = "", part] = role.split(".");
  if (role.startsWith("color.status.")) {
    const that = judged[name];
    switch (part) {
      case "text":
        return `文字和图标，表示${that}。`;
      case "soft":
        return `徽标、通知或一行的浅底色，表示${that}。`;
      case "fill":
        return `圆点、柱或刻度，表示${that}。`;
      default:
        return "这种底色上的文字和图标。";
    }
  }
  if (/^color\.chart\.series\.[2-6]$/.test(role)) {
    return `第 ${part} 组数据。顺序固定，第七组起用 other。`;
  }
  const [, bright, colour = ""] = /^color\.terminal\.(bright-)?(\w+)$/.exec(role) ?? [];
  if (terminal[colour]) return `终端的${bright ? "亮" : ""}${terminal[colour]}色。`;
  return uses[role];
}

/** What a role is never used for, by the English words of the specification. */
const nevers: Readonly<Record<string, string>> = {
  "A control or a menu.": "控件或菜单。",
  "Something that floats above the page.": "浮在页面上方的东西。",
  "Something that can be pressed.": "可以按的东西。",
  "A part of the page.": "页面的一部分。",
  "A panel.": "面板。",
  "Dark mode. That is another set of values, not another role.":
    "深色模式。那是另一组值，不是另一个角色。",
  "A line that only adds detail.": "只补充细节的一行字。",
  "Disabled controls.": "不可用的控件。",
  "Anything a person has to read to go on.": "用户必须读了才能继续的内容。",
  "Anything that can be used.": "任何可以使用的东西。",
  "Words on a fill. Every fill has its own `on-fill`.":
    "填充色上的文字。每种填充色都有自己的 `on-fill`。",
  "The edge of a field, or the only sign that something can be pressed.":
    "字段的边缘，或表明某样东西可以按的唯一标志。",
  "Dividing content.": "分隔内容。",
  "Hover, selection, errors.": "悬停、选中、错误。",
  "Something that stays when the pointer leaves.": "指针离开后仍然保留的东西。",
  "A status.": "状态。",
  "Making something look disabled.": "让东西看起来不可用。",
  "Anything that is not an action.": "任何不是操作的东西。",
  "Anything on another ground.": "其他底色上的任何东西。",
  "A status, or large areas.": "状态，或大面积的区域。",
  "Emphasis in a sentence.": "句子里的强调。",
  "Words that only want attention.": "只想引起注意的文字。",
  "The ground of a page, or decoration.": "页面的底色，或装饰。",
  "The ground of longer text.": "较长文字的底色。",
  "A line that means something, such as a limit.": "有含义的线，如上限。",
  "The marks.": "图形本身。",
  "A value.": "数值。",
  "A series.": "系列。",
  "The tooltip of a control.": "控件的工具提示。",
  "A status. A chart that shows a status uses the status fills.":
    "状态。显示状态的图表用状态的填充色。",
  "A status, or a rank.": "状态，或排名。",
  "A series with an entry of its own in the legend.": "在图例里有自己条目的系列。",
  "Code on a page. That is the sunken surface.": "页面上的代码。那是下沉表面。",
  "Anything outside a terminal.": "终端以外的任何东西。",
  "Anything else.": "其他任何东西。",
  "Marked text elsewhere.": "别处选中的文字。",
  "IDs and numbers that are compared digit by digit.": "需要逐位比较的 ID 和数字。",
  "Decoration.": "装饰。",
  "Running text.": "正文。",
  "Titles.": "标题。",
  "Whole sentences.": "整句话。",
  "The title of the page.": "页面的标题。",
  "Words.": "文字。",
  "Emphasis.": "强调。",
  "Inside a control or a panel.": "控件或面板内部。",
  "Between things.": "东西之间。",
  "Height of a row in a list.": "列表里一行的高度。",
  "Height of a control.": "控件的高度。",
  "Pictures.": "图片。",
  "The side part of a page. That has a share of the width.": "页面的侧边部分。它按比例占宽度。",
  "The width of a single control.": "单个控件的宽度。",
  "Something larger. What lies inside has a smaller radius than what is around it.":
    "更大的东西。里面的圆角比外面的小。",
  "The focus ring.": "焦点环。",
  "An edge.": "边缘。",
  "Space between things.": "东西之间的空间。",
  "Panels: nothing that is part of the page floats.": "面板：属于页面的东西都不浮起。",
  "A delay before a person can go on.": "用户能继续之前的等待。",
  "Anything that a person waits for. The last entry begins after 400 ms at most.":
    "用户在等的任何东西。最后一个条目最迟 400 ms 后开始。",
  "Room between things that stand still.": "静止的东西之间的空间。",
  "Something as wide as a page. It would move under the finger.":
    "和页面一样宽的东西。它会在手指下移动。",
  "Text that is being read.": "正在阅读的文字。",
  "Going past its place. That is what `ease.spring` is for.":
    "越过终点。那是 `ease.spring` 的用途。",
  "A fade, a figure or a chart: they would show a value that never was.":
    "淡入淡出、数值或图表：它们会显示出从未有过的值。",
};

export const neverInChinese = (never: string): string | undefined => nevers[never];
