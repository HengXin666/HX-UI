import type { DocEntry } from "../types";

export const fileIcon: DocEntry = {
  slug: "file-icon",
  name: "FileIcon",
  title: "文件图标",
  section: "ui",
  group: "展示",
  description:
    "按文件名或目录名给出带色图标，直接读 VS Code 文件图标主题（file icon theme JSON）：fileNames → fileExtensions（多段扩展名长的优先）→ languageIds → 默认，目录按 folderNames / folderNamesExpanded，亮色页面用主题的 light 段。默认带 Material Icon Theme（MIT，1199 个图标，颜色是主题自己的）；主题 JSON 和 SVG 都是懒加载的分块，第一次渲染时先画同尺寸的中性占位，不占主包体积，也没有布局跳动。kind 把 HX-UI 的语义种类（技能、记忆、wiki、规则和它们的目录）落到主题里对应的图标上；theme 属性或 FileIconThemeProvider 可以换成任意一套 VS Code 图标主题。解析器 resolveIcon / resolveFileIcon 是纯函数（file-icon-theme，无 \"use client\"）。",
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
  usage: (v) => `import { FileIcon, FileIconThemeProvider } from "@/components/ui/file-icon";
import { resolveFileIcon } from "@/components/ui/file-icon-theme"; // 纯函数, 无 "use client"

// 文件: 按名字认 (路径也行, 取最后一段)
<FileIcon name="src/App.tsx"${Number(v.size) !== 16 ? ` size={${Number(v.size)}}` : ""} />
<FileIcon name="SKILL.md" />             // 技能
<FileIcon name="intro.md" kind="wiki" /> // 名字认不出来时用 kind 指定语义种类

// 目录: 合上 / 展开; 给 Tree 当行图标
const node = {
  id: "skills",
  label: "skills",
  icon: <FileIcon name="skills" folder />,
  iconExpanded: <FileIcon name="skills" folder open />,
};

// 换主题: 任意 VS Code 图标主题 JSON, iconPath 相对 base 解析 (或给 href 自己换算)
const vscodeIcons = { id: "vscode-icons", manifest: () => fetch("/icons/vscode-icons.json").then((r) => r.json()), base: "/icons/" };
<FileIconThemeProvider theme={vscodeIcons}>{tree}</FileIconThemeProvider>
`,
  props: [
    { name: "name", type: "string", description: "文件名、目录名或路径（取最后一段，大小写不敏感），按主题的 fileNames / fileExtensions / languageIds（常见扩展名到语言 id 的小表 EXT_LANGUAGE）解析。" },
    { name: "folder / open", type: "boolean", default: "false", description: "当目录画；open 时用 folderNamesExpanded / folderExpanded。" },
    { name: "kind", type: "string", description: "语义种类，优先于名字：文件 skill、memory、wiki、context / rules（以及 ts、json、image 等常见种类）；目录 skills、memory、wiki、context / rules、claude、src、docs、test、github、node_modules、assets。按 KIND_PROBES 去主题里查代表名字（如 skill → SKILL.md，context → AGENTS.md，memory 目录 → memory / context），换主题照样落到那套主题的图标。不认识时按名字。" },
    { name: "size", type: "number", default: "16", description: "边长 px。加载中是同尺寸的中性占位。" },
    { name: "title", type: "string", description: "可访问名（role=img + <title>）；不给时 aria-hidden，只做装饰，旁边的文件名就是名字。" },
    { name: "theme", type: "FileIconTheme", default: "materialIconTheme", description: "{ id, manifest: 主题 JSON 或返回它的函数, href?(id, def), base? }。不给时取 FileIconThemeProvider，再没有就是内置的 Material Icon Theme。" },
    { name: "...svg props", type: "ComponentProps<\"svg\">", description: "className、style 等透传到外层 svg（viewBox 0 0 16 16，图标是其中的 <image>，各图标的 id / 渐变互不干扰）。" },
    { name: "resolveIcon / resolveFileIcon(theme, name, { folder?, open?, light?, kind? })", type: "{ id, match }", description: "纯函数（file-icon-theme，无 \"use client\"）：按 VS Code 规则把名字解析成主题里的图标 id，match 是 name / extension / language / default。preloadFileIcons(names?) 可预先加载主题和图标。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-AIOA"],
    why: "HX-AIOA 作用域文件页 (HX-AIOA#2267) 的文件树要按类型给每行一个带色图标, 技能, 记忆, wiki, 规则和它们的目录要一眼分得出。lucide 只有单色线框的通用文件图标。机主看过自研手绘版后的决定 (2026-12-29): 直接复用 VS Code 图标插件的主题。所以 FileIcon 读 VS Code 文件图标主题 JSON, 默认带 Material Icon Theme (MIT); 图标颜色是主题资产自己的, 组件本身不写颜色。",
    issue: 218,
    promote: "解析器和 kind 映射里没有业务字段, 第二个仓库 (网盘, 代码浏览) 要用时删掉 biz 晋升通用, 回到 UI 组件「展示」",
    themeVars: [],
  },
};
