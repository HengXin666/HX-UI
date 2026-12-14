import * as React from "react";
import { Check, MousePointerClick, PenLine, Sparkles, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DataTable } from "@/data/table/data-table";
import { go, type Route } from "../gallery";
import { AppShell, PageHead, Plus, useMedia } from "../parts";
import { COLUMNS, Owner, pick, PriorityText, StatusBadge, TICKETS, type Ticket } from "./tickets";

const TABS = ["全部", "待处理", "处理中", "待审阅", "已解决"] as const;

function Detail({ t, onClose }: { t: Ticket; onClose?: () => void }) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex h-[var(--top-h)] shrink-0 items-center gap-[var(--s-3)] border-b px-[var(--s-6)]">
        <span className="font-mono text-[13px] text-muted-foreground">{t.id}</span>
        <StatusBadge s={t.status} />
        <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="关闭详情" onClick={onClose}><X /></Button>
      </div>
      <div className="grid gap-[var(--s-6)] p-[var(--s-6)]">
        <h2 className="text-lg font-semibold leading-snug tracking-[-0.02em]">{t.title}</h2>
        <dl className="grid grid-cols-[96px_1fr] gap-x-[var(--s-4)] gap-y-[var(--s-3)] text-sm">
          <dt className="text-muted-foreground">客户</dt><dd>{t.customer} · {t.company}</dd>
          <dt className="text-muted-foreground">渠道</dt><dd>{t.channel}</dd>
          <dt className="text-muted-foreground">优先级</dt><dd><PriorityText p={t.priority} /></dd>
          <dt className="text-muted-foreground">负责人</dt><dd><Owner name={t.owner} /></dd>
          <dt className="text-muted-foreground">服务时限</dt><dd className="tpl-num">{t.sla}</dd>
        </dl>
        <Separator />
        <ol className="grid gap-[var(--s-6)]">
          <li className="flex gap-[var(--s-3)]">
            <Avatar className="size-8"><AvatarFallback className="text-xs">{t.customer[0]}</AvatarFallback></Avatar>
            <div className="grid min-w-0 gap-[var(--s-1)]">
              <p className="text-sm"><span className="font-medium">{t.customer}</span><span className="ml-[var(--s-2)] text-xs text-muted-foreground">{t.updated}</span></p>
              <p className="text-sm leading-relaxed text-muted-foreground">你好，我上周提交的申请到现在还没有处理结果，能帮忙看一下吗？订单号 2026-1208-5531。</p>
            </div>
          </li>
          <li className="grid gap-[var(--s-3)] rounded-[16px] border bg-muted/40 p-[var(--s-4)]">
            <div className="flex items-center gap-[var(--s-2)] text-sm font-medium"><Sparkles className="size-4" />代理草稿<Badge variant="secondary" className="ml-auto">引用 2 篇知识</Badge></div>
            <p className="text-sm leading-relaxed text-muted-foreground">您好，已查到该订单的退款在 12 月 9 日发起，银行处理通常需要 3 至 5 个工作日。我们已加急催办，预计 12 月 16 日前到账，到账后会短信通知您。</p>
            <div className="flex gap-[var(--s-2)]">
              <Button size="sm"><Check />批准发送</Button>
              <Button size="sm" variant="secondary"><PenLine />修改</Button>
            </div>
          </li>
        </ol>
      </div>
      <div className="mt-auto grid gap-[var(--s-3)] border-t p-[var(--s-6)]">
        <Textarea rows={3} placeholder="回复客户，或输入 / 调用快捷回复" aria-label="回复" />
        <div className="flex justify-end gap-[var(--s-2)]">
          <Button variant="ghost" size="sm">内部备注</Button>
          <Button size="sm">发送回复</Button>
        </div>
      </div>
    </div>
  );
}

export function ListPage({ route }: { route: Route }) {
  const wide = useMedia("(min-width: 1280px)");
  const mid = useMedia("(min-width: 768px)") && !wide;
  const status = (route.query.get("status") ?? "全部") as (typeof TABS)[number];
  const [prio, setPrio] = React.useState("all");
  const id = route.query.get("id");
  const sel = TICKETS.find((t) => t.id === id) ?? null;
  const data = TICKETS.filter((t) => (status === "全部" || t.status === status) && (prio === "all" || t.priority === prio));
  const open = (t: Ticket | null) => go("list", { id: t?.id ?? null });
  return (
    <AppShell active="list" crumbs={["北辰科技", "工单"]} actions={<Button size="sm"><Plus />新建工单</Button>}>
      <div className="flex h-full min-h-0">
        <div className="min-w-0 flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 gap-[var(--s-6)] px-[var(--gutter)] py-[var(--s-8)] sm:px-[var(--s-8)]">
            <PageHead title="工单" desc="共 128 张，12 张待处理，平均 4 分钟首次响应" />
            <Tabs value={status} onValueChange={(v) => go("list", { status: v === "全部" ? null : v })}>
              <div className="tpl-scroll -mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] sm:mx-0 sm:px-0">
                <TabsList variant="line">
                  {TABS.map((s) => (
                    <TabsTrigger key={s} value={s}>{s}<span className="tpl-num text-xs text-muted-foreground">{s === "全部" ? TICKETS.length : TICKETS.filter((t) => t.status === s).length}</span></TabsTrigger>
                  ))}
                </TabsList>
              </div>
            </Tabs>
            <DataTable
              data={data}
              columns={wide ? pick(COLUMNS, ["company", "owner"]) : mid ? pick(COLUMNS, ["id", "company", "owner", "priority"]) : COLUMNS}
              searchable
              searchPlaceholder="搜索主题、客户或编号…"
              pageSize={10}
              aria-label="工单列表"
              onRowClick={open}
              toolbar={
                <Select value={prio} onValueChange={setPrio}>
                  <SelectTrigger size="sm" aria-label="优先级" className="w-[128px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部优先级</SelectItem>
                    {["紧急", "高", "中", "低"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              }
            />
          </div>
        </div>
        {wide && (
          <aside aria-label="工单详情" className="w-[400px] shrink-0 overflow-y-auto border-l bg-sidebar/40">
            {sel ? (
              <Detail t={sel} onClose={() => open(null)} />
            ) : (
              <Empty size="page" className="h-full">
                <EmptyMedia variant="icon"><MousePointerClick /></EmptyMedia>
                <EmptyTitle>选择一张工单</EmptyTitle>
                <EmptyDescription>点击左侧任意一行，在这里查看对话和代理草稿</EmptyDescription>
              </Empty>
            )}
          </aside>
        )}
      </div>
      {!wide && (
        <Sheet open={!!sel} onOpenChange={(o) => !o && open(null)}>
          <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-[440px] [&>button]:hidden">
            <SheetTitle className="sr-only">{sel?.title ?? "工单详情"}</SheetTitle>
            <SheetDescription className="sr-only">工单对话与代理草稿</SheetDescription>
            {sel && <Detail t={sel} onClose={() => open(null)} />}
          </SheetContent>
        </Sheet>
      )}
    </AppShell>
  );
}
