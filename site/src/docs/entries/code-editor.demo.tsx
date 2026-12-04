import * as React from "react";
import { CodeEditor, TEMPLATE_DECORATIONS } from "@/components/ui/code-editor";
import { Field } from "@/components/ui/field";
import type { DemoProps } from "../types";

const PROMPT = `# 群助手

你在 {{group}} 里回答 {{user}} 的问题。
{{#if vip}}
对方是会员, 回答可以更详细。
{{/if}}

- 先给结论, 再给理由
- 不确定就说不确定`;

const EDITED = `# 群助手

你在 {{group}} 里回答 {{user}} 的问题, 语气轻松。
{{#if vip}}
对方是会员, 回答可以更详细, 附上来源。
{{/if}}

- 先给结论, 再给理由
- 引用原文时加 > 前缀
- 不确定就说不确定`;

const JSON_TEXT = `{
  "name": "hx-aioa",
  "version": "2.16.0",
  "features": ["prompts", "agent-gui", "plugins"],
  "limits": { "tokens": 200000, "tools": 64 },
  "beta": true
}`;

export default function CodeEditorDemo({ values }: DemoProps) {
  const form = String(values.form);
  const [prompt, setPrompt] = React.useState(EDITED);
  const [json, setJson] = React.useState(JSON_TEXT);
  const [expr, setExpr] = React.useState("items.filter((x) => x.done).length");
  const [ran, setRan] = React.useState("");
  const common = { lineNumbers: values.lineNumbers as boolean, disabled: values.disabled as boolean };
  const error = values.error ? "第 3 行的占位符没有闭合。" : undefined;

  return (
    <div className="w-full max-w-3xl">
      {form === "prompt" && (
        <Field label="正文" description="{{变量}} 发出时换成实际值, {{#if 变量}} ... {{/if}} 按条件保留。" error={error}>
          <CodeEditor value={prompt} onValueChange={setPrompt} language="markdown" decorations={TEMPLATE_DECORATIONS} wrap maxLines={14} {...common} />
        </Field>
      )}
      {form === "json" && (
        <Field label="配置 (JSON)" error={error}>
          <CodeEditor value={json} onValueChange={setJson} language="json" height={220} {...common} />
        </Field>
      )}
      {form === "single" && (
        <Field label="表达式" description={ran ? `已运行: ${ran}` : "按 Enter 运行。"} error={error}>
          <CodeEditor multiline={false} value={expr} onValueChange={setExpr} language="js" onEnter={setRan} placeholder="输入一行 JavaScript" {...common} />
        </Field>
      )}
      {form === "readonly" && <CodeEditor readOnly value={JSON_TEXT} language="json" aria-label="只读配置" {...common} />}
      {form === "diff" && (
        <CodeEditor original={PROMPT} value={EDITED} diff={values.diffMode as "split" | "inline"} language="markdown" decorations={TEMPLATE_DECORATIONS} aria-label="与默认的差异" {...common} />
      )}
    </div>
  );
}
