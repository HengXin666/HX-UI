import type { DocEntry, Values } from "../types";

const usage = (v: Values) => {
  const size = Number(v.fontSize) !== 13 ? ` fontSize={${v.fontSize}}` : "";
  const keys = v.keyBar ? " keyBar" : "";
  if (v.form === "single") {
    return `import "@xterm/xterm/css/xterm.css";\nimport * as React from "react";\nimport { Terminal, type TerminalExit, type TerminalHandle } from "@/components/ui/terminal";\n\nexport function HostShell({ pty }: { pty: Pty }) {\n  const term = React.useRef<TerminalHandle>(null);\n  const [exit, setExit] = React.useState<TerminalExit | null>(null);\n  React.useEffect(() => pty.onOutput((bytes) => term.current?.write(bytes)), [pty]);\n  React.useEffect(() => pty.onExit((code) => setExit({ code })), [pty]);\n  return (\n    <Terminal\n      ref={term}${size}${keys}\n      onData={(d) => pty.send(d)}\n      onResize={({ cols, rows }) => pty.resize(cols, rows)}\n      exit={exit}\n      onRestart={() => pty.restart()}\n    />\n  );\n}\n`;
  }
  const unavailable = v.form === "unavailable" ? `\n      unavailable={host.pty ? null : { title: "这台主机没有开启终端", description: "在主机探针的配置里打开 PTY 后重新连接。" }}` : "";
  return `import "@xterm/xterm/css/xterm.css";\nimport { Terminal } from "@/components/ui/terminal";\nimport { TerminalDrawer } from "@/components/ui/terminal-drawer";\n\nexport function SessionTerminal({ open, setOpen, sessions, current, setCurrent, openSession, closeSession }: Props) {\n  return (\n    <TerminalDrawer\n      open={open}\n      onOpenChange={setOpen}\n      tabs={sessions.map((s, i) => ({ id: s.id, title: \`终端 \${i + 1}\`, exited: s.exited }))}\n      value={current}\n      onValueChange={setCurrent}\n      onAdd={openSession}\n      onCloseTab={closeSession}\n      defaultHeight={Number(localStorage.getItem("term-h")) || 280}\n      onHeightChange={(h) => localStorage.setItem("term-h", String(h))}${unavailable}\n      renderTab={(tab, active) => {\n        const s = sessions.find((x) => x.id === tab.id)!;\n        return <Terminal active={active} autoFocus${size}${keys} onData={s.send} onResize={s.resize} ref={s.attach} exit={s.exit} onRestart={s.restart} />;\n      }}\n    />\n  );\n}\n`;
};

export const terminal: DocEntry = {
  slug: "terminal",
  name: "Terminal",
  en: "Terminal",
  title: "终端",
  section: "ui",
  group: "编辑器",
  description:
    "基于 xterm.js 的终端视图与多标签底部抽屉, 不绑定传输层: 键入经 onData 交给你的 pty, 输出用 write 写回。容器变化自动重算行列 (onResize), 配色与字体取 HX-UI 令牌, 亮暗与皮肤切换就地换色; 进程退出显示退出码与 \"重开\"。抽屉上沿拖动改高度, 收起与切走的标签都保留回滚缓冲; 手机上占满宽度, 软键盘弹出时抬到键盘上方, 底部有 Esc / Tab / Ctrl / 方向键快捷键条。xterm 是可选依赖: npm i @xterm/xterm @xterm/addon-fit, 并引 @xterm/xterm/css/xterm.css。",
  file: "src/components/ui/terminal.tsx",
  importFrom: "@/components/ui/terminal",
  demo: () => import("./terminal.demo"),
  source: () => import("@/components/ui/terminal.tsx?raw").then((m) => m.default),
  stageHeight: 580,
  defaults: { form: "drawer", fontSize: 13, keyBar: false },
  componentDefaults: { fontSize: 13, keyBar: false },
  presets: [
    { label: "会话底部抽屉", values: { form: "drawer" } },
    { label: "单个终端", values: { form: "single" } },
    { label: "主机没开终端", values: { form: "unavailable" } },
    { label: "手机快捷键条", values: { form: "single", keyBar: true } },
  ],
  demoOnly: ["form"],
  controls: [
    {
      type: "select",
      key: "form",
      label: "形态",
      options: [
        { value: "drawer", label: "多标签抽屉" },
        { value: "single", label: "单个终端" },
        { value: "unavailable", label: "不可用" },
      ],
    },
    { type: "number", key: "fontSize", label: "字号", min: 11, max: 18, step: 1, unit: "px" },
    { type: "toggle", key: "keyBar", label: "快捷键条 (触屏默认显示)" },
  ],
  usage,
  props: [
    { name: "ref", type: "TerminalHandle", description: "write(string | Uint8Array) 写入输出 (xterm 加载完之前先排队), input(data) 当作键入, clear(), reset(), focus(), fit(), selection(), size()。" },
    { name: "onData / onBinary", type: "(data: string) => void", description: "键入的数据 (含粘贴与快捷键条), 原样发给 pty。" },
    { name: "onResize", type: "({ cols, rows }) => void", description: "容器尺寸变化 (ResizeObserver) 后重算的行列, 首次挂上也会调一次; 藏起来时不算, 再显示时补算。" },
    { name: "onReady", type: "() => void", description: "xterm 加载并挂上之后。" },
    { name: "fontSize / lineHeight", type: "number", default: "13 / 1.2", description: "字号 px 与行高倍数, 改了就地生效; 字体跟随 --font-mono。" },
    { name: "scrollback / cursorBlink", type: "number / boolean", default: "5000 / true", description: "回滚行数, 光标闪烁。" },
    { name: "active", type: "boolean", default: "true", description: "多标签里当前是否显示; 变回 true 时补 fit, 带 autoFocus 时抢焦点。" },
    { name: "exit / onRestart", type: "{ code?: number | null; reason?: string } | null / () => void", description: "进程已退出: 底部显示退出码 (非 0 标红), 不再接受键入; 给了 onRestart 出 \"重开\"。" },
    { name: "keyBar", type: 'boolean | "auto"', default: '"auto"', description: "Esc / Tab / Ctrl (作用于下一个键) / ^C / 方向键; auto 只在触屏显示。按下不抢焦点, 软键盘不收起; 全屏程序里方向键自动用应用光标模式。" },
    { name: "配色", type: "CSS 变量", description: "背景 --background, 前景与光标 --foreground, 选区 --brand, 红绿黄蓝 --destructive / --success / --warning / --info, 品红青 --chart-4 / --chart-2; 每一项都可用 --terminal-<键> 覆盖 (如 --terminal-background, --terminal-bright-red)。" },
    { name: "键盘", type: "", description: "Tab 进入终端直接打字; 连按两次 Esc 或 Ctrl+Shift+方向键离开 (第二次 Esc 不发给程序), 焦点停在外框, 再 Tab 往后走, Enter 回到终端。" },
    { name: "TerminalDrawer: open / onOpenChange", type: "boolean / (open) => void", description: "收起只是藏起来, 不卸载; 第一次打开前不挂载。" },
    { name: "tabs / value / onValueChange", type: "{ id, title, exited? }[] / string / (id) => void", description: "标签 (role=tablist, 左右方向键切换, Delete 关闭); 隐藏的标签一直挂着, xterm 实例与回滚都在。value 不在 tabs 里时落到最后一个。" },
    { name: "onAdd / onCloseTab", type: "() => void / (id) => void", description: "给了才出 \"新终端\" 与每个标签的关闭按钮; 没有标签时空态里也有 \"新终端\"。" },
    { name: "renderTab", type: "(tab, active) => ReactNode", description: "每个标签的内容, 一般是 <Terminal active={active} />。active 已算上抽屉是否打开。" },
    { name: "height / defaultHeight / onHeightChange", type: "number / number / (h) => void", default: "280", description: "上沿拖动 (或聚焦后方向键, Shift 大步) 改高度, 松手时回调一次, 拿去持久化。" },
    { name: "minHeight / maxHeight", type: "number", default: "160 / 640", description: "高度上下限; 上限另外不超过可见视口的 85%。" },
    { name: "mobileHeight", type: "number", default: "0.5", description: "窄屏 (< 768px) 且没给 height 时, 占可见视口高度的比例。" },
    { name: "unavailable", type: "{ title, description?, action? } | null", description: "不可用 (例如主机没开 PTY) 时用 Empty 显示说明, 已有标签保留不卸载。" },
    { name: "actions", type: "ReactNode", description: "标签栏右侧、收起按钮之前的额外按钮。TerminalTabs 是不带抽屉外壳的同一套标签, 可以直接嵌在页面里。" },
  ],
};
