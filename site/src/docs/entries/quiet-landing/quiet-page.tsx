import { useState } from "react";
import { ArrowRight, Check, Zap } from "lucide-react";
import { LayoutGroup } from "motion/react";
import { cn } from "@/lib/utils";
import { BRAND, FAQ, FEATURES, FOOTER, HERO, NAV, PLANS, PRICING, QUOTE, RULE, price, type Billing, type Feature } from "./copy";
import { Q, QBadge, QButton, QDisclosure, QInput, QSegmented, QSwitch, SwapText, qSurface, qWell } from "./quiet-kit";
import { QBalances, QuietMock } from "./quiet-mock";

const wrap = "mx-auto w-full max-w-[1120px] px-5 sm:px-8";
const h2 = "text-[32px] leading-[1.1] font-semibold tracking-[-0.025em] text-white/92 sm:text-[40px]";

function Logo() {
  return (
    <span className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-white/92">
      <span aria-hidden className="grid size-6 place-items-center rounded-[7px] bg-[linear-gradient(180deg,#f7f7f8,#d4d4d8)] shadow-[inset_0_1px_0_white]">
        <span className="size-2.5 rotate-45 rounded-[2px] bg-[#09090b]" />
      </span>
      {BRAND}
    </span>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#09090b]/70 backdrop-blur-xl backdrop-saturate-150">
      <nav aria-label="Main" className={cn(wrap, "flex h-16 items-center gap-6")}>
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <li key={n}><a href="#pricing" className="rounded-full px-3 py-1.5 text-[13px] text-white/55 transition-colors duration-150 hover:text-white/90">{n}</a></li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-1">
          <QButton tone="ghost" size="sm" className="hidden sm:inline-flex">Sign in</QButton>
          <QButton size="sm">{HERO.primary}</QButton>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  const [sent, setSent] = useState(false);
  return (
    <section className={cn(wrap, "grid items-center gap-14 pt-16 pb-20 sm:pt-24 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pb-28")}>
      <div className="flex flex-col items-start">
        <QBadge><span className="size-1.5 rounded-full bg-[#30d158] shadow-[0_0_8px_#30d158]" />{HERO.eyebrow}</QBadge>
        <h1 className="mt-6 max-w-[12ch] text-[44px] leading-[1.02] font-semibold tracking-[-0.035em] text-white/92 sm:text-[60px]">{HERO.title}</h1>
        <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-white/58">{HERO.body}</p>
        <form
          className="mt-8 flex w-full max-w-[440px] flex-col gap-2 sm:flex-row"
          onSubmit={(e) => { e.preventDefault(); setSent(true); }}
        >
          <QInput type="email" required aria-label={HERO.email} placeholder={HERO.email} onChange={() => setSent(false)} />
          <QButton type="submit"><SwapText value={sent ? HERO.done : HERO.primary} /></QButton>
        </form>
        <div className="mt-4 flex items-center gap-4 text-[13px] text-white/40">
          <span>{HERO.note}</span>
          <a href="#pricing" className="inline-flex items-center gap-1 text-white/60 transition-colors hover:text-white/90">{HERO.secondary}<ArrowRight className="size-3.5" /></a>
        </div>
      </div>
      <QuietMock />
    </section>
  );
}

function Arrival() {
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex items-baseline gap-2">
        <span className="text-[40px] font-semibold tracking-[-0.03em] text-white/92 tabular-nums">8.2s</span>
        <span className="text-[13px] text-white/40">median arrival</span>
      </div>
      <ol className="grid gap-2 text-[13px]">
        {[["Initiated", "9:41:02"], ["Cleared", "9:41:06"], ["Arrived", "9:41:10"]].map(([k, t], i) => (
          <li key={k} className="flex items-center gap-2.5">
            <span className={cn("size-1.5 rounded-full", i === 2 ? "bg-[#30d158]" : "bg-white/25")} />
            <span className="text-white/70">{k}</span>
            <span className="ml-auto text-white/40 tabular-nums">{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Approval() {
  const [on, setOn] = useState(true);
  return (
    <div className="flex h-full flex-col justify-between gap-3 p-3">
      <div className={cn(qSurface, "flex items-center gap-3 rounded-[14px] p-3 shadow-none")}>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium text-white/90">{RULE.title}</p>
          <p className="text-[12px] text-white/45">{RULE.detail}</p>
        </div>
        <QSwitch checked={on} onChange={setOn} label={RULE.title} />
      </div>
      <div className="flex items-center gap-3 px-1 text-[13px]">
        <span className="grid size-8 place-items-center rounded-full bg-white/[0.06] text-[12px] font-medium text-white/70">LL</span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-white/85">Lumen Labs <span className="text-white/40 tabular-nums">$7,400.00</span></p>
          <p className="text-[12px] text-white/40"><SwapText value={on ? "Waiting for Alex to approve" : "Sent, arrives in seconds"} /></p>
        </div>
      </div>
    </div>
  );
}

const VISUALS = [Arrival, () => <QBalances flat />, Approval];

function FeatureCard({ f, i }: { f: Feature; i: number }) {
  const Visual = VISUALS[i];
  return (
    <article className={cn(qSurface, "flex flex-col rounded-[24px] p-2")}>
      {/* inner radius 24 - 8 padding = 16 */}
      <div className={cn(qWell, "h-[200px] rounded-[16px]")}><Visual /></div>
      <div className="px-4 pt-5 pb-4">
        <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-white/92">{f.title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-white/55">{f.body}</p>
      </div>
    </article>
  );
}

function Features() {
  return (
    <section aria-labelledby="q-features" className={cn(wrap, "py-20 sm:py-28")}>
      <h2 id="q-features" className={cn(h2, "max-w-[18ch]")}>Built for the way money actually moves</h2>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {FEATURES.map((f, i) => <FeatureCard key={f.title} f={f} i={i} />)}
      </div>
    </section>
  );
}

function Pricing() {
  const [billing, setBilling] = useState<Billing>("yearly");
  return (
    <section id="pricing" aria-labelledby="q-pricing" className={cn(wrap, "py-20 sm:py-28")}>
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h2 id="q-pricing" className={h2}>{PRICING.title}</h2>
          <p className="mt-3 text-[17px] text-white/55">{PRICING.body}</p>
        </div>
        <QSegmented
          id="billing"
          label="Billing period"
          value={billing}
          onChange={setBilling}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: <>Yearly <span className="text-[11px] text-[#30d158]">{PRICING.yearlyNote}</span></> },
          ]}
        />
      </div>
      <div className="mt-12 grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => (
          <article key={p.name} className={cn(qSurface, "flex flex-col rounded-[24px] p-6", p.featured && "border-white/[0.12] bg-[#1e1e22]")}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-white/92">{p.name}</h3>
              {p.featured && <QBadge className="h-6 pl-2.5 text-[12px]"><Zap className="size-3 text-white/60" />Most popular</QBadge>}
            </div>
            <p className="mt-1 text-[13px] text-white/45">{p.blurb}</p>
            <p className="mt-6 flex items-baseline gap-1.5">
              <span className="text-[44px] leading-none font-semibold tracking-[-0.035em] text-white/92 tabular-nums"><SwapText value={price(p, billing)} /></span>
              <span className="text-[13px] text-white/40">per month</span>
            </p>
            <ul className="mt-6 grid flex-1 content-start gap-3 border-t border-white/[0.06] pt-6 text-[14px] text-white/70">
              {p.features.map((t) => <li key={t} className="flex items-center gap-2.5"><Check className="size-3.5 text-white/40" strokeWidth={2.5} />{t}</li>)}
            </ul>
            <QButton tone={p.featured ? "primary" : "secondary"} className="mt-8 w-full">{p.cta}</QButton>
          </article>
        ))}
      </div>
    </section>
  );
}

function Proof() {
  const [open, setOpen] = useState(0);
  return (
    <section aria-labelledby="q-faq" className={cn(wrap, "grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.25fr]")}>
      <figure className="flex flex-col justify-between gap-10">
        <blockquote className="text-[24px] leading-snug font-medium tracking-[-0.02em] text-white/85 sm:text-[28px]">“{QUOTE.text}”</blockquote>
        <figcaption className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#b9c7e0,#3a4a6b)] text-[13px] font-semibold text-white/90">{QUOTE.initials}</span>
          <span className="leading-tight">
            <span className="block text-[14px] font-medium text-white/90">{QUOTE.name}</span>
            <span className="block text-[13px] text-white/45">{QUOTE.role}</span>
          </span>
        </figcaption>
      </figure>
      <div>
        <h2 id="q-faq" className="mb-4 text-[13px] font-medium text-white/40">Questions</h2>
        <LayoutGroup>
          <div className={cn(qSurface, "rounded-[24px] px-6")}>
            {FAQ.map((f, i) => (
              <QDisclosure key={f.q} id={`q-faq-${i}`} q={f.q} a={f.a} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
            ))}
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className={cn(wrap, "grid gap-10 py-14 sm:grid-cols-[1.5fr_repeat(3,1fr)]")}>
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-[28ch] text-[13px] text-white/40">Business banking and payouts for teams that work across borders.</p>
        </div>
        {FOOTER.columns.map((c) => (
          <div key={c.title}>
            <h3 className="text-[13px] font-medium text-white/80">{c.title}</h3>
            <ul className="mt-3 grid gap-2 text-[13px] text-white/45">
              {c.links.map((l) => <li key={l}><a href="#pricing" className="transition-colors hover:text-white/80">{l}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className={cn(wrap, "pb-10 text-[12px] text-white/25")}>{FOOTER.legal}</p>
    </footer>
  );
}

export function QuietPage() {
  return (
    <div className="min-h-dvh antialiased" style={{ background: Q.bg, color: Q.text, fontFamily: Q.font }}>
      <Nav />
      <div>
        <Hero />
        <Features />
        <Pricing />
        <Proof />
      </div>
      <Footer />
    </div>
  );
}
