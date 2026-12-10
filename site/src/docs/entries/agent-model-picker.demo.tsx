import * as React from "react";
import { Braces, Gem, Sparkles, SquareTerminal } from "lucide-react";
import { AgentModelPicker, EffortControl, PromptInput, effortsOf, findModel, pushRecentPick, toggleFavoritePick, type AgentClientOption, type AgentModelSelection, type ModelPickRef } from "@/agent";
import type { DemoProps } from "../types";

/** 演示用的 Agent 与模型 (名字与数据为虚构) */
const CLIENTS: AgentClientOption[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    icon: <Sparkles />,
    description: "终端里的编码 Agent",
    models: [
      { id: "hx-opus", name: "hx-opus", description: "最强推理, 适合大改动与编排", efforts: ["off", "low", "medium", "high", "max"], defaultEffort: "high", contextWindow: 200_000 },
      { id: "hx-sonnet", name: "hx-sonnet", description: "均衡, 日常写代码", efforts: ["off", "low", "medium", "high"], contextWindow: 200_000, badge: "默认" },
      { id: "hx-haiku", name: "hx-haiku", description: "最快, 适合检索与小修", contextWindow: 200_000 },
    ],
  },
  {
    id: "codex",
    name: "Codex",
    icon: <SquareTerminal />,
    description: "本地 CLI",
    models: [
      { id: "hx-codex", name: "hx-codex", description: "为编码调过的推理模型", efforts: ["minimal", "low", "medium", "high", "xhigh"], defaultEffort: "medium", contextWindow: 400_000, badge: "新" },
      { id: "hx-codex-mini", name: "hx-codex-mini", description: "更便宜, 推理强度可调", efforts: ["low", "medium", "high"], contextWindow: 400_000 },
      { id: "woa/deepseek-v4.1-flash", name: "deepseek-v4.1-flash-long-context-preview", description: "经网关接入, 长上下文预览版", contextWindow: 1_000_000 },
      { id: "woa/qwen3-coder-plus", name: "qwen3-coder-plus", description: "经网关接入, 思考可开关", efforts: ["off", "high"], contextWindow: 256_000 },
    ],
  },
  {
    id: "opencode",
    name: "OpenCode",
    icon: <Braces />,
    description: "开源, 可接任意模型",
    models: [
      { id: "hx-open-coder", name: "hx-open-coder", description: "开源权重的编码模型", contextWindow: 128_000 },
      { id: "hx-qwen-coder", name: "hx-qwen-coder", description: "长上下文, 思考可开关", efforts: ["off", "medium", "high"], contextWindow: 256_000 },
    ],
  },
  { id: "gemini", name: "Gemini CLI", icon: <Gem />, unavailable: "未登录", models: [{ id: "hx-gemini", name: "hx-gemini", efforts: ["low", "high"] }] },
];

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export default function AgentModelPickerDemo({ values }: DemoProps) {
  const sheet = Boolean(values.sheet);
  const withPicks = Boolean(values.picks);
  const effort = values.effort === "inline" ? "inline" : "separate";
  const [model, setModel] = React.useState<AgentModelSelection>({ client: "claude-code", model: "hx-opus", effort: "high" });
  const [favorites, setFavorites] = React.useState<ModelPickRef[]>([{ client: "codex", model: "hx-codex" }]);
  const [recents, setRecents] = React.useState<ModelPickRef[]>([{ client: "claude-code", model: "hx-opus" }, { client: "opencode", model: "hx-qwen-coder" }]);
  const [open, setOpen] = React.useState(false);
  const [mac, setMac] = React.useState(false);
  React.useEffect(() => setMac(isMac()), []);

  // mod+shift+m 直接打开 (受控 open)
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.code === "KeyM") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const choose = (v: AgentModelSelection) => {
    setModel(v);
    setRecents((r) => pushRecentPick(r, v));
  };
  const levels = effortsOf(findModel(CLIENTS, model.client, model.model).model);
  const picker = (
    <AgentModelPicker
      clients={CLIENTS}
      value={model}
      onValueChange={choose}
      open={open}
      onOpenChange={setOpen}
      sheet={sheet}
      effort={effort}
      shortcut={mac ? "⌘⇧M" : "Ctrl+Shift+M"}
      {...(withPicks ? { favorites, recents, onToggleFavorite: (ref: ModelPickRef) => setFavorites((f) => toggleFavoritePick(f, ref)) } : null)}
    />
  );

  return (
    <div className="flex h-full w-full flex-col items-center justify-end gap-3 px-4 pb-8">
      <p className="text-center text-xs text-muted-foreground">
        按 <kbd className="font-mono">{mac ? "⌘⇧M" : "Ctrl+Shift+M"}</kbd> 打开模型菜单, 打字搜索全部 Agent 的模型
      </p>
      <div className={sheet ? "w-full max-w-sm" : "w-full max-w-2xl"}>
        <PromptInput
          placeholder="让 Agent 修好登录页的表单校验"
          onSubmit={() => {}}
          toolbar={effort === "separate" ? <EffortControl levels={levels} value={model.effort} onValueChange={(e) => setModel({ ...model, effort: e })} compact={sheet} /> : undefined}
          status={picker}
        />
      </div>
    </div>
  );
}
