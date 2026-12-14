import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { ColumnDef } from "@/data/table/data-table";

export type Status = "待处理" | "处理中" | "待审阅" | "已解决";
export type Priority = "紧急" | "高" | "中" | "低";
export interface Ticket { id: string; title: string; customer: string; company: string; channel: string; status: Status; priority: Priority; owner: string; updated: string; sla: string }

const raw: [string, string, string, string, Status, Priority, string, string, string][] = [
  ["退款进度查询，订单已超过 7 天未到账", "陈思远", "云杉物流", "邮件", "待审阅", "高", "林知夏", "3 分钟前", "剩 1 小时"],
  ["API 调用返回 429，峰值时段限流", "周屿", "星舟出行", "网页", "处理中", "紧急", "周明朗", "12 分钟前", "剩 20 分钟"],
  ["企业版私有部署报价与交付周期", "沈清禾", "白鹭金融", "电话", "待处理", "中", "许嘉言", "28 分钟前", "剩 6 小时"],
  ["发票抬头需要改为分公司", "唐一宁", "青柠零售", "微信", "已解决", "低", "林知夏", "1 小时前", "已达成"],
  ["子账号无法查看共享知识库", "许鹿", "远山教育", "网页", "处理中", "高", "周明朗", "1 小时前", "剩 3 小时"],
  ["物流单号在小程序里查不到", "陈默", "拾光文旅", "微信", "待审阅", "中", "许嘉言", "2 小时前", "剩 4 小时"],
  ["单点登录配置后部分成员登录失败", "韩青", "白鹭金融", "邮件", "待处理", "紧急", "林知夏", "2 小时前", "剩 40 分钟"],
  ["希望导出上季度全部工单记录", "宋晚", "云杉物流", "邮件", "已解决", "低", "周明朗", "3 小时前", "已达成"],
  ["代理回复语气过于正式，想调整", "白露", "青柠零售", "网页", "处理中", "中", "许嘉言", "4 小时前", "剩 5 小时"],
  ["Webhook 重试策略说明", "江禾", "星舟出行", "邮件", "待处理", "低", "林知夏", "5 小时前", "剩 1 天"],
  ["续费合同需要盖章版本", "顾北", "远山教育", "电话", "已解决", "中", "周明朗", "昨天", "已达成"],
  ["夜间时段自动接待未生效", "林深", "拾光文旅", "网页", "待审阅", "高", "许嘉言", "昨天", "剩 2 小时"],
];

export const TICKETS: Ticket[] = raw.map(([title, customer, company, channel, status, priority, owner, updated, sla], i) => ({
  id: `BC-${2481 - i}`, title, customer, company, channel, status, priority, owner, updated, sla,
}));

export const STATUS_DOT: Record<Status, "warning" | "info" | "muted" | "success"> = { 待处理: "warning", 处理中: "info", 待审阅: "muted", 已解决: "success" };

export function StatusBadge({ s }: { s: Status }) {
  return <Badge variant="outline" dot={STATUS_DOT[s]}>{s}</Badge>;
}

export function PriorityText({ p }: { p: Priority }) {
  const tone = p === "紧急" ? "text-destructive" : p === "高" ? "text-warning" : "text-muted-foreground";
  return <span className={`text-[13px] ${tone}`}>{p}</span>;
}

export function Owner({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-[var(--s-2)]">
      <Avatar className="size-6"><AvatarFallback className="text-[11px]">{name[0]}</AvatarFallback></Avatar>
      <span className="truncate">{name}</span>
    </span>
  );
}

/* Column sets by available width: the shell's sidebar eats space that viewport breakpoints cannot see */
export function pick(cols: ColumnDef<Ticket, any>[], drop: string[]) {
  return cols.filter((c) => !drop.includes((c as { accessorKey?: string }).accessorKey ?? ""));
}

export const COLUMNS: ColumnDef<Ticket, any>[] = [
  { accessorKey: "id", header: "编号", meta: { width: 96, className: "font-mono text-[13px] text-muted-foreground", hideBelow: "md" } },
  { accessorKey: "title", header: "主题", cell: ({ row }) => <span className="line-clamp-1 font-medium">{row.original.title}</span> },
  { accessorKey: "company", header: "客户", meta: { width: 120, hideBelow: "md" } },
  { accessorKey: "status", header: "状态", meta: { width: 112 }, cell: ({ row }) => <StatusBadge s={row.original.status} /> },
  { accessorKey: "priority", header: "优先级", meta: { width: 88, hideBelow: "sm" }, cell: ({ row }) => <PriorityText p={row.original.priority} /> },
  { accessorKey: "owner", header: "负责人", meta: { width: 128, hideBelow: "md" }, cell: ({ row }) => <Owner name={row.original.owner} /> },
  { accessorKey: "updated", header: "更新", meta: { width: 104, align: "right", className: "text-muted-foreground", hideBelow: "sm" } },
];
