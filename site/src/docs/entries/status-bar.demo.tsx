import { GitBranchIcon, RefreshCwIcon } from "lucide-react";
import { LiveDot } from "@/effects/live-dot";
import { StatusBar, StatusBarItem, StatusBarSeparator, StatusBarSpacer } from "@/components/ui/status-bar";
import type { DemoProps } from "../types";

/** 真实场景: 本地面板窗口底部的状态栏 */
export default function StatusBarDemo({ values }: DemoProps) {
  const edge = values.edge as "top" | "bottom" | "none";
  return (
    <div className="flex h-40 w-full max-w-xl flex-col overflow-hidden rounded-xl border bg-card shadow-soft">
      {edge === "bottom" && <Bar edge={edge} />}
      <div className="flex-1 p-4 text-sm text-muted-foreground">32 个仓库, 4 个有未提交改动</div>
      {edge !== "bottom" && <Bar edge={edge} />}
    </div>
  );
}

function Bar({ edge }: { edge: "top" | "bottom" | "none" }) {
  return (
    <StatusBar edge={edge}>
      <StatusBarItem>
        <GitBranchIcon /> main
      </StatusBarItem>
      <StatusBarSeparator />
      <StatusBarItem>4 dirty</StatusBarItem>
      <StatusBarSpacer />
      <StatusBarItem asChild>
        <button type="button">
          <RefreshCwIcon /> 3 秒前刷新
        </button>
      </StatusBarItem>
      <StatusBarItem>
        <LiveDot tone="success" live /> Live
      </StatusBarItem>
    </StatusBar>
  );
}
