import { useState } from "react";
import { ArrowRight, Check, Zap } from "lucide-react";
import { DistortionTransition } from "@/effects/distortion-transition";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spin } from "@/components/ui/spin";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { BALANCES, BRAND, CRYPTO, FAQ, FEATURES, FOOTER, HERO, NAV, PLANS, PRICING, QUOTE, RULE, TRANSFER, price, type Billing, type Feature } from "./copy";
import { useCycle } from "./cycle";

const wrap = "mx-auto w-full max-w-[1120px] px-5 sm:px-8";
const h2 = "text-3xl font-semibold tracking-tight sm:text-4xl";
const OCEAN = ["var(--spectrum-5)", "var(--spectrum-6)", "var(--spectrum-6)"];
const label = { opacity: "var(--hx-distort-label, 1)", transition: "opacity 160ms ease" } as const;

function Logo() {
  return (
    <span className="flex items-center gap-2 font-semibold">
      <span aria-hidden className="grid size-6 place-items-center rounded-md bg-primary"><span className="size-2.5 rotate-45 rounded-[2px] bg-primary-foreground" /></span>
      {BRAND}
    </span>
  );
}

function Transfer() {
  const [sent, setSent] = useState(false);
  return (
    <DistortionTransition
      state={sent}
      className="w-full rounded-xl border bg-card p-4 text-card-foreground shadow-sm"
      footer={<Button className="mt-4 w-full" onClick={() => setSent((s) => !s)}><span style={label}>{sent ? "Done" : "Confirm"}</span></Button>}
    >
      <div className="flex flex-col items-center gap-1 pt-2 pb-4">
        <Avatar className="mb-2 size-11">
          <AvatarFallback className={cn(sent && "bg-success text-white")}>{sent ? <Check className="size-5" /> : TRANSFER.initials}</AvatarFallback>
        </Avatar>
        <span className="text-sm text-muted-foreground">{sent ? "Sent to" : "Sending to"} <b className="font-medium text-foreground">{TRANSFER.to}</b></span>
        <span className="text-3xl font-semibold tabular-nums">{TRANSFER.amount}</span>
      </div>
      <dl className="rounded-lg border px-3 text-sm">
        {TRANSFER.rows(sent).map(([k, v]) => (
          <div key={k} className="flex justify-between border-b py-2.5 last:border-0">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </DistortionTransition>
  );
}

function Crypto() {
  const sent = useCycle(2600, 3200);
  return (
    <DistortionTransition sweep="wipe" palette={OCEAN} state={sent} className="w-full rounded-xl border bg-card text-card-foreground shadow-sm">
      <div className="flex items-center gap-3 p-3">
        <Avatar className="size-10">
          <AvatarFallback className={cn(!sent && "bg-[#2775ca] text-white")}>{sent ? <Check className="size-5" /> : "$"}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-medium">{sent ? "Sent" : "Sending"} {CRYPTO.amount}</p>
          <p className="truncate text-sm text-muted-foreground">{CRYPTO.to}</p>
        </div>
        {sent ? <Button variant="secondary" size="sm">View</Button> : <Spin size="sm" label="Sending" />}
      </div>
    </DistortionTransition>
  );
}

function Balances() {
  const [code, setCode] = useState(BALANCES[0].code);
  const b = BALANCES.find((x) => x.code === code) ?? BALANCES[0];
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Total balance</span><Badge variant="secondary">{b.change}</Badge></div>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{b.amount} {b.code}</p>
      </div>
      <ToggleGroup type="single" variant="outline" size="sm" value={code} onValueChange={(v) => v && setCode(v)} aria-label="Currency" className="w-full">
        {BALANCES.map((x) => <ToggleGroupItem key={x.code} value={x.code} className="flex-1">{x.code}</ToggleGroupItem>)}
      </ToggleGroup>
    </div>
  );
}

function Arrival() {
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <p className="flex items-baseline gap-2"><span className="text-4xl font-semibold tabular-nums">8.2s</span><span className="text-sm text-muted-foreground">median arrival</span></p>
      <ol className="grid gap-2 text-sm">
        {[["Initiated", "9:41:02"], ["Cleared", "9:41:06"], ["Arrived", "9:41:10"]].map(([k, t], i) => (
          <li key={k} className="flex items-center gap-2.5">
            <span className={cn("size-1.5 rounded-full", i === 2 ? "bg-success" : "bg-muted-foreground/50")} />
            {k}<span className="ml-auto text-muted-foreground tabular-nums">{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Approval() {
  const [on, setOn] = useState(true);
  return (
    <div className="flex h-full flex-col justify-between gap-3 p-4">
      <div className="flex items-center gap-3 rounded-lg border p-3">
        <div className="min-w-0 flex-1">
          <Label htmlFor="n-rule">{RULE.title}</Label>
          <p className="text-xs text-muted-foreground">{RULE.detail}</p>
        </div>
        <Switch id="n-rule" checked={on} onCheckedChange={setOn} />
      </div>
      <div className="flex items-center gap-3 text-sm">
        <Avatar className="size-8"><AvatarFallback className="text-xs">LL</AvatarFallback></Avatar>
        <div className="leading-tight">
          <p>Lumen Labs <span className="text-muted-foreground tabular-nums">$7,400.00</span></p>
          <p className="text-xs text-muted-foreground">{on ? "Waiting for Alex to approve" : "Sent, arrives in seconds"}</p>
        </div>
      </div>
    </div>
  );
}

const VISUALS = [Arrival, Balances, Approval];

function FeatureCard({ f, i }: { f: Feature; i: number }) {
  const Visual = VISUALS[i];
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="h-[200px] border-b bg-muted/30"><Visual /></div>
      <CardHeader className="py-6">
        <CardTitle>{f.title}</CardTitle>
        <CardDescription>{f.body}</CardDescription>
      </CardHeader>
    </Card>
  );
}

export function NativePage() {
  const [sent, setSent] = useState(false);
  const [billing, setBilling] = useState<Billing>("yearly");
  return (
    <div className="dark min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <nav aria-label="Main" className={cn(wrap, "flex h-16 items-center gap-6")}>
          <Logo />
          <div className="hidden items-center md:flex">
            {NAV.map((n) => <Button key={n} variant="ghost" size="sm" asChild><a href="#pricing">{n}</a></Button>)}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Sign in</Button>
            <Button size="sm">{HERO.primary}</Button>
          </div>
        </nav>
      </header>

      <section className={cn(wrap, "grid items-center gap-14 pt-16 pb-20 sm:pt-24 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pb-28")}>
        <div className="flex flex-col items-start">
          <Badge variant="outline" dot="success">{HERO.eyebrow}</Badge>
          <h1 className="mt-6 max-w-[12ch] text-5xl font-bold tracking-tight sm:text-6xl">{HERO.title}</h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground">{HERO.body}</p>
          <form className="mt-8 flex w-full max-w-[440px] flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
            <Input type="email" required size="lg" aria-label={HERO.email} placeholder={HERO.email} onChange={() => setSent(false)} />
            <Button type="submit" size="lg">{sent ? HERO.done : HERO.primary}</Button>
          </form>
          <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
            <span>{HERO.note}</span>
            <Button variant="link" size="sm" className="h-auto px-0">{HERO.secondary}<ArrowRight /></Button>
          </div>
        </div>
        <div className="mx-auto grid w-full max-w-[380px] gap-4">
          <Crypto />
          <div className="px-4 sm:px-6"><Transfer /></div>
        </div>
      </section>

      <section aria-labelledby="n-features" className={cn(wrap, "py-20 sm:py-28")}>
        <h2 id="n-features" className={cn(h2, "max-w-[18ch]")}>Built for the way money actually moves</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">{FEATURES.map((f, i) => <FeatureCard key={f.title} f={f} i={i} />)}</div>
      </section>

      <section id="pricing" aria-labelledby="n-pricing" className={cn(wrap, "py-20 sm:py-28")}>
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 id="n-pricing" className={h2}>{PRICING.title}</h2>
            <p className="mt-3 text-lg text-muted-foreground">{PRICING.body}</p>
          </div>
          <ToggleGroup type="single" variant="outline" value={billing} onValueChange={(v) => v && setBilling(v as Billing)} aria-label="Billing period">
            <ToggleGroupItem value="monthly" className="px-4">Monthly</ToggleGroupItem>
            <ToggleGroupItem value="yearly" className="px-4">Yearly <span className="text-xs text-success">{PRICING.yearlyNote}</span></ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {PLANS.map((p) => (
            <Card key={p.name} className={cn(p.featured && "border-primary")}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">{p.name}{p.featured && <Badge><Zap />Most popular</Badge>}</CardTitle>
                <CardDescription>{p.blurb}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="flex items-baseline gap-1.5"><span className="text-4xl font-bold tabular-nums">{price(p, billing)}</span><span className="text-sm text-muted-foreground">per month</span></p>
                <ul className="mt-6 grid gap-3 border-t pt-6 text-sm">
                  {p.features.map((t) => <li key={t} className="flex items-center gap-2.5"><Check className="size-4 text-muted-foreground" />{t}</li>)}
                </ul>
              </CardContent>
              <CardFooter><Button variant={p.featured ? "default" : "outline"} className="w-full">{p.cta}</Button></CardFooter>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="n-faq" className={cn(wrap, "grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.25fr]")}>
        <figure className="flex flex-col justify-between gap-10">
          <blockquote className="text-2xl font-medium sm:text-3xl">“{QUOTE.text}”</blockquote>
          <figcaption className="flex items-center gap-3">
            <Avatar className="size-10"><AvatarFallback>{QUOTE.initials}</AvatarFallback></Avatar>
            <span className="leading-tight"><span className="block text-sm font-medium">{QUOTE.name}</span><span className="block text-sm text-muted-foreground">{QUOTE.role}</span></span>
          </figcaption>
        </figure>
        <div>
          <h2 id="n-faq" className="mb-4 text-sm font-medium text-muted-foreground">Questions</h2>
          <Card className="py-0">
            <CardContent>
              <Accordion type="single" collapsible defaultValue="0">
                {FAQ.map((f, i) => (
                  <AccordionItem key={f.q} value={String(i)}>
                    <AccordionTrigger>{f.q}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </section>

      <footer className="border-t">
        <div className={cn(wrap, "grid gap-10 py-14 sm:grid-cols-[1.5fr_repeat(3,1fr)]")}>
          <div className="flex flex-col gap-3"><Logo /><p className="max-w-[28ch] text-sm text-muted-foreground">Business banking and payouts for teams that work across borders.</p></div>
          {FOOTER.columns.map((c) => (
            <div key={c.title}>
              <h3 className="text-sm font-medium">{c.title}</h3>
              <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">{c.links.map((l) => <li key={l}><a href="#pricing" className="hover:text-foreground">{l}</a></li>)}</ul>
            </div>
          ))}
        </div>
        <p className={cn(wrap, "pb-10 text-xs text-muted-foreground")}>{FOOTER.legal}</p>
      </footer>
    </div>
  );
}
