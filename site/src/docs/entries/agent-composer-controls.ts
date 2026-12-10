import type { DocEntry } from "../types";

export const agentComposerControls: DocEntry = {
  slug: "composer-controls",
  name: "ComposerChip",
  en: "ComposerChip / ComposerInput",
  title: "输入栏小控件",
  section: "ui",
  group: "Agent",
  sub: "会话",
  description:
    "输入框里与框下那一行的自定义小控件，和 ComposerSelect 同高（28px）、同字号（13px）、同样淡色字悬停变深。ComposerChip 是只读小条（分支名、路径），asChild 包自己的按钮或链接就成了可点的小条（如「+59 −7」改动）；ComposerInput 是自由文本小框（新会话的项目目录、模型覆盖），宽度随内容，可带原生 datalist 建议。要放别的控件时直接用 COMPOSER_CHIP 类名，库里改了样子两边一起变。",
  file: "src/agent/composer.tsx",
  importFrom: "@hx/ui/agent",
  demo: () => import("./agent-composer-controls.demo"),
  source: () => import("@/agent/composer.tsx?raw").then((m) => m.default),
  stageHeight: 520,
  defaults: {},
  componentDefaults: {},
  controls: [],
  usage: () => `import { COMPOSER_CHIP, ComposerChip, ComposerInput, ComposerSelect, PromptInput } from "@hx/ui/agent";
import { FileDiff, FolderOpen, GitBranch, Sparkles } from "lucide-react";

<PromptInput onSubmit={start} toolbar={<ComposerSelect label="权限" options={PERMISSIONS} value={permission} onValueChange={setPermission} />} />
<div className="flex items-center gap-1 px-1 pt-1">
  <ComposerInput label="项目目录" icon={<FolderOpen />} placeholder="项目目录" value={cwd} onChange={(e) => setCwd(e.target.value)} suggestions={recentDirs} />
  <ComposerInput label="模型" icon={<Sparkles />} placeholder="默认模型" value={model} onChange={(e) => setModel(e.target.value)} suggestions={["claude-sonnet-4-5", "gpt-5-codex"]} />
  <ComposerChip title="当前分支"><GitBranch />main</ComposerChip>
  <ComposerChip asChild>
    <button type="button" onClick={openDiff}><FileDiff />+59 −7</button>
  </ComposerChip>
</div>

// 其他自己的控件: 套同一份类名
<a className={COMPOSER_CHIP} href="#/changes">暂存 3</a>
`,
  props: [
    { name: "COMPOSER_CHIP", type: "string", description: "小控件的共同类名：h-7、13px、圆角胶囊、淡色字，悬停 / 打开时底色 accent。ComposerSelect、ComposerModelMenu 的触发器也用它。" },
    { name: "ComposerChip", type: "{ asChild?, ...span }", description: "只读小条，悬停不变色；asChild 时样子交给唯一的子元素（button / a），与 ComposerSelect 一样悬停变深。图标默认 14px。" },
    { name: "ComposerInput.label", type: "string", description: "读屏名称（框里只显示占位字）。" },
    { name: "ComposerInput.icon", type: "ReactNode", description: "左边的小图标，点它也会聚焦输入框。" },
    { name: "ComposerInput.suggestions", type: "readonly string[]", description: "建议值，渲染成原生 datalist；仍可随意输入。" },
    { name: "ComposerInput.inputClassName", type: "string", description: "输入框本身的类名（默认宽度随内容，最窄 3rem、最宽 14rem）；className 给外层小条。其余属性（value、onChange、placeholder、disabled …）都给输入框。" },
  ],
};
