import { FilterIcon, RefreshCwIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";
import { Toolbar, ToolbarGroup, ToolbarSeparator, ToolbarSpacer, ToolbarTitle } from "@/components/ui/toolbar";
import type { DemoProps } from "../types";

/** 真实场景: 提交列表面板的顶栏 */
export default function ToolbarDemo({ values }: DemoProps) {
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-xl border bg-card shadow-soft">
      <Toolbar aria-label="提交列表" size={values.size as "sm" | "default" | "lg"} bordered={!!values.bordered}>
        <ToolbarTitle>
          Changes <Tag size="sm">128</Tag>
        </ToolbarTitle>
        <ToolbarSpacer />
        <Input size="sm" className="w-44" placeholder="搜索提交" leading={<SearchIcon />} />
        <ToolbarSeparator />
        <ToolbarGroup>
          <Button variant="ghost" size="icon-sm" aria-label="筛选"><FilterIcon /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="刷新"><RefreshCwIcon /></Button>
        </ToolbarGroup>
      </Toolbar>
      <div className="h-24 p-4 text-sm text-muted-foreground">最近 7 天共 128 个提交</div>
    </div>
  );
}
