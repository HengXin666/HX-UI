import * as React from "react";
import { FileDiff, FolderOpen, GitBranch, Shield, ShieldCheck, Sparkles } from "lucide-react";
import { ComposerChip, ComposerInput, ComposerSelect, PromptInput, type ComposerOption } from "@/agent";

type Permission = "ask" | "auto";

const PERMISSIONS: ComposerOption<Permission>[] = [
  { value: "ask", label: "请求批准", description: "改文件, 跑命令前先问你", icon: <Shield /> },
  { value: "auto", label: "自动", description: "在项目目录里直接改, 联网前问你", icon: <ShieldCheck /> },
];
const RECENT_DIRS = ["~/code/shop-web", "~/code/shop-api", "~/code/design-tokens"];
const MODELS = ["claude-sonnet-4-5", "claude-opus-4-5", "gpt-5-codex"];
const CHANGES = [
  { file: "src/cart/checkout.tsx", add: 41, del: 5 },
  { file: "src/cart/coupon.ts", add: 18, del: 2 },
];

/** 新会话的输入栏: 框下填项目目录与模型覆盖, 旁边是分支与改动小条 */
export default function AgentComposerControlsDemo() {
  const [draft, setDraft] = React.useState("");
  const [permission, setPermission] = React.useState<Permission>("ask");
  const [cwd, setCwd] = React.useState("~/code/shop-web");
  const [model, setModel] = React.useState("");
  const [diff, setDiff] = React.useState(false);
  const [started, setStarted] = React.useState<string | null>(null);
  const add = CHANGES.reduce((n, c) => n + c.add, 0);
  const del = CHANGES.reduce((n, c) => n + c.del, 0);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3 p-4">
      <h3 className="text-sm font-medium">新会话</h3>
      {diff && (
        <ul className="rounded-xl border bg-background p-2 text-[13px]">
          {CHANGES.map((c) => (
            <li key={c.file} className="flex items-center gap-2 px-2 py-1">
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{c.file}</span>
              <span className="tabular text-success">+{c.add}</span>
              <span className="tabular text-destructive">−{c.del}</span>
            </li>
          ))}
        </ul>
      )}
      <div>
        <PromptInput
          value={draft}
          onValueChange={setDraft}
          placeholder="说说要做什么, 例如 给结算页加优惠券输入框"
          onSubmit={(text) => (setStarted(`在 ${cwd || "当前目录"} 用 ${model || "默认模型"} 开始: ${text}`), setDraft(""))}
          toolbar={<ComposerSelect label="权限" options={PERMISSIONS} value={permission} onValueChange={setPermission} />}
        />
        <div data-slot="composer-footer" className="flex min-w-0 flex-wrap items-center gap-1 px-1 pt-1">
          <ComposerInput label="项目目录" icon={<FolderOpen />} placeholder="项目目录" value={cwd} onChange={(e) => setCwd(e.target.value)} suggestions={RECENT_DIRS} />
          <ComposerInput label="模型" icon={<Sparkles />} placeholder="默认模型" value={model} onChange={(e) => setModel(e.target.value)} suggestions={MODELS} />
          <ComposerChip title="当前分支" className="ml-auto">
            <GitBranch />
            main
          </ComposerChip>
          <ComposerChip asChild>
            <button type="button" aria-expanded={diff} aria-label={`未提交改动 +${add} −${del}`} onClick={() => setDiff((d) => !d)}>
              <FileDiff />
              <span className="tabular text-success">+{add}</span>
              <span className="tabular text-destructive">−{del}</span>
            </button>
          </ComposerChip>
        </div>
      </div>
      {started && <p className="text-[13px] text-muted-foreground">{started}</p>}
    </div>
  );
}
