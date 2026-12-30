import * as React from "react";
import { InboxIcon, LayoutGridIcon, ListChecksIcon, TrendingUpIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ShellBackdrop } from "@/components/ui/shell-backdrop";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider,
} from "@/components/ui/sidebar";
import { SHELL_LOOKS, shellLookAttrs, type ShellLook, type ThemeMaterial } from "@/hooks/material";
import type { DemoProps } from "../types";

const NAV = [
  { label: "收件箱", icon: InboxIcon },
  { label: "Agent 看板", icon: LayoutGridIcon },
  { label: "全局进展", icon: TrendingUpIcon },
  { label: "落实总账", icon: ListChecksIcon },
];

/** 一个工作台外壳: 侧栏 (variant=inset) + 内容面; look 是外观页三档, material 直接选五档之一 */
export default function MaterialDemo({ values }: DemoProps) {
  const look = String(values.look);
  const size = Number(values.fontSize);
  const attrs = look in SHELL_LOOKS ? shellLookAttrs(look as ShellLook, size) : { "data-material": look as ThemeMaterial, style: { "--hx-font-size": `${size}px` } };
  const wallpaper = look === "wallpaper" || ((look === "glass" || look === "relief") && values.backdrop === true);
  return (
    <div data-material={attrs["data-material"]} style={attrs.style as React.CSSProperties} className="relative isolate h-[560px] w-full overflow-hidden">
      {wallpaper && <ShellBackdrop position="absolute" />}
      <SidebarProvider contained>
        <Sidebar variant="inset">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>工作台</SidebarGroupLabel>
              <SidebarMenu>
                {NAV.map((n, i) => (
                  <SidebarMenuItem key={n.label}>
                    <SidebarMenuButton isActive={i === 1}><n.icon /><span>{n.label}</span></SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="min-h-0 overflow-hidden">
          <header className="flex h-12 items-center justify-between gap-2 px-4">
            <span className="text-sm font-medium">Agent 看板</span>
            <Button size="sm">新建任务</Button>
          </header>
          <div className="grid gap-4 p-4 pt-0 md:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex gap-2"><Badge variant="outline" dot="success">运行中</Badge><Badge variant="secondary">3 个 Agent</Badge></div>
                <CardTitle className="mt-1">需求评审</CardTitle>
                <CardDescription>正文是 text-sm, 跟着字号一起变。</CardDescription>
              </CardHeader>
              <CardContent><Input placeholder="给 Agent 补充说明" /></CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>竞品分析</CardTitle>
                <CardDescription>卡片投影和圆角随材质换档。</CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">更新于 3 分钟前</CardContent>
            </Card>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
