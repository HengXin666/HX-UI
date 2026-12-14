import * as React from "react";
import { ArrowRight, Check, Menu } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { BarCompare } from "@/data/charts/bar-compare";
import { cn } from "@/lib/utils";
import { Logo } from "../parts";
import { FAQ, FOOTER, LOGOS, PLANS, WEEKLY } from "./product-copy";
import { HeroShot } from "./product-shot";

const NAV = ["产品", "解决方案", "客户", "文档", "价格"];

function Nav() {
  return (
    <header className="sticky top-[var(--bar-h)] z-40 border-b bg-background/80 backdrop-blur-xl">
      <nav aria-label="主导航" className="tpl-wrap flex h-[var(--nav-h)] items-center gap-[var(--s-8)]">
        <Logo />
        <div className="hidden items-center gap-[var(--s-1)] md:flex">
          {NAV.map((n) => <Button key={n} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" asChild><a href="#pricing">{n}</a></Button>)}
        </div>
        <div className="ml-auto flex items-center gap-[var(--s-2)]">
          <Button variant="ghost" size="sm" className="hidden sm:inline-flex" asChild><a href="#/auth">登录</a></Button>
          <Button size="sm" asChild><a href="#/auth?tab=register">免费开始</a></Button>
          <Button variant="ghost" size="icon-sm" aria-label="菜单" className="md:hidden"><Menu /></Button>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section className="tpl-wrap pt-[var(--section)]">
      <Badge variant="outline" dot="success">北辰 2.0 · 代理工作台上线</Badge>
      <h1 className="tpl-display mt-[var(--s-6)]">
        团队的 AI 工作台<span className="block text-muted-foreground">需求、知识与代理同处协作</span>
      </h1>
      <p className="tpl-lead mt-[var(--s-6)] max-w-[var(--w-prose)]">北辰把工单、知识库和 AI 代理放进一个安静的界面。代理先读懂上下文再动手，团队只需要审阅和决定。</p>
      <div className="mt-[var(--s-8)] flex flex-wrap items-center gap-[var(--s-3)]">
        <Button size="lg" asChild><a href="#/auth?tab=register">免费开始</a></Button>
        <Button size="lg" variant="secondary">预约演示<ArrowRight /></Button>
        <span className="text-sm text-muted-foreground">无需信用卡 · 团队版免费试用 14 天</span>
      </div>
      <div className="mt-[var(--s-16)]"><HeroShot /></div>
    </section>
  );
}

function Logos() {
  return (
    <section className="tpl-wrap pt-[var(--section)]">
      <p className="tpl-eyebrow text-center">超过 3,000 支团队每天在北辰上协作</p>
      <ul className="mt-[var(--s-8)] grid grid-cols-3 gap-[var(--s-6)] sm:grid-cols-6">
        {LOGOS.map((l) => <li key={l} className="text-center text-[17px] font-semibold tracking-[-0.02em] text-muted-foreground/80">{l}</li>)}
      </ul>
    </section>
  );
}

function FeatureVisual({ i }: { i: number }) {
  const [auto, setAuto] = React.useState([true, true, false]);
  if (i === 0)
    return (
      <ul className="grid gap-[var(--s-2)] p-[var(--s-6)]">
        {[["退款进度查询", "客户成功", "林"], ["API 限流报错", "技术支持", "周"], ["企业版报价", "售前咨询", "许"]].map(([t, team, a]) => (
          <li key={t} className="flex items-center gap-[var(--s-3)] rounded-[12px] border bg-card px-[var(--s-3)] py-[var(--s-2)] text-sm">
            <Avatar className="size-6"><AvatarFallback className="text-[11px]">{a}</AvatarFallback></Avatar>
            <span className="min-w-0 flex-1 truncate">{t}</span>
            <Badge variant="secondary">{team}</Badge>
          </li>
        ))}
      </ul>
    );
  if (i === 1)
    return (
      <div className="grid gap-[var(--s-3)] p-[var(--s-6)] text-sm">
        <p className="ml-auto max-w-[80%] rounded-[16px] bg-foreground/[0.08] px-[var(--s-3)] py-[var(--s-2)]">企业版支持私有部署吗？</p>
        <p className="max-w-[90%] leading-relaxed text-muted-foreground">支持。企业版可部署在你的云账号内，数据不出域。<span className="text-foreground">[1]</span></p>
        <div className="flex gap-[var(--s-2)]"><Badge variant="outline">部署指南</Badge><Badge variant="outline">安全白皮书</Badge></div>
      </div>
    );
  return (
    <ul className="grid gap-[var(--s-2)] p-[var(--s-6)]">
      {["新工单自动分类", "超时自动升级", "夜间由代理接待"].map((t, k) => (
        <li key={t} className="flex items-center justify-between rounded-[12px] border bg-card px-[var(--s-3)] py-[var(--s-2)] text-sm">
          {t}
          <Switch size="sm" checked={auto[k]} onCheckedChange={(v) => setAuto((a) => a.map((x, j) => (j === k ? v : x)))} aria-label={t} />
        </li>
      ))}
    </ul>
  );
}

const FEATURES = [
  ["智能分派", "代理读完工单再交给最合适的人，平均首次响应缩短到 4 分钟。"],
  ["有出处的回答", "每一句回答都能追溯到知识库原文，审阅一眼就能确认。"],
  ["可控的自动化", "规则用开关描述，随时暂停，所有动作都留有记录。"],
];

function Features() {
  return (
    <section className="tpl-wrap pt-[var(--section)]">
      <h2 className="tpl-h2 max-w-[20ch]">一个工作台<span className="block text-muted-foreground">替代五个散落的工具</span></h2>
      <div className="mt-[var(--s-12)] grid grid-cols-1 gap-[var(--s-4)] lg:grid-cols-3">
        {FEATURES.map(([t, d], i) => (
          <Card key={t} className="gap-0 overflow-hidden py-0">
            <div className="h-[200px] border-b bg-muted/30"><FeatureVisual i={i} /></div>
            <p className="p-[var(--s-6)] text-[15px] leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">{t}。</span>{d}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}

function Metrics() {
  return (
    <section className="tpl-wrap pt-[var(--section)]">
      <div className="grid grid-cols-1 items-center gap-[var(--s-12)] lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="tpl-eyebrow">运营洞察</p>
          <h2 className="tpl-h2 mt-[var(--s-3)]">每一周都看得见的提升</h2>
          <p className="tpl-lead mt-[var(--s-4)] max-w-[44ch]">北辰按团队、渠道和代理统计解决率与耗时，周报自动送到负责人邮箱。</p>
          <dl className="mt-[var(--s-8)] grid grid-cols-3 gap-[var(--s-6)] border-t pt-[var(--s-6)]">
            {[["62%", "工单由代理闭环"], ["4 分", "平均首次响应"], ["4.8", "客户满意度"]].map(([v, k]) => (
              <div key={k}><dt className="text-[13px] text-muted-foreground">{k}</dt><dd className="tpl-num mt-[var(--s-1)] text-[32px] font-semibold leading-tight">{v}</dd></div>
            ))}
          </dl>
        </div>
        <Card className="gap-[var(--s-4)] p-[var(--s-6)]">
          <div className="flex items-center justify-between"><span className="text-sm font-medium">本周解决量</span><Badge variant="secondary">较上周 +18%</Badge></div>
          <BarCompare data={WEEKLY} x="day" series={[{ key: "agent", label: "代理" }, { key: "human", label: "人工" }]} stacked height={240} />
        </Card>
      </div>
    </section>
  );
}

function Pricing() {
  const [yearly, setYearly] = React.useState(true);
  return (
    <section id="pricing" className="tpl-wrap pt-[var(--section)]">
      <div className="flex flex-col gap-[var(--s-6)] md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="tpl-h2">简单透明的价格</h2>
          <p className="tpl-lead mt-[var(--s-3)]">按席位计费，代理用量包含在套餐内。</p>
        </div>
        <ToggleGroup type="single" value={yearly ? "y" : "m"} onValueChange={(v) => v && setYearly(v === "y")} aria-label="计费周期">
          <ToggleGroupItem value="m" className="px-[var(--s-4)]">按月</ToggleGroupItem>
          <ToggleGroupItem value="y" className="px-[var(--s-4)]">按年<span className="text-xs text-success">省 20%</span></ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="mt-[var(--s-12)] grid grid-cols-1 gap-[var(--s-4)] lg:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.name} className={cn("gap-0 p-[var(--s-8)]", p.featured && "border-foreground/20")}>
            <div className="flex h-6 items-center justify-between"><h3 className="text-base font-semibold">{p.name}</h3>{p.featured && <Badge>最受欢迎</Badge>}</div>
            <p className="mt-[var(--s-2)] text-sm text-muted-foreground">{p.blurb}</p>
            <p className="mt-[var(--s-6)] flex items-baseline gap-[var(--s-2)]">
              <span className="tpl-num text-[40px] font-semibold leading-none">{p.price == null ? "定制" : `¥${yearly ? Math.round(p.price * 0.8) : p.price}`}</span>
              <span className="text-sm text-muted-foreground">{p.price == null ? "按需报价" : "每席位 / 月"}</span>
            </p>
            <ul className="mt-[var(--s-6)] mb-[var(--s-8)] grid flex-1 content-start gap-[var(--s-3)] border-t pt-[var(--s-6)] text-sm">
              {p.features.map((f) => <li key={f} className="flex items-center gap-[var(--s-3)]"><Check className="size-4 text-muted-foreground" />{f}</li>)}
            </ul>
            <Button variant={p.featured ? "default" : "secondary"} className="w-full">{p.cta}</Button>
          </Card>
        ))}
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="tpl-wrap pt-[var(--section)]">
      <div className="grid grid-cols-1 gap-[var(--s-8)] lg:grid-cols-[1fr_1.6fr] lg:gap-[var(--s-16)]">
        <div>
          <h2 className="tpl-h2">常见问题</h2>
          <p className="tpl-lead mt-[var(--s-3)]">没有找到答案？</p>
          <Button variant="link" className="mt-[var(--s-2)] h-auto px-0!">联系销售团队<ArrowRight /></Button>
        </div>
        <Accordion type="single" collapsible defaultValue="0" className="border-t">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={String(i)}>
              <AccordionTrigger className="py-[var(--s-6)] text-[15px]">{f.q}</AccordionTrigger>
              <AccordionContent className="pb-[var(--s-6)] text-[15px] leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section className="tpl-wrap py-[var(--section)]">
      <Card className="items-center gap-0 px-[var(--s-6)] py-[var(--s-16)] text-center">
        <h2 className="tpl-h2 max-w-[16ch]">今天就让团队快一步</h2>
        <p className="tpl-lead mt-[var(--s-4)] max-w-[40ch]">十分钟接入现有渠道，第一周就能看到变化。</p>
        <div className="mt-[var(--s-8)] flex flex-wrap justify-center gap-[var(--s-3)]">
          <Button size="lg" asChild><a href="#/auth?tab=register">免费开始</a></Button>
          <Button size="lg" variant="secondary">预约演示</Button>
        </div>
      </Card>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t">
      <div className="tpl-wrap grid grid-cols-2 gap-x-[var(--s-6)] gap-y-[var(--s-12)] py-[var(--s-16)] lg:grid-cols-[1.6fr_repeat(4,1fr)]">
        <div className="col-span-2 grid content-start gap-[var(--s-3)] lg:col-span-1">
          <Logo />
          <p className="max-w-[28ch] text-sm text-muted-foreground">面向服务团队的 AI 工作台。</p>
        </div>
        {FOOTER.map((c) => (
          <div key={c.title}>
            <h3 className="text-sm font-medium">{c.title}</h3>
            <ul className="mt-[var(--s-4)] grid gap-[var(--s-3)] text-sm text-muted-foreground">{c.links.map((l) => <li key={l}><a href="#pricing" className="transition-colors hover:text-foreground">{l}</a></li>)}</ul>
          </div>
        ))}
      </div>
      <Separator />
      <div className="tpl-wrap flex flex-col gap-[var(--s-2)] py-[var(--s-6)] text-[13px] text-muted-foreground sm:flex-row sm:justify-between">
        <span>© 2026 北辰科技有限公司</span>
        <span>沪ICP备 2026000000 号 · 隐私政策 · 服务条款</span>
      </div>
    </footer>
  );
}

export function ProductPage() {
  return (
    <div>
      <Nav />
      <main>
        <Hero />
        <Logos />
        <Features />
        <Metrics />
        <Pricing />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
