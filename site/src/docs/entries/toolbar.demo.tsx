import * as React from "react";
import { FilterIcon, ListIcon, PlusIcon, LayoutGridIcon } from "lucide-react";
import { Toolbar, ToolbarButton, ToolbarSearch, ToolbarSeparator, ToolbarSpacer, ToolbarToggleGroup, ToolbarToggleItem } from "@/components/ui/toolbar";
import type { DemoProps } from "../types";

/** 待办插件的工具条: 分段筛选 + 视图切换 + 搜索 + 新建; 整条一个 Tab 位, 方向键在按钮间走 */
export default function ToolbarDemo({ values }: DemoProps) {
  const [scope, setScope] = React.useState("today");
  const [view, setView] = React.useState("list");
  const vertical = values.orientation === "vertical";
  return (
    <div className={vertical ? "w-56" : "w-full max-w-3xl"}>
      <Toolbar aria-label="待办" variant={values.variant as "default" | "outline" | "muted"} orientation={vertical ? "vertical" : "horizontal"}>
        <ToolbarToggleGroup type="single" value={scope} onValueChange={(v) => v && setScope(v)} aria-label="范围" className={vertical ? "flex-col items-stretch" : undefined}>
          <ToolbarToggleItem value="all">全部</ToolbarToggleItem>
          <ToolbarToggleItem value="today">今天</ToolbarToggleItem>
          <ToolbarToggleItem value="done">已完成</ToolbarToggleItem>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <ToolbarToggleGroup type="single" value={view} onValueChange={(v) => v && setView(v)} aria-label="视图">
          <ToolbarToggleItem value="list" aria-label="列表"><ListIcon /></ToolbarToggleItem>
          <ToolbarToggleItem value="board" aria-label="看板"><LayoutGridIcon /></ToolbarToggleItem>
        </ToolbarToggleGroup>
        {!vertical && <ToolbarSeparator />}
        <ToolbarSearch placeholder="搜索待办" aria-label="搜索待办" className={vertical ? "w-full" : "w-48"} />
        <ToolbarSpacer />
        <ToolbarButton><FilterIcon />筛选</ToolbarButton>
        <ToolbarButton variant="default"><PlusIcon />新建</ToolbarButton>
      </Toolbar>
    </div>
  );
}
