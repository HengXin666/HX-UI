// Registry of the settings tabs: each tab is a list of sections whose rows name their control
import { Bell, Blocks, Code, Keyboard, KeyRound, MessagesSquare, Palette, Server, Settings, SlidersHorizontal, Tag, User, Users, Workflow, Zap, type LucideIcon } from "lucide-react";

export type Control =
  | { kind: "switch"; on: boolean }
  | { kind: "select"; value: string; options: string[] }
  | { kind: "input"; value: string; placeholder?: string }
  | { kind: "button"; label: string; danger?: boolean }
  | { kind: "text"; value: string };

export interface Row {
  label: string;
  hint?: string;
  control: Control;
}

export interface Tab {
  id: string;
  label: string;
  icon: LucideIcon;
  group: string;
  sections: { title: string; rows: Row[] }[];
}

export const TABS: Tab[] = [
  { id: "profile", icon: User, label: "个人资料", group: "个人", sections: [] },
  {
    id: "preferences", icon: SlidersHorizontal, label: "偏好设置", group: "个人", sections: [
      { title: "语言与地区", rows: [
        { label: "界面语言", control: { kind: "select", value: "简体中文", options: ["简体中文", "English", "日本語"] } },
        { label: "时区", control: { kind: "select", value: "Asia/Shanghai", options: ["Asia/Shanghai", "Asia/Singapore", "UTC"] } },
        { label: "每周第一天", control: { kind: "select", value: "星期一", options: ["星期一", "星期日"] } },
      ] },
      { title: "行为", rows: [
        { label: "打开任务时使用侧边预览", hint: "在列表里点任务时, 在右侧打开而不是跳转", control: { kind: "switch", on: false } },
        { label: "发送前确认", hint: "按 Enter 换行, Ctrl + Enter 发送", control: { kind: "switch", on: true } },
      ] },
    ],
  },
  { id: "appearance", icon: Palette, label: "外观", group: "个人", sections: [] },
  {
    id: "notifications", icon: Bell, label: "通知", group: "个人", sections: [
      { title: "收件箱", rows: [
        { label: "被指派任务", control: { kind: "switch", on: true } },
        { label: "被提到", control: { kind: "switch", on: true } },
        { label: "订阅的任务状态变化", control: { kind: "switch", on: true } },
        { label: "智能体运行失败", control: { kind: "switch", on: true } },
      ] },
      { title: "邮件", rows: [{ label: "每日摘要", hint: "每天早上发送未读通知的摘要", control: { kind: "switch", on: false } }] },
    ],
  },
  {
    id: "shortcuts", icon: Keyboard, label: "快捷键", group: "个人", sections: [
      { title: "通用", rows: [
        { label: "打开命令面板", control: { kind: "text", value: "Ctrl K" } },
        { label: "新建任务", control: { kind: "text", value: "C" } },
        { label: "和智能体对话", control: { kind: "text", value: "Ctrl J" } },
        { label: "切换侧栏", control: { kind: "text", value: "Ctrl \\" } },
      ] },
      { title: "导航", rows: [
        { label: "前往收件箱", control: { kind: "text", value: "G 然后 I" } },
        { label: "前往全部任务", control: { kind: "text", value: "G 然后 T" } },
      ] },
    ],
  },
  { id: "tokens", icon: KeyRound, label: "API Token", group: "个人", sections: [{ title: "个人访问令牌", rows: [{ label: "还没有令牌", hint: "令牌可以让脚本和 CLI 以你的身份访问工作区", control: { kind: "button", label: "新建令牌" } }] }] },
  { id: "general", icon: Settings, label: "常规", group: "工作区", sections: [{ title: "工作区", rows: [
    { label: "名称", control: { kind: "input", value: "北风实验室" } },
    { label: "任务编号前缀", hint: "新任务的编号以它开头", control: { kind: "input", value: "NW" } },
  ] }, { title: "危险操作", rows: [{ label: "删除工作区", hint: "永久删除这个工作区和其中的所有数据", control: { kind: "button", label: "删除工作区", danger: true } }] }] },
  { id: "members", icon: Users, label: "成员", group: "工作区", sections: [] },
  { id: "workflows", icon: Workflow, label: "工作流", group: "任务与工作流", sections: [] },
  { id: "labels", icon: Tag, label: "标签", group: "任务与工作流", sections: [] },
  { id: "properties", icon: Blocks, label: "属性", group: "任务与工作流", sections: [{ title: "自定义属性", rows: [{ label: "还没有自定义属性", hint: "为任务添加文本, 数字, 日期或选项类型的字段", control: { kind: "button", label: "添加属性" } }] }] },
  { id: "actions", icon: Zap, label: "快捷操作", group: "任务与工作流", sections: [{ title: "快捷操作", rows: [{ label: "指派给智能体并开始", hint: "在任务菜单里一步完成指派与开始", control: { kind: "switch", on: true } }] }] },
  { id: "code", icon: Code, label: "代码", group: "连接与扩展", sections: [{ title: "代码托管", rows: [{ label: "GitHub", hint: "关联后智能体可以创建分支和拉取请求", control: { kind: "button", label: "关联 GitHub" } }, { label: "GitLab", control: { kind: "button", label: "关联 GitLab" } }] }] },
  { id: "channels", icon: MessagesSquare, label: "消息渠道", group: "连接与扩展", sections: [{ title: "消息渠道", rows: [{ label: "飞书", control: { kind: "button", label: "连接" } }, { label: "钉钉", control: { kind: "button", label: "连接" } }, { label: "Slack", control: { kind: "button", label: "连接" } }] }] },
  { id: "mcp", icon: Server, label: "MCP 服务器", group: "连接与扩展", sections: [{ title: "MCP 服务器", rows: [{ label: "还没有服务器", hint: "添加后, 工作区的智能体都可以使用它提供的工具", control: { kind: "button", label: "添加服务器" } }] }] },
  { id: "multica-mcp", icon: Server, label: "Multica MCP", group: "连接与扩展", sections: [{ title: "Multica MCP", rows: [{ label: "服务地址", control: { kind: "text", value: "https://mcp.northwind.dev" } }, { label: "允许外部客户端连接", control: { kind: "switch", on: false } }] }] },
];
