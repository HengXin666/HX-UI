import { useState } from "react";
import { Check } from "lucide-react";
import { DistortionTransition } from "@/effects/distortion-transition";
import { cn } from "@/lib/utils";
import { BALANCES, CRYPTO, TRANSFER } from "./copy";
import { useCycle } from "./cycle";
import { QButton, SwapText, qSurface, qWell } from "./quiet-kit";

const OCEAN = ["var(--spectrum-5)", "var(--spectrum-6)", "var(--spectrum-6)"];
const label = { opacity: "var(--hx-distort-label, 1)", transition: "opacity 160ms ease" } as const;

function UsdcMark() {
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-[#2775ca] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M8 4.8a8 8 0 0 0 0 14.4M16 4.8a8 8 0 0 1 0 14.4" />
        <path d="M14.6 9.4c-.3-1-1.3-1.6-2.6-1.6-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2 2.7.9 2.7 2.1-1.2 2-2.7 2c-1.4 0-2.4-.7-2.7-1.7M12 6.4v1.4M12 16v1.6" />
      </svg>
    </span>
  );
}

function Transfer() {
  const [sent, setSent] = useState(false);
  return (
    <DistortionTransition
      state={sent}
      className={cn(qSurface, "w-full rounded-[28px] p-3 text-white")}
      footer={
        <QButton className="mt-3 w-full" onClick={() => setSent((s) => !s)}>
          <span style={label}>{sent ? "Done" : "Confirm"}</span>
        </QButton>
      }
    >
      <div className="flex flex-col items-center gap-1 pt-4 pb-5">
        {sent ? (
          <span className="mb-3 grid size-11 place-items-center rounded-full bg-[#30d158] text-white"><Check className="size-6" strokeWidth={3} /></span>
        ) : (
          <span aria-hidden className="mb-3 grid size-11 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#e0b98f,#7a4a32)] text-[15px] font-semibold text-white/90">{TRANSFER.initials}</span>
        )}
        <span className="text-[13px] text-white/55">{sent ? "Sent to" : "Sending to"} <b className="font-medium text-white/85">{TRANSFER.to}</b></span>
        <span className="text-[32px] font-semibold tracking-[-0.02em] tabular-nums">{TRANSFER.amount}</span>
      </div>
      {/* inner radius 28 - 12 padding = 16 */}
      <dl className={cn(qWell, "rounded-[16px] px-3.5 text-[13px]")}>
        {TRANSFER.rows(sent).map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-white/[0.06] py-2.5 last:border-0">
            <dt className="text-white/45">{k}</dt>
            <dd className="font-medium text-white/90">{v}</dd>
          </div>
        ))}
      </dl>
    </DistortionTransition>
  );
}

function Crypto() {
  const sent = useCycle(2600, 3200);
  return (
    <DistortionTransition sweep="wipe" palette={OCEAN} state={sent} className={cn(qSurface, "w-full rounded-full text-white")}>
      <div className="flex items-center gap-3 py-2 pr-2.5 pl-2">
        {sent ? (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.08]"><Check className="size-5" strokeWidth={3} /></span>
        ) : (
          <UsdcMark />
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[15px] font-medium">{sent ? "Sent" : "Sending"} {CRYPTO.amount}</p>
          <p className="truncate text-[13px] text-white/45">{CRYPTO.to}</p>
        </div>
        {sent ? (
          <QButton tone="secondary" size="sm">View</QButton>
        ) : (
          <span role="status" aria-label="Sending" className="mr-2.5 inline-block size-4 animate-spin rounded-full border-2 border-white/70 border-t-transparent motion-reduce:animate-none" />
        )}
      </div>
    </DistortionTransition>
  );
}

/** Balance with a currency picker; flat drops the surface when it sits inside another card */
export function QBalances({ flat = false }: { flat?: boolean }) {
  const [i, setI] = useState(0);
  const b = BALANCES[i];
  return (
    <div className={cn(!flat && qSurface, "rounded-[24px] p-2")}>
      <div className="flex items-center justify-between px-3 pt-2.5 pb-3">
        <span className="text-[13px] text-white/45">Total balance</span>
        <span className="text-[12px] text-[#30d158] tabular-nums"><SwapText value={b.change} /></span>
      </div>
      <p className="px-3 pb-4 text-[28px] font-semibold tracking-[-0.02em] text-white/92 tabular-nums">
        <SwapText value={`${b.amount} ${b.code}`} />
      </p>
      <div className={cn(qWell, "grid grid-cols-3 gap-1 rounded-[16px] p-1")}>
        {BALANCES.map((x, j) => (
          <button
            key={x.code}
            type="button"
            onClick={() => setI(j)}
            aria-pressed={i === j}
            className={cn("h-8 rounded-[12px] text-[13px] font-medium transition-colors duration-200", i === j ? "bg-white/[0.08] text-white/90 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]" : "text-white/45 hover:text-white/70")}
          >
            {x.code}
          </button>
        ))}
      </div>
    </div>
  );
}

export function QuietMock() {
  return (
    <div className="relative mx-auto grid w-full max-w-[380px] gap-4">
      <Crypto />
      <div className="px-4 sm:px-6">
        <Transfer />
      </div>
    </div>
  );
}
