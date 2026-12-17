// Chinese seed data of the in-memory workspace
import type { ActorRef, Issue, PriorityId, StatusId, Workspace } from "./types";

const H = 3_600_000;
export const NOW = Date.now();
const ago = (h: number) => NOW - h * H;
const m = (id: string): ActorRef => ({ kind: "member", id });
const a = (id: string): ActorRef => ({ kind: "agent", id });

type Row = [num: number, status: StatusId, priority: PriorityId, title: string, project: string | null, assignee: ActorRef | null, hours: number, extra?: Partial<Issue>];

const ROWS: Row[] = [
  [29, "backlog", "medium", "轮换 Webhook 签名密钥", "contracts", null, 23],
  [22, "backlog", "low", "命令面板: 新增「指派给智能体」操作", "web", null, 23],
  [38, "todo", "none", "夜间不稳定测试分诊 — 2026-12-16", "web", a("atlas"), 1],
  [2, "todo", "medium", "示例: 智能体任务进行中", null, a("worker"), 1],
  [37, "todo", "none", "每周发布说明 — 2026-12-15", "web", a("orion"), 23],
  [36, "todo", "medium", "为 PR 录制动效演示", "web", a("juno"), 23, { parentId: "NW-20" }],
  [30, "todo", "high", "客户反馈: CSV 导出丢失自定义属性", "planning", m("mira"), 23],
  [28, "todo", "high", "不稳定的 e2e: issue-dnd 在 CI 上超时", "contracts", a("orion"), 23],
  [21, "todo", "medium", "暗色模式: 任务详情侧栏的边框偏亮", "web", a("juno"), 23],
  [16, "todo", "medium", "把发票导出为 CSV", "portal", m("gang"), 23],
  [15, "todo", "medium", "收集注册表单的反馈", "portal", null, 23],
  [19, "todo", "medium", "确定客户的续约定价", "planning", null, 23],
  [9, "todo", "urgent", "清理过期的功能开关", null, null, 23],
  [4, "todo", "medium", "推出 Windows 版自动更新", "desktop", null, 23, { due: "12月25日" }],
  [5, "todo", "medium", "邀请步骤跳过了角色选择", "onboarding", null, 23],
  [7, "todo", "high", "为公开搜索接口加限流", "api", m("mira"), 23],
  [3, "todo", "medium", "原生菜单快捷键没有作用在当前窗口", "desktop", null, 23],
  [10, "todo", "none", "第四季度路线图评审纪要", null, null, 23],
  [35, "in_progress", "medium", "固定看板列的 flex-basis", "web", a("juno"), 23, { parentId: "NW-20" }],
  [20, "in_progress", "high", "拖动卡片跨组时看板列会跳动", "web", a("juno"), 23, {
    labelIds: ["bug", "design"],
    description: "把卡片从**待办**拖到**审核中**时, 列宽会偏移约 6px。在 Chrome 131, 1440px 下可复现。",
    checklist: [{ text: "复现", done: true }, { text: "修正列的 flex-basis", done: false }, { text: "补一段动效录屏", done: false }],
  }],
  [27, "in_progress", "urgent", "cloud-pool-b 上认领延迟 p95 超过 9 秒", "contracts", a("atlas"), 23],
  [26, "in_progress", "medium", "编写自托管升级指南", "portal", a("orion"), 23],
  [34, "in_progress", "medium", "拖动时测量列宽", "web", a("juno"), 23, { parentId: "NW-20" }],
  [14, "in_progress", "medium", "评审客户门户的注册流程", "portal", null, 23],
  [6, "in_progress", "medium", "衡量从注册到首个任务之间的流失", "onboarding", null, 23],
  [11, "in_progress", "medium", "切换工作区后标签页丢失滚动位置", "desktop", null, 23],
  [1, "in_progress", "high", "示例: cloud-pool-b 认领缓慢", null, null, 23],
  [31, "in_review", "low", "新手清单文案评审", "planning", a("sage"), 23],
  [23, "in_review", "medium", "收件箱: 按任务分组通知", "web", a("juno"), 23],
  [17, "in_review", "medium", "会签客户支持合同", "contracts", null, 23],
  [12, "in_review", "high", "Webhook 投递失败时按指数退避重试", "api", a("nova"), 23],
  [8, "in_review", "urgent", "cloud-pool 上认领缓慢", "api", null, 23],
  [24, "blocked", "medium", "移动端 390px: 侧栏遮住了输入框", "web", m("mira"), 23],
  [13, "blocked", "medium", "重写首次运行清单的文案", "onboarding", null, 23],
  [25, "done", "low", "v0.16 发布说明", "portal", null, 23],
  [33, "done", "medium", "键盘快捷键速查表", "web", null, 23],
  [18, "done", "medium", "把 v1 客户迁到新门户", "portalv1", null, 23],
  [32, "cancelled", "none", "旧版导出向导", null, null, 30],
];

const issues: Issue[] = ROWS.map(([num, status, priority, title, projectId, assignee, hours, extra], i) => ({
  id: `NW-${num}`,
  num,
  title,
  description: "",
  status,
  priority,
  assignee,
  projectId,
  labelIds: [],
  parentId: null,
  due: null,
  creator: m("mira"),
  createdAt: ago(hours + 2),
  updatedAt: ago(hours),
  checklist: [],
  rank: i,
  ...extra,
}));

const INBOX: [string, string, number][] = [
  ["NW-2", "worker", 1], ["NW-20", "juno", 23], ["NW-36", "juno", 23], ["NW-35", "juno", 23], ["NW-31", "sage", 23],
  ["NW-38", "atlas", 24], ["NW-37", "orion", 24], ["NW-28", "orion", 25], ["NW-21", "juno", 25], ["NW-27", "atlas", 26],
  ["NW-26", "orion", 26], ["NW-34", "juno", 27], ["NW-23", "juno", 27], ["NW-12", "nova", 28], ["NW-8", "nova", 28],
  ["NW-24", "juno", 29], ["NW-13", "sage", 29], ["NW-25", "orion", 30], ["NW-33", "juno", 30], ["NW-18", "nova", 31],
  ["NW-30", "sage", 31], ["NW-7", "nova", 32], ["NW-16", "atlas", 32],
];

export function seed(): Workspace {
  return {
    name: "北风实验室",
    prefix: "NW",
    me: "mira",
    members: [
      { id: "mira", name: "陈米拉", initials: "陈", email: "mira@northwind.dev", role: "所有者" },
      { id: "gang", name: "郭刚", initials: "郭", email: "gang@northwind.dev", role: "管理员" },
      { id: "alice", name: "艾丽", initials: "艾", email: "alice@northwind.dev", role: "成员" },
    ],
    agents: [
      { id: "atlas", name: "北辰", description: "处理桌面端的缺陷", runtime: "示例运行时", model: "—", online: false, lastActive: "今天", runs: 5, hue: 268, owner: "mira", instructions: "先复现, 再修复, 每一步都在任务里留言。" },
      { id: "worker", name: "工匠", description: "执行队列里正在运行的任务", runtime: "示例运行时", model: "—", online: false, lastActive: "今天", runs: 2, hue: 222, owner: "mira", instructions: "按顺序认领任务, 完成后把状态改为审核中。" },
      { id: "juno", name: "青鸟", description: "前端工程师, 负责网页应用的改版", runtime: "build-mac 上的 Codex", model: "—", online: false, lastActive: "1 天前", runs: 8, hue: 186, owner: "mira", instructions: "所有改动都附带截图, 并对照设计稿逐区检查。" },
      { id: "orion", name: "猎户", description: "撰写文档与发布说明", runtime: "build-mac 上的 Codex", model: "—", online: false, lastActive: "1 天前", runs: 3, hue: 250, owner: "gang", instructions: "发布说明用中文, 按新功能, 修复, 其他分组。" },
      { id: "sage", name: "松风", description: "撰写产品文案与新手引导的内容", runtime: "示例运行时", model: "—", online: false, lastActive: "1 天前", runs: 2, hue: 42, owner: "gang", instructions: "文案简短直接, 每条不超过两句。" },
      { id: "fixture", name: "应答员", description: "用预设的回答回复对话", runtime: "示例运行时", model: "—", online: false, lastActive: "1 天前", runs: 1, hue: 18, owner: "mira", instructions: "只用预设回答, 不调用工具。" },
      { id: "nova", name: "新星", description: "维护 API 的可靠性", runtime: "示例运行时", model: "—", online: false, lastActive: "1 天前", runs: 1, hue: 330, owner: "mira", instructions: "关注错误率与延迟, 超过阈值时开任务。" },
    ],
    projects: [
      { id: "web", name: "网页改版", icon: "🎨", status: "in_progress", priority: "high", lead: a("juno"), due: "2027年1月31日", description: "重做网页应用的看板, 列表与任务详情。" },
      { id: "planning", name: "内部规划", icon: "📁", status: "todo", priority: "medium", lead: null, due: null, description: "季度目标, 定价与路线图。" },
      { id: "contracts", name: "客户合同", icon: "📁", status: "in_progress", priority: "medium", lead: null, due: null, description: "与客户相关的合同与交付。" },
      { id: "portal", name: "客户门户", icon: "📁", status: "in_progress", priority: "high", lead: null, due: null, description: "客户自助门户的注册, 发票与升级。" },
      { id: "api", name: "API 可靠性", icon: "📁", status: "in_progress", priority: "urgent", lead: null, due: null, description: "限流, 重试与延迟。" },
      { id: "desktop", name: "桌面版 2.0", icon: "📁", status: "in_progress", priority: "high", lead: null, due: null, description: "新的桌面客户端。" },
      { id: "onboarding", name: "新手引导改版", icon: "📁", status: "todo", priority: "medium", lead: null, due: null, description: "首次运行清单与邀请流程。" },
      { id: "portalv1", name: "客户门户 v1", icon: "📁", status: "done", priority: "low", lead: null, due: null, description: "旧版门户, 已迁移完成。" },
    ],
    labels: [
      { id: "bug", name: "缺陷", color: "var(--mz-label-bug)" },
      { id: "design", name: "设计", color: "var(--mz-label-design)" },
      { id: "docs", name: "文档", color: "var(--mz-label-docs)" },
      { id: "perf", name: "性能", color: "var(--mz-label-perf)" },
    ],
    issues,
    activity: [
      { id: "ac1", issueId: "NW-20", actor: m("mira"), kind: "created", text: "创建了这个任务", at: ago(23) },
      { id: "ac2", issueId: "NW-20", actor: m("mira"), kind: "status", text: "状态从 待规划 改为 进行中", at: ago(23) },
      { id: "ac3", issueId: "NW-20", actor: m("mira"), kind: "comment", text: "在 1440 和 820 下都能复现。@艾丽 可以帮忙看看 Safari 吗?", at: ago(23) },
    ],
    inbox: INBOX.map(([issueId, agent, h], i) => ({ id: `in${i}`, issueId, actor: a(agent), text: "更新了状态", at: ago(h), read: i > 6, archived: false })),
    autopilots: [
      { id: "triage", name: "夜间不稳定测试分诊", agentId: "atlas", trigger: "时间表", lastRun: "18 小时前", lastOk: false, nextRun: "12月17日 02:00", enabled: true, prompt: "每晚汇总 CI 上不稳定的测试, 为每一个开任务。" },
      { id: "release", name: "每周发布说明", agentId: "orion", trigger: "时间表", lastRun: "23 小时前", lastOk: true, nextRun: "12月18日 17:00", enabled: true, prompt: "整理本周合并的 PR, 写成发布说明。" },
      { id: "digest", name: "每日收件箱摘要", agentId: "sage", trigger: "时间表", lastRun: "—", lastOk: null, nextRun: "12月16日 09:30", enabled: true, prompt: "每天早上汇总收件箱里未读的通知。" },
    ],
    chats: [
      { id: "c1", title: "为什么 cloud-pool-b 这么慢?", agentId: "atlas", messages: [
        { from: m("mira"), text: "为什么 cloud-pool-b 这么慢?", at: ago(30) },
        { from: a("atlas"), text: "收到, 我会在下一轮里接手这件事, 先看认领队列的延迟分布。", at: ago(30) },
      ] },
      { id: "c2", title: "示例: 运行时延迟报告", agentId: "fixture", messages: [
        { from: m("mira"), text: "给我一份运行时延迟报告。", at: ago(31) },
        { from: a("fixture"), text: "这是过去五次运行的延迟: 4.1s, 3.8s, 9.6s, 4.0s, 3.9s。第三次明显偏高。", at: ago(31) },
      ] },
    ],
    docs: [
      { id: "releases", title: "发布记录", folder: true, body: "" },
      { id: "playbook", title: "智能体上手手册", folder: false, body: "新智能体加入工作区后, 先阅读这份手册: 认领任务, 留言, 提交审核。" },
    ],
    squads: [
      { id: "platform", name: "平台小队", description: "API 可靠性, 运行时与 CI。新星负责分诊, 北辰与青鸟执行。", leadAgentId: "nova", agentIds: ["nova", "atlas", "juno", "orion"], creatorId: "mira" },
    ],
    skills: [
      { id: "open-pr", name: "open-pr", description: "用规范的标题和测试计划发起拉取请求。", addedBy: "mira", updated: "23 小时前" },
      { id: "triage", name: "triage-flaky-test", description: "把不稳定的测试重复跑 20 次, 然后带着失败日志开任务。", addedBy: "mira", updated: "23 小时前" },
    ],
    runtimes: [
      { id: "mac", name: "build-mac-01", detail: "macOS 15.2 · 你", agents: 2, online: false, kind: "machine" },
      { id: "fixtures", name: "示例运行时", detail: "fixture · 你", agents: 5, online: false, kind: "machine" },
    ],
    views: [
      { id: "all", name: "全部任务", icon: "check", query: "" },
      { id: "mine", name: "我的工作", icon: "user", query: "assignee=me" },
      { id: "running", name: "运行中", icon: "bot", query: "status=in_progress" },
      { id: "subscribed", name: "已订阅", icon: "bell", query: "subscribed=1" },
      { id: "review", name: "审核中", icon: "layers", query: "status=in_review" },
      { id: "urgent", name: "紧急与高优先级", icon: "layers", query: "priority=urgent,high" },
    ],
    pinned: ["NW-11", "NW-12", "NW-8", "project:desktop", "NW-27", "NW-20"],
  };
}
