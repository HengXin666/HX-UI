import * as React from "react";
import { BookOpenIcon, FileDiffIcon, GitCommitHorizontalIcon, NetworkIcon, SettingsIcon } from "lucide-react";
import { ActivityBar, ActivityBarItem, ActivityBarSpacer } from "@/components/ui/activity-bar";
import { Kbd } from "@/components/ui/kbd";
import type { DemoProps } from "../types";

const VIEWS = [
  { id: "changes", label: "Changes", icon: <GitCommitHorizontalIcon /> },
  { id: "uncommitted", label: "Uncommitted", icon: <FileDiffIcon />, badge: 4 },
  { id: "wiki", label: "Wiki", icon: <BookOpenIcon /> },
  { id: "arch", label: "Architecture", icon: <NetworkIcon /> },
];

/** 真实场景: 仓库面板的左侧视图切换 */
export default function ActivityBarDemo({ values }: DemoProps) {
  const [view, setView] = React.useState("changes");
  return (
    <div className="flex h-72 w-full max-w-xl overflow-hidden rounded-xl border bg-card shadow-soft">
      <ActivityBar aria-label="视图">
        {VIEWS.map((v, i) => (
          <ActivityBarItem key={v.id} label={v.label} icon={v.icon} active={view === v.id} badge={values.badge ? v.badge : undefined} shortcut={<Kbd>{i + 1}</Kbd>} onClick={() => setView(v.id)} />
        ))}
        <ActivityBarSpacer />
        <ActivityBarItem label="设置" icon={<SettingsIcon />} />
      </ActivityBar>
      <div className="flex-1 p-5">
        <p className="text-sm font-semibold">{VIEWS.find((v) => v.id === view)?.label}</p>
        <p className="mt-1 text-sm text-muted-foreground">左侧切换视图, 上下方向键移动焦点</p>
      </div>
    </div>
  );
}
