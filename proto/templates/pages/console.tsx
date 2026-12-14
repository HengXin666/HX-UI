import * as React from "react";
import { ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AreaTrend } from "@/data/charts/area-trend";
import { Donut } from "@/data/charts/donut";
import { Sparkline } from "@/data/charts/sparkline";
import { DataTable } from "@/data/table/data-table";
import { cn } from "@/lib/utils";
import { AppShell, appBody, PageHead, Plus, useMedia } from "../parts";
import { TREND } from "./product-copy";
import { COLUMNS, pick, TICKETS } from "./tickets";

const STATS = [
  { label: "新建工单", value: "2,860", delta: "+12.4%", up: true, good: true, spark: [18, 22, 19, 24, 26, 21, 20, 27, 30, 29, 33, 35] },
  { label: "代理闭环率", value: "62.1%", delta: "+6.2%", up: true, good: true, spark: [44, 46, 47, 49, 50, 49, 52, 54, 55, 58, 60, 62] },
  { label: "平均首次响应", value: "4 分 12 秒", delta: "-38%", up: false, good: true, spark: [12, 11, 10, 10, 9, 8, 8, 7, 6, 5, 5, 4] },
  { label: "客户满意度", value: "4.82", delta: "-0.03", up: false, good: false, spark: [4.7, 4.8, 4.85, 4.83, 4.86, 4.84, 4.82, 4.85, 4.86, 4.84, 4.83, 4.82] },
];

const CHANNELS = [
  { key: "web", label: "网页", value: 1180 },
  { key: "mail", label: "邮件", value: 820 },
  { key: "wx", label: "微信", value: 610 },
  { key: "tel", label: "电话", value: 250 },
];

function Stat({ s }: { s: (typeof STATS)[number] }) {
  const Icon = s.up ? ArrowUpRight : ArrowDownRight;
  return (
    <Card className="min-w-0 gap-[var(--s-3)] p-[var(--s-4)] sm:p-[var(--s-6)]">
      <div className="flex items-center justify-between gap-[var(--s-2)] text-[13px] text-muted-foreground sm:text-sm">
        <span className="truncate">{s.label}</span>
        <span className={cn("inline-flex items-center gap-[2px] text-xs tpl-num", s.good ? "text-success" : "text-destructive")}><Icon className="size-3.5" />{s.delta}</span>
      </div>
      <div className="tpl-num truncate text-[22px] font-semibold leading-none sm:text-[28px]">{s.value}</div>
      <Sparkline values={s.spark} height={32} color={s.good ? "var(--success)" : "var(--destructive)"} />
    </Card>
  );
}

export function ConsolePage() {
  const [range, setRange] = React.useState("14");
  const roomy = useMedia("(min-width: 1280px)");
  const mid = useMedia("(min-width: 768px)") && !roomy;
  return (
    <AppShell active="console" crumbs={["北辰科技", "概览"]} actions={<Button size="sm"><Plus />新建工单</Button>}>
      <div className={cn(appBody, "grid grid-cols-1 gap-[var(--s-8)]")}>
        <PageHead
          title="下午好，知夏"
          desc="今天有 7 张工单等待你审阅，2 张即将超出服务时限"
          actions={
            <>
              <ToggleGroup type="single" size="sm" value={range} onValueChange={(v) => v && setRange(v)} aria-label="时间范围">
                <ToggleGroupItem value="7" className="px-[var(--s-3)]">7 天</ToggleGroupItem>
                <ToggleGroupItem value="14" className="px-[var(--s-3)]">14 天</ToggleGroupItem>
                <ToggleGroupItem value="90" className="px-[var(--s-3)]">90 天</ToggleGroupItem>
              </ToggleGroup>
              <Button variant="secondary" size="sm"><Download />导出</Button>
            </>
          }
        />
        <div className="grid grid-cols-2 gap-[var(--s-3)] sm:gap-[var(--s-4)] xl:grid-cols-4">{STATS.map((s) => <Stat key={s.label} s={s} />)}</div>
        <div className="grid grid-cols-1 gap-[var(--s-4)] xl:grid-cols-[2fr_1fr]">
          <Card className="min-w-0 gap-[var(--s-4)]">
            <CardHeader>
              <CardTitle>工单量趋势</CardTitle>
              <CardDescription>本期与上期对比，按天统计</CardDescription>
              <CardAction><Badge variant="secondary">较上期 +14%</Badge></CardAction>
            </CardHeader>
            <CardContent><AreaTrend data={TREND} x="d" series={[{ key: "v", label: "本期" }, { key: "p", label: "上期" }]} height={260} /></CardContent>
          </Card>
          <Card className="min-w-0 gap-[var(--s-4)]">
            <CardHeader>
              <CardTitle>渠道分布</CardTitle>
              <CardDescription>近 {range} 天新建工单来源</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col items-center justify-center gap-[var(--s-6)]">
              <Donut data={CHANNELS} center="2,860" centerLabel="工单" size={200} />
              <ul className="grid w-full grid-cols-2 gap-x-[var(--s-6)] gap-y-[var(--s-2)] text-sm">
                {CHANNELS.map((c, i) => (
                  <li key={c.key} className="flex items-center gap-[var(--s-2)]">
                    <span aria-hidden className="size-2 rounded-full" style={{ background: `var(--chart-${i + 1})` }} />
                    <span className="text-muted-foreground">{c.label}</span>
                    <span className="tpl-num ml-auto">{c.value.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
        <section className="grid grid-cols-1 gap-[var(--s-4)]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">最近工单</h2>
            <Button variant="ghost" size="sm" asChild><a href="#/list">查看全部</a></Button>
          </div>
          <DataTable data={TICKETS.slice(0, 6)} columns={mid ? pick(COLUMNS, ["id", "company", "owner", "priority"]) : COLUMNS} pageSize={6} aria-label="最近工单" onRowClick={(t) => (window.location.hash = `/list?id=${t.id}`)} />
        </section>
      </div>
    </AppShell>
  );
}
