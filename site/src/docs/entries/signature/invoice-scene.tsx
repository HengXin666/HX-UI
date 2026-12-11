import * as React from "react";
import { SignatureSheet, type SignaturePhase } from "@/components/ui/signature-sheet";
import { SignaturePreview } from "@/components/ui/signature-preview";
import type { SignatureExport, InkPressure } from "@/components/ui/signature-pad";
import { cn } from "@/lib/utils";

export interface SceneOptions {
  speed: number;
  inkMin: number;
  inkMax: number;
  pressure: InkPressure;
  smoothing: number;
  mode: "draw" | "type";
  grid: number;
  clear: boolean;
}

const ROWS = [
  ["Copywriting", "$50/hr", "5", "$250"],
  ["Website design", "$100/hr", "15", "$1,500"],
  ["Website development", "$100/hr", "10", "$1,000"],
];

const DETAILS = [
  [
    { label: "Issued", value: "17 Nov 2026" },
    { label: "Due", value: "24 Nov 2026" },
  ],
  [{ label: "Invoice total", value: "$ 2,750" }],
  [{ label: "Send signed copy to", value: <><span className="grid size-[22px] place-items-center rounded-[6px] bg-card shadow-[0_1px_3px_rgb(0_0_0/0.12)]"><Bolt /></span>Zip Zap</> }],
];

function Bolt() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden className="size-3">
      <path fill="currentColor" d="M7.4.6 1.8 6.9h3.6L4.6 11.4l5.6-6.3H6.6z" />
    </svg>
  );
}

/** 服务方已签的名字 (演示用的单线手写) */
function ProviderInk() {
  return (
    <svg viewBox="0 0 110 34" aria-hidden className="h-[31px] w-[108px] text-foreground" fill="none" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 11C10 6 22 4 34 5M18 6C16 14 12 22 9 29" />
      <path d="M16 22C19 18 21 16 22 18C22 21 21 24 23 24C25 24 27 19 29 17C28 21 27 24 28 25C30 25 32 19 35 17C35 21 34 24 35 25C37 25 39 18 42 17C42 21 41 24 43 24" />
      <path d="M62 8C58 3 48 6 45 14C42 23 49 29 56 24C60 21 61 17 58 17C55 17 54 21 57 22C62 23 66 18 68 17C66 19 64 24 67 24C69 24 71 20 72 17C72 21 71 24 73 24C76 23 80 12 81 6C80 14 78 21 79 24C81 25 85 18 87 18C89 19 87 23 84 23M88 22C91 22 95 18 94 17C91 16 89 22 92 24C96 25 104 20 108 17" />
      <path d="M20 30C38 27 62 24 92 21" />
      <path d="M27 13.6v.4" strokeWidth={1.6} />
    </svg>
  );
}

function StatusBar() {
  return (
    <div aria-hidden className="flex h-[54px] items-end justify-between px-[54px] pb-[14px] text-foreground">
      <span className="font-serif text-[17px] font-semibold tracking-tight">9:41</span>
      <span className="flex items-center gap-1.5">
        <svg viewBox="0 0 18 12" className="h-3 w-[18px]" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg viewBox="0 0 16 12" className="h-3 w-4" fill="currentColor"><path d="M8 2.2c2.4 0 4.6.9 6.2 2.4l1.3-1.4A10.7 10.7 0 0 0 8 .3 10.7 10.7 0 0 0 .5 3.2l1.3 1.4A9 9 0 0 1 8 2.2m0 3.6c1.4 0 2.7.5 3.7 1.4L13 5.8a7.4 7.4 0 0 0-10 0l1.3 1.4c1-.9 2.3-1.4 3.7-1.4m0 3.6c.5 0 1 .2 1.3.5L8 11.5 6.7 9.9c.3-.3.8-.5 1.3-.5" /></svg>
        <svg viewBox="0 0 27 13" className="h-[13px] w-[27px]"><rect x="0.5" y="0.5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" opacity="0.35" /><rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor" /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2" fill="currentColor" opacity="0.4" /></svg>
      </span>
    </div>
  );
}

const roundBtn = "grid size-[38px] place-items-center rounded-full bg-card text-foreground/60 shadow-[0_1px_2px_rgb(0_0_0/0.03)] outline-none focus-visible:ring-2 focus-visible:ring-ring/60";

/** 一张发票的签署页: 文档 + 底部签署面板. 手机尺寸 (390 宽) 的内容, 外面由演示决定装不装手机框 */
export function InvoiceScene({ options, className }: { options: SceneOptions; className?: string }) {
  const slot = React.useRef<HTMLDivElement>(null);
  const [sig, setSig] = React.useState<SignatureExport | null>(null);
  const [phase, setPhase] = React.useState<SignaturePhase>("review");
  const [run, setRun] = React.useState(0);
  const reset = () => {
    setSig(null);
    setPhase("review");
    setRun((n) => n + 1);
  };

  return (
    <div className={cn("relative isolate h-full w-full overflow-clip bg-muted font-sans text-foreground", className)}>
      <div className="h-full overflow-y-auto pb-24">
        <StatusBar />
        <header className="mt-4 flex items-center justify-between px-4">
          <button type="button" aria-label="Back" className={roundBtn} onClick={reset}>
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M16 10H4M9 5l-5 5 5 5" /></svg>
          </button>
          <h1 className="text-[17px] font-medium">Review &amp; sign</h1>
          <button type="button" aria-label="More" className={roundBtn}>
            <svg viewBox="0 0 20 20" className="size-5" fill="currentColor"><circle cx="4" cy="10" r="1.6" /><circle cx="10" cy="10" r="1.6" /><circle cx="16" cy="10" r="1.6" /></svg>
          </button>
        </header>

        <article className="mx-4 mt-[24px] rounded-[20px] bg-card px-5 pb-[23.5px] shadow-[0_1px_2px_rgb(0_0_0/0.02)]">
          <div className="flex items-center justify-between border-b border-border/70 pt-[24px] pb-[11.5px] text-[12px] leading-[15px]">
            <span>Zip Zap</span>
            <span className="text-muted-foreground">Invoice #7</span>
          </div>
          <h2 className="mt-[8px] text-[47px] leading-[56px] font-semibold tracking-[-0.035em]">Invoice</h2>
          <div className="mt-[21px] grid grid-cols-2 gap-6 border-b border-border/70 pb-[23px] leading-[14px]">
            <div><p className="text-[10px] text-muted-foreground">Issued by</p><p className="mt-[4.5px] text-[11.5px] font-medium">Zip Zap</p></div>
            <div><p className="text-[10px] text-muted-foreground">Billed to</p><p className="mt-[4.5px] text-[11.5px] font-medium">Imani Olowe</p></div>
          </div>
          <table className="w-full table-fixed text-[9.5px] leading-[12px]">
            <colgroup><col className="w-[135px]" /><col className="w-[64px]" /><col className="w-[67px]" /><col /></colgroup>
            <thead>
              <tr className="h-[44px] border-b border-border/70 align-bottom [&>th]:pb-[8px] [&>th]:font-medium [&>th:last-child]:pr-[5px]">
                <th className="text-left">Description</th><th>Rate</th><th>Hours</th><th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r[0]} className="h-[28px] border-b border-border/70 font-medium">
                  <td>{r[0]}</td><td className="text-center">{r[1]}</td><td className="text-center">{r[2]}</td><td className="pr-[10px] text-right">{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex h-[48px] items-start justify-between border-b border-border/70 pt-[10px] text-[13px] leading-[14px] font-medium">
            <span>Total value</span><span className="pr-[5px]">$ 2,750</span>
          </div>
          <div className="mt-[24.5px] flex h-[65px] gap-3 rounded-[14px] bg-muted/70 p-2.5">
            <span className="grid size-[46px] shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_oklch,var(--destructive)_9%,transparent)] text-[color-mix(in_oklch,var(--destructive)_55%,var(--warning))]">
              <svg viewBox="0 0 16 16" className="size-[18px]" fill="currentColor"><path d="M6.6 2.4a1.6 1.6 0 0 1 2.8 0l5.3 9.4a1.6 1.6 0 0 1-1.4 2.4H2.7a1.6 1.6 0 0 1-1.4-2.4z" /><path d="M8 5.6v3.6M8 11.2v.1" stroke="var(--muted)" strokeWidth={1.6} strokeLinecap="round" /></svg>
            </span>
            <div className="pt-[1.5px]">
              <p className="text-[11px] leading-[14px] font-medium">Acceptance</p>
              <p className="mt-[3px] max-w-[165px] text-[9.5px] leading-[13.5px] text-muted-foreground">By signing, both parties confirm that the services listed above are complete.</p>
            </div>
          </div>
          <div className="mt-[25px] grid grid-cols-2 gap-6">
            <div>
              <p className="text-[11px] leading-[14px] font-medium">Service provider</p>
              <div className="flex h-[46.5px] items-center border-b border-border/70 pl-5"><ProviderInk /></div>
              <p className="mt-[5px] text-[9.5px] leading-[12px] text-muted-foreground">Signed 16 Nov 2026</p>
            </div>
            <div>
              <p className="text-[11px] leading-[14px] font-medium">Client</p>
              <div className="h-[46.5px] border-b border-border/70 pt-[3px] pb-[9px] pl-6">
                <SignaturePreview ref={slot} value={sig} className="h-full w-full max-w-[112px]" />
              </div>
              <p className={cn("mt-[5px] text-[9.5px] leading-[12px] text-muted-foreground transition-opacity duration-300", sig ? "opacity-100" : "opacity-0")}>Signed 17 Nov 2026</p>
            </div>
          </div>
        </article>
      </div>

      <SignatureSheet
        key={run}
        contained
        title="Design services"
        description="Zip Zap has signed the invoice. Add your signature to confirm the work is complete."
        details={DETAILS}
        target={slot}
        speed={options.speed}
        onPhaseChange={setPhase}
        onSign={() => new Promise((r) => setTimeout(r, 300))}
        onSigned={setSig}
        padProps={{
          defaultMode: options.mode,
          grid: options.grid,
          actions: options.clear ? ["clear", "undo"] : ["undo"],
          ink: { minWidth: options.inkMin, maxWidth: options.inkMax, pressure: options.pressure, smoothing: options.smoothing },
        }}
      />
      <span className="sr-only" aria-live="polite">{phase === "done" && sig ? "Invoice signed" : ""}</span>
    </div>
  );
}
