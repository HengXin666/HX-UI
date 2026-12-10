import * as React from "react";
import { FolderIcon, HardDriveIcon, Share2Icon, StarIcon, Trash2Icon } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { Progress } from "@/components/ui/progress";
import type { DemoProps } from "../types";

const NAV = [
  { id: "all", label: "全部文件", icon: FolderIcon, badge: 1284 },
  { id: "star", label: "收藏", icon: StarIcon, badge: 12 },
  { id: "share", label: "我的分享", icon: Share2Icon, badge: 3 },
  { id: "trash", label: "回收站", icon: Trash2Icon },
];

/** 真实场景: 网盘页面, 顶上有演示站横幅, 侧栏相对下方区域定位 */
export default function SidebarDemo({ values }: DemoProps) {
  const [active, setActive] = React.useState("all");
  const current = NAV.find((n) => n.id === active)!;
  return (
    <div className="flex h-[420px] w-full max-w-3xl flex-col overflow-hidden rounded-xl border bg-background shadow-soft">
      {values.banner && <div className="bg-primary px-3 py-1.5 text-center text-xs text-primary-foreground">演示站：数据每小时重置一次</div>}
      <div className="min-h-0 flex-1">
        <SidebarProvider contained>
          <Sidebar variant={values.variant as "sidebar" | "floating" | "inset"} collapsible={values.collapsible as "offcanvas" | "icon" | "none"}>
            <SidebarHeader>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton size="lg"><HardDriveIcon /><span className="font-medium">晴空网盘</span></SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>文件</SidebarGroupLabel>
                <SidebarMenu>
                  {NAV.map((n) => (
                    <SidebarMenuItem key={n.id}>
                      <SidebarMenuButton isActive={n.id === active} tooltip={n.label} onClick={() => setActive(n.id)}><n.icon /><span>{n.label}</span></SidebarMenuButton>
                      {n.badge != null && <SidebarMenuBadge>{n.badge}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            </SidebarContent>
            <SidebarFooter className="group-data-[collapsible=icon]:hidden">
              <div className="grid gap-1.5 px-2 pb-1 text-xs text-muted-foreground">
                <span>已用 38.2 GB / 100 GB</span>
                <Progress value={38} className="h-1" />
              </div>
            </SidebarFooter>
          </Sidebar>
          <SidebarInset className="min-h-0">
            <header className="flex h-12 items-center gap-2 border-b px-3">
              <SidebarTrigger />
              <span className="text-sm font-medium">{current.label}</span>
            </header>
            <div className="grid flex-1 place-items-center p-6 text-sm text-muted-foreground">{current.badge ?? 0} 个项目</div>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </div>
  );
}
