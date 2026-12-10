// Agent 客户端图标: 认得出的画品牌标志, 认不出的画通用机器人, 两者同尺寸同基线
import type * as React from "react";
import { Bot } from "lucide-react";
import { cn } from "@/lib/utils";
import { AGENT_CLIENTS, agentClientOf, type AgentClientId, type AgentClientLike } from "./model/clients";

export interface AgentClientIconProps extends Omit<React.SVGProps<SVGSVGElement>, "children"> {
  /** 品牌 id, 或实例描述 / 命令行, 由 agentClientOf 认 */
  client: AgentClientId | AgentClientLike | string | null | undefined;
  /** mono 跟随文字色; brand 用品牌色, 黑白标志仍跟随文字色, 暗色下可见 */
  tone?: "mono" | "brand";
  /** 无障碍名与悬停提示; 默认品牌名, 认不出时用实例名, 再没有就是 "Agent" */
  title?: string;
}

/** Simple Icons 画满 24 视框, lucide 线条图标四周约留 2; 视框放大 1.2 倍居中, 混排时看起来一样大; 尺寸与 lucide 一样默认 24, 由 className 或外层 [&_svg]:size-* 决定 */
const VIEW_BOX = "-2.4 -2.4 28.8 28.8";

export function AgentClientIcon({ client, tone = "mono", title, className, style, ...props }: AgentClientIconProps) {
  const id = agentClientOf(client);
  const brand = id ? AGENT_CLIENTS[id] : undefined;
  const label = title ?? brand?.name ?? ((typeof client === "object" ? client?.name : undefined) || "Agent");
  const a11y = { role: "img", "aria-label": label, "data-agent-client": id ?? "generic" } as const;
  if (!brand?.path) {
    return (
      <Bot {...props} {...a11y} className={cn("shrink-0", className)} style={style}>
        <title>{label}</title>
      </Bot>
    );
  }
  const color = tone === "brand" ? brand.color : undefined;
  return (
    <svg width={24} height={24} {...props} {...a11y} viewBox={VIEW_BOX} fill="currentColor" className={cn("shrink-0", className)} style={color ? { color, ...style } : style}>
      <title>{label}</title>
      <path d={brand.path} />
    </svg>
  );
}
