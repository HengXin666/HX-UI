import type { DocEntry } from "../types";

export const sidebar: DocEntry = {
  slug: "sidebar",
  name: "Sidebar",
  title: "侧栏",
  section: "ui",
  group: "导航",
  description: "应用的主导航栏：可收起成图标条或整栏滑出，⌘/Ctrl+B 切换，窄屏自动变成抽屉。默认贴着视口；页面顶上有横幅、或侧栏放在卡片和面板里时，SidebarProvider 加 contained，侧栏改为相对容器定位并撑满容器高度。",
  file: "src/components/ui/sidebar.tsx",
  importFrom: "@/components/ui/sidebar",
  demo: () => import("./sidebar.demo"),
  source: () => import("@/components/ui/sidebar.tsx?raw").then((m) => m.default),
  defaults: { variant: "sidebar", collapsible: "icon", banner: true },
  componentDefaults: { variant: "sidebar", collapsible: "offcanvas" },
  demoOnly: ["banner"],
  stageHeight: 500,
  presets: [
    { label: "图标条", values: { variant: "sidebar", collapsible: "icon" } },
    { label: "浮起", values: { variant: "floating", collapsible: "offcanvas" } },
    { label: "内嵌", values: { variant: "inset", collapsible: "icon" } },
  ],
  controls: [
    { type: "select", key: "variant", label: "形态", options: [{ value: "sidebar", label: "贴边" }, { value: "floating", label: "浮起" }, { value: "inset", label: "内嵌" }] },
    { type: "select", key: "collapsible", label: "收起", options: [{ value: "icon", label: "图标条" }, { value: "offcanvas", label: "整栏滑出" }, { value: "none", label: "不可收起" }] },
    { type: "toggle", key: "banner", label: "顶部横幅" },
  ],
  usage: (v) => `import { Sidebar, SidebarContent, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";\n\nexport function DriveLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <div className="flex h-svh flex-col">\n      <DemoBanner />\n      <div className="min-h-0 flex-1">\n        {/* contained: 侧栏相对这个区域定位, 不被横幅盖住 */}\n        <SidebarProvider contained>\n          <Sidebar${v.variant !== "sidebar" ? ` variant="${v.variant}"` : ""}${v.collapsible !== "offcanvas" ? ` collapsible="${v.collapsible}"` : ""}>\n            <SidebarContent>\n              <SidebarMenu>\n                <SidebarMenuItem>\n                  <SidebarMenuButton isActive>全部文件</SidebarMenuButton>\n                </SidebarMenuItem>\n              </SidebarMenu>\n            </SidebarContent>\n          </Sidebar>\n          <SidebarInset>\n            <SidebarTrigger />\n            {children}\n          </SidebarInset>\n        </SidebarProvider>\n      </div>\n    </div>\n  );\n}\n`,
  props: [
    { name: "SidebarProvider.contained", type: "boolean", default: "false", description: "侧栏相对 Provider 定位（absolute，撑满它的高度），Provider 自己 relative、高度跟随外层；不给时侧栏 fixed 贴视口、Provider 至少一屏高。" },
    { name: "SidebarProvider.open / defaultOpen / onOpenChange", type: "boolean / (open) => void", default: "true", description: "展开状态，可受控。" },
    { name: "Sidebar.variant", type: '"sidebar" | "floating" | "inset"', default: '"sidebar"', description: "贴边、浮起卡片、内嵌（主区域变成圆角卡片）。" },
    { name: "Sidebar.collapsible", type: '"offcanvas" | "icon" | "none"', default: '"offcanvas"', description: "收起方式：整栏滑出、只留图标条、不可收起。" },
    { name: "Sidebar.side", type: '"left" | "right"', default: '"left"', description: "放在哪边。" },
    { name: "SidebarMenuButton.tooltip", type: "string", description: "收成图标条时悬停显示的名称。" },
    { name: "useSidebar()", type: "{ open, setOpen, toggleSidebar, isMobile, contained, ... }", description: "在 Provider 里读写侧栏状态。" },
  ],
};
