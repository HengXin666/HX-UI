import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AreaTrend } from "@/data/charts/area-trend";
import { StatTile } from "@/data/charts/stat-tile";
import { cn } from "@/lib/utils";
import { TREND } from "./product-copy";

const ROWS = [
  { t: "退款进度查询", who: "林", tag: "代理已回复", on: true },
  { t: "发票抬头修改", who: "许", tag: "待审阅" },
  { t: "API 限流报错 429", who: "周", tag: "处理中" },
  { t: "企业版私有部署报价", who: "沈", tag: "待审阅" },
  { t: "物流单号无法查询", who: "陈", tag: "代理已回复" },
  { t: "子账号权限配置", who: "唐", tag: "处理中" },
];

/* Product shot built from live components inside a window frame */
export function HeroShot() {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex h-10 items-center gap-[var(--s-2)] border-b px-[var(--s-4)]">
        {[0, 1, 2].map((i) => <span key={i} aria-hidden className="size-2.5 rounded-full bg-foreground/15" />)}
        <span className="mx-auto text-xs text-muted-foreground">北辰 · 工单</span>
      </div>
      <div className="grid grid-cols-1 md:h-[480px] md:grid-cols-[280px_1fr]">
        <ul className="hidden border-r p-[var(--s-2)] md:block">
          {ROWS.map((r) => (
            <li key={r.t} className={cn("flex items-center gap-[var(--s-3)] rounded-[12px] px-[var(--s-3)] py-[var(--s-3)]", r.on && "bg-foreground/[0.06]")}>
              <Avatar className="size-7"><AvatarFallback className="text-[11px]">{r.who}</AvatarFallback></Avatar>
              <span className="grid min-w-0 flex-1 gap-[2px]">
                <span className="truncate text-sm">{r.t}</span>
                <span className="truncate text-xs text-muted-foreground">{r.tag}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="grid min-w-0 grid-cols-1 content-start gap-[var(--s-4)] p-[var(--s-4)] sm:p-[var(--s-6)]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">近 14 天</span>
            <Badge variant="secondary" dot="success">实时</Badge>
          </div>
          <div className="grid grid-cols-2 gap-[var(--s-3)] lg:grid-cols-3">
            <StatTile label="新建工单" value="2,860" extra="+12%" values={[12, 14, 13, 16, 18, 11, 10, 17, 19, 18, 21, 23]} color="var(--chart-1)" />
            <StatTile label="代理闭环" value="62%" extra="+6%" values={[40, 44, 46, 48, 50, 47, 46, 52, 55, 56, 60, 62]} color="var(--chart-2)" />
            <StatTile label="首次响应" value="4 分" extra="-38%" values={[9, 8, 8, 7, 7, 6, 6, 6, 5, 5, 4, 4]} color="var(--chart-3)" className="hidden lg:flex" />
          </div>
          <AreaTrend data={TREND} x="d" series={[{ key: "v", label: "本期" }, { key: "p", label: "上期" }]} height={240} />
        </div>
      </div>
    </Card>
  );
}
