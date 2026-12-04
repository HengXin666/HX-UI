import type { DocEntry, Values } from "../types";

const FORMS: Record<string, string[]> = {
  prompt: ['language="markdown"', "decorations={TEMPLATE_DECORATIONS}", "wrap", "maxLines={14}"],
  json: ['language="json"', "height={220}"],
  single: ["multiline={false}", 'language="js"', "onEnter={run}"],
  readonly: ["readOnly", 'language="json"'],
  diff: ["original={before}", 'language="markdown"', "decorations={TEMPLATE_DECORATIONS}"],
};

const usage = (v: Values) => {
  const form = String(v.form);
  const flags = [...FORMS[form], form === "diff" && v.diffMode === "split" ? 'diff="split"' : "", !v.lineNumbers && form !== "single" ? "lineNumbers={false}" : ""];
  const body = flags.filter(Boolean).map((f) => `\n        ${f}`).join("");
  return `import * as React from "react";\nimport { Field } from "@/components/ui/field";\nimport { CodeEditor, TEMPLATE_DECORATIONS } from "@/components/ui/code-editor";\n\nexport function PromptBody({ before, run }: { before: string; run: (v: string) => void }) {\n  const [text, setText] = React.useState(before);\n  return (\n    <Field label="正文">\n      <CodeEditor\n        value={text}\n        onValueChange={setText}${body}\n      />\n    </Field>\n  );\n}\n`;
};

export const codeEditor: DocEntry = {
  slug: "code-editor",
  name: "CodeEditor",
  en: "CodeEditor",
  title: "代码编辑框",
  section: "ui",
  group: "编辑器",
  description:
    "VS Code 式的等宽输入: shiki 语法高亮 (按需加载, 亮暗跟随令牌), 行号, {{变量}} / {{#if}} 这类占位符装饰, Tab 缩进。形态: 多行随内容长高, 固定高度滚动, 单行, 只读, 与原文对比 (行内或并排)。输入层是原生 textarea, 光标, 选区, 输入法, 撤销都是原生的。",
  file: "src/components/ui/code-editor.tsx",
  importFrom: "@/components/ui/code-editor",
  demo: () => import("./code-editor.demo"),
  source: () => import("@/components/ui/code-editor.tsx?raw").then((m) => m.default),
  stageHeight: 560,
  defaults: { form: "prompt", lineNumbers: true, diffMode: "split", error: false, disabled: false },
  componentDefaults: {},
  presets: [
    { label: "提示词 (markdown + 占位符)", values: { form: "prompt" } },
    { label: "JSON 固定高度", values: { form: "json" } },
    { label: "单行表达式", values: { form: "single" } },
    { label: "只读", values: { form: "readonly" } },
    { label: "并排对比", values: { form: "diff", diffMode: "split" } },
    { label: "行内对比", values: { form: "diff", diffMode: "inline" } },
  ],
  demoOnly: ["form", "error", "disabled", "diffMode"],
  controls: [
    {
      type: "select",
      key: "form",
      label: "形态",
      options: [
        { value: "prompt", label: "多行 · 自动长高" },
        { value: "json", label: "多行 · 固定高度" },
        { value: "single", label: "单行" },
        { value: "readonly", label: "只读" },
        { value: "diff", label: "对比" },
      ],
    },
    { type: "toggle", key: "lineNumbers", label: "行号" },
    { type: "select", key: "diffMode", label: "对比排法", options: [{ value: "split", label: "并排" }, { value: "inline", label: "行内" }] },
    { type: "toggle", key: "error", label: "出错" },
    { type: "toggle", key: "disabled", label: "禁用" },
  ],
  usage,
  props: [
    { name: "value / defaultValue / onValueChange", type: "string / (v: string) => void", description: "受控或非受控的文字。" },
    { name: "language", type: "string", default: '"plaintext"', description: "shiki 语言名或别名 (markdown, md, json, ts, js, yaml ...), 第一次用到时才加载; 不认识或 plaintext 时不高亮。语法色: 亮色 One Light, 暗色 One Dark Pro, 底色与边框是 HX-UI 令牌。" },
    { name: "multiline", type: "boolean", default: "true", description: "false 为单行: 与 Input 同高, 粘贴的换行压成空格, Enter 调 onEnter, 不显示行号, 长了横向滚动。" },
    { name: "height", type: '"auto" | number', default: '"auto"', description: "auto: 随内容长高, 在 minLines (默认 3, 只读与对比为 1) 与 maxLines 之间, 超出滚动; 数字: 固定像素高度, 超出滚动。" },
    { name: "minLines / maxLines", type: "number", description: "自动长高的上下限 (行)。" },
    { name: "lineNumbers", type: "boolean", default: "多行 true", description: "左侧行号; startLine 改起始编号, highlightLines 给几行垫底色。" },
    { name: "wrap", type: "boolean", default: "false", description: "长行折行; 不折时横向滚动。并排对比总是折行, 两边才对得齐。" },
    { name: "readOnly", type: "boolean", default: "false", description: "只读: 不出输入层, 可选中复制, 可 Tab 聚焦后用方向键滚动。" },
    { name: "disabled", type: "boolean", description: "禁用 (也可由 Field 的 disabled 带过来)。" },
    { name: "aria-invalid", type: "boolean", description: "出错时边框与光环变红; 放进 Field 且有 error 时自动带上。" },
    { name: "decorations", type: "{ pattern: RegExp; className: string }[]", description: "给命中的文字上色或垫底, 盖过语法色; 只改颜色, 不改字重字号。TEMPLATE_DECORATIONS: {{变量}} 品牌色, {{#if x}} {{/if}} {{else}} 信息色。" },
    { name: "tabSize", type: "number", default: "2", description: "Tab 插入的空格数; 选中多行时 Tab / Shift+Tab 整块缩进。按 Esc 后的下一次 Tab 照常移走焦点。" },
    { name: "onEnter", type: "(value: string) => void", description: "单行形态按 Enter。" },
    { name: "original", type: "string", description: "给了就显示 original 与 value 的逐行差异 (只读), 两边各自高亮, 带装饰。" },
    { name: "diff", type: '"inline" | "split"', default: '"inline"', description: "inline: 一栏, 新旧两列行号; split: 左旧右新并排, 连续的删与加配成一行。" },
    { name: "diffContext / diffEmptyText", type: "number / string", description: "只留改动上下几行 (其余折成 \"… n 行未改动\"); 两边一样时的说明 (默认 \"没有改动\")。" },
    { name: "...textarea", type: 'ComponentProps<"textarea">', description: "placeholder, aria-label, id, name, autoFocus, onKeyDown, onFocus, onBlur, ref 等转给输入层。" },
  ],
};
