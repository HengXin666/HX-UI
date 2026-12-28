import type { DocEntry } from "../types";

export const fileIcon: DocEntry = {
  slug: "file-icon",
  name: "FileIcon",
  title: "文件图标",
  section: "ui",
  group: "展示",
  description:
    "按文件名或目录名给出带色图标，像 VS Code 的文件图标主题，但字形是 HX-UI 自己画的：16 网格，1.25 描边，圆角端点，主体浅色填充 + 同色描边；编程语言是右上角切掉一角的「HX 方块」，其余每种文件一个能认出来的形状（Markdown 的 M↓ 框、JSON 的花括号、Git 的分支、Docker 的货箱、技能的六边形闪电……）。目录分开 / 合上两态，常见目录（src、docs、tests、.github、node_modules、assets）和 Agent 作用域目录（skills、memory、wiki、rules、.claude）各有颜色和徽记。颜色全部走 --hx-file-icon-<色相>，默认取光谱和状态令牌并向前景色混一点，亮色下更深、暗色下更亮。纯函数 fileIconOf(name, { folder, kind }) 在 file-icon-model 里，服务端也能用。",
  file: "src/components/ui/file-icon.tsx",
  importFrom: "@/components/ui/file-icon",
  demo: () => import("./file-icon.demo"),
  source: () => import("@/components/ui/file-icon.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 760,
  defaults: { view: "all", size: 16, theme: "both" },
  componentDefaults: { size: 16 },
  demoOnly: ["view", "theme"],
  presets: [
    { label: "全部图标 + 文件树", values: { view: "all", size: 16 } },
    { label: "图标网格 24px", values: { view: "grid", size: 24 } },
    { label: "作用域文件树", values: { view: "tree", size: 16 } },
  ],
  controls: [
    { type: "select", key: "view", label: "演示", options: [{ value: "all", label: "网格 + 文件树" }, { value: "grid", label: "图标网格" }, { value: "tree", label: "文件树" }] },
    { type: "select", key: "size", label: "尺寸", options: [{ value: "16", label: "16" }, { value: "20", label: "20" }, { value: "24", label: "24" }] },
    { type: "select", key: "theme", label: "主题", options: [{ value: "both", label: "亮 + 暗并排" }, { value: "page", label: "跟随页面" }] },
  ],
  usage: (v) => `import { FileIcon } from "@/components/ui/file-icon";
import { fileIconOf } from "@/components/ui/file-icon-model"; // 纯函数, 无 "use client"

// 文件: 按名字认 (路径也行, 取最后一段)
<FileIcon name="src/App.tsx"${Number(v.size) !== 16 ? ` size={${Number(v.size)}}` : ""} />
<FileIcon name="SKILL.md" />           // 技能
<FileIcon name="intro.md" kind="wiki" /> // 名字认不出来时用 kind 指定

// 目录: 合上 / 展开; 给 Tree 当行图标
const node = {
  id: "skills",
  label: "skills",
  icon: <FileIcon name="skills" folder />,
  iconExpanded: <FileIcon name="skills" folder open />,
};

fileIconOf(".env.local"); // { folder: false, kind: "env", hue: "yellow", label: "环境变量" }
`,
  props: [
    { name: "name", type: "string", description: "文件名、目录名或路径（取最后一段，大小写不敏感）。认得特殊文件名（SKILL.md、MEMORY.md、AGENTS.md、CLAUDE.md、package.json、README*、LICENSE*、Dockerfile、.env*、.gitignore、各种锁文件）和 60 多种扩展名，认不出时是普通文件。" },
    { name: "folder / open", type: "boolean", default: "false", description: "当目录画；open 时画展开的目录。目录名认得 skills、memory、wiki、rules / context、.claude、src、docs、tests、.github、node_modules、assets / images 等。" },
    { name: "kind", type: "string", description: "直接指定种类，优先于名字：文件用 skill、memory、wiki、context（rules 也行）或任一文件种类（ts、json、image……）；目录用 skills、memory、wiki、context、claude、src、docs、test、github、node_modules、assets。不认识时退回按名字判断。" },
    { name: "size", type: "number", default: "16", description: "边长 px。字形按 16 网格画，16 / 20 / 24 都清楚。" },
    { name: "title", type: "string", description: "可访问名（role=img + <title>）；不给时 aria-hidden，只做装饰，旁边的文件名就是名字。" },
    { name: "...svg props", type: "ComponentProps<\"svg\">", description: "className、style 等透传；style 里可以就地覆盖 --hx-file-icon-* 变量。" },
    { name: "fileIconOf(name, { folder?, kind? })", type: "FileIconSpec", description: "纯函数（file-icon-model，无 \"use client\"）：返回 { folder, kind, hue, accent?, label }。另有 fileKindOf、folderKindOf、FILE_KINDS、FOLDER_KINDS、FILE_ICON_COLORS。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 作用域文件页 (HX-AIOA#2267) 的文件树要按类型给每行一个带色图标, 技能, 记忆, wiki, 规则和它们的目录要一眼分得出。lucide 只有单色线框的通用文件图标, 拼出来就是一排同色的纸片; 套 Seti / Material / vscode-icons 是别人的产品外观, 也带进第三方授权。所以自己画一套: 一套字形, 一张名字到种类的表, 颜色全走令牌和主题变量。",
    issue: 218,
    promote: "名字表里没有业务字段, 第二个仓库 (网盘, 代码浏览) 要用时删掉 biz 晋升通用, 回到 UI 组件「展示」",
    themeVars: [
      { name: "--hx-file-icon-blue", default: "color-mix(in oklab, var(--spectrum-6) 90%, var(--foreground))", description: "色相 blue: TypeScript, C, Docker, README, src/" },
      { name: "--hx-file-icon-sky", default: "color-mix(in oklab, var(--spectrum-5) 78%, var(--foreground))", description: "色相 sky: Markdown, TSX, Go, docs/" },
      { name: "--hx-file-icon-teal", default: "color-mix(in oklab, var(--chart-2) 86%, var(--foreground))", description: "色相 teal: 图片, 记忆, memory/" },
      { name: "--hx-file-icon-green", default: "color-mix(in oklab, color-mix(in oklab, var(--spectrum-4) 60%, var(--chart-5)) 86%, var(--foreground))", description: "色相 green: Shell, tests/" },
      { name: "--hx-file-icon-yellow", default: "color-mix(in oklab, color-mix(in oklab, var(--spectrum-3) 62%, var(--spectrum-2)) 80%, var(--foreground))", description: "色相 yellow: JavaScript, JSON, MDX, .env, 技能的闪电" },
      { name: "--hx-file-icon-amber", default: "color-mix(in oklab, var(--warning) 84%, var(--foreground))", description: "色相 amber: TOML, SVG, 许可证, 规则, rules/" },
      { name: "--hx-file-icon-orange", default: "color-mix(in oklab, var(--spectrum-2) 90%, var(--foreground))", description: "色相 orange: HTML, Rust, .claude/" },
      { name: "--hx-file-icon-red", default: "color-mix(in oklab, var(--spectrum-1) 92%, var(--foreground))", description: "色相 red: Git, Java, package.json" },
      { name: "--hx-file-icon-pink", default: "color-mix(in oklab, var(--chart-4) 92%, var(--foreground))", description: "色相 pink: YAML, SCSS, SQL, assets/" },
      { name: "--hx-file-icon-purple", default: "color-mix(in oklab, var(--spectrum-7) 92%, var(--foreground))", description: "色相 purple: CSS, Kotlin, 头文件, 技能, skills/" },
      { name: "--hx-file-icon-brand", default: "var(--brand)", description: "色相 brand: Wiki, wiki/" },
      { name: "--hx-file-icon-gray", default: "var(--muted-foreground)", description: "色相 gray: 普通文件, 纯文本, 锁文件, .github/, node_modules/" },
      { name: "--hx-file-icon-folder", default: "color-mix(in oklab, var(--brand) 42%, var(--muted-foreground))", description: "色相 folder: 普通目录" },
      { name: "--hx-file-icon-tint", default: "0.2", description: "主体浅色填充的不透明度 (0 只剩描边)" },
      { name: "--hx-file-icon-stroke", default: "1.25", description: "描边粗细, 按 16 网格计" },
    ],
  },
};
