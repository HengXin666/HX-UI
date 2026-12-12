import { useEffect, useRef, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { DistortionTransition, type DistortionTransitionProps } from "@/effects/distortion-transition";
import type { SpectrumPalette } from "@/effects/spectrum-palette";
import type { DistortSweep } from "@/effects/spectrum-distort";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";
import { DISTORT_DEMO_PALETTES } from "./distortion-transition";

type Shared = Pick<DistortionTransitionProps, "palette" | "speed" | "intensity" | "blur" | "split"> & { sweep?: DistortSweep };

const surface = "rounded-[30px] border border-white/[0.06] bg-[oklch(0.235_0_0)] text-white shadow-[0_30px_80px_-20px_black]";
const pill = "h-11 w-full rounded-full bg-[oklch(0.93_0_0)] text-[14px] font-medium text-neutral-900 transition-transform active:scale-[0.98]";
const label = { opacity: "var(--hx-distort-label, 1)", transition: "opacity 160ms ease" } as const;
const spinner = "inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70";

const ROWS = (sent: boolean) => [["From", "Everyday ·· 4821"], [sent ? "Arrived" : "Arrives", sent ? "9:41 AM" : "In seconds"], ["Fee", "Free"], ["Note", "Studio rent"]];

function Transfer(p: Shared) {
  const [sent, setSent] = useState(false);
  return (
    <DistortionTransition
      {...p}
      state={sent}
      className={cn(surface, "w-full max-w-[330px] p-4")}
      footer={
        <button type="button" onClick={() => setSent((s) => !s)} className={cn(pill, "mt-4")}>
          <span style={label}>{sent ? "Done" : "Confirm"}</span>
        </button>
      }
    >
      <div className="flex flex-col items-center gap-1 pt-3 pb-5">
        {sent ? (
          <span className="mb-3 grid size-11 place-items-center rounded-full bg-[var(--success)]">
            <Check className="size-6" strokeWidth={3} />
          </span>
        ) : (
          <span aria-hidden className="mb-3 grid size-11 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.82_0.08_60),oklch(0.5_0.1_40))] text-[15px] font-semibold text-white/90">MC</span>
        )}
        <span className="text-[13px] text-white/55">{sent ? "Sent to" : "Sending to"} <b className="font-medium text-white/85">Maya Chen</b></span>
        <span className="text-[30px] font-semibold tabular-nums">$1,250.00</span>
      </div>
      <dl className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 text-[13px]">
        {ROWS(sent).map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-white/[0.06] py-2.5 last:border-0">
            <dt className="text-white/45">{k}</dt>
            <dd className="font-medium text-white/90">{v}</dd>
          </div>
        ))}
      </dl>
    </DistortionTransition>
  );
}

function UsdcMark() {
  return (
    <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-[oklch(0.56_0.17_255)] text-white">
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M8 4.8a8 8 0 0 0 0 14.4M16 4.8a8 8 0 0 1 0 14.4" />
        <path d="M14.6 9.4c-.3-1-1.3-1.6-2.6-1.6-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2 2.7.9 2.7 2.1-1.2 2-2.7 2c-1.4 0-2.4-.7-2.7-1.7M12 6.4v1.4M12 16v1.6" />
      </svg>
    </span>
  );
}

function Crypto(p: Shared) {
  const [sent, setSent] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setSent(true), 1600);
    return () => clearTimeout(id);
  }, [round]);
  const resend = () => { setSent(false); setRound((n) => n + 1); };
  return (
    <DistortionTransition
      sweep="wipe"
      palette={DISTORT_DEMO_PALETTES.ocean.value as string[]}
      {...p}
      state={sent}
      className="w-full max-w-[400px] rounded-full border border-white/[0.06] bg-[oklch(0.235_0_0)] text-white shadow-[0_24px_60px_-20px_black]"
    >
      <div className="flex items-center gap-3 py-2.5 pr-3 pl-2.5">
        {sent ? (
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/[0.08]"><Check className="size-5" strokeWidth={3} /></span>
        ) : (
          <UsdcMark />
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[15px] font-medium">{sent ? "Sent" : "Sending"} 11.054 USDC</p>
          <p className="truncate text-[13px] text-white/50">To HTjz...sUjs</p>
        </div>
        {sent ? (
          <button type="button" onClick={resend} className="h-9 shrink-0 rounded-full bg-white/[0.08] px-4 text-[13px] font-medium text-white/85 active:scale-[0.97]">View</button>
        ) : (
          <span role="status" aria-label="Sending" className={cn(spinner, "mr-2 text-white/70")} />
        )}
      </div>
    </DistortionTransition>
  );
}

const PERKS = ["Balance goes to $85.73 right away", "Use credits for document rewrites", "Credits never expire"];

function Credits(p: Shared) {
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = () => {
    if (added) { setAdded(false); return; }
    if (busy) return;
    setBusy(true);
    timer.current = setTimeout(() => setAdded(true), 1400);
  };
  return (
    <DistortionTransition
      palette={DISTORT_DEMO_PALETTES.success.value as string[]}
      {...p}
      state={added}
      onSwap={() => setBusy(false)}
      className={cn(surface, "w-full max-w-[330px] p-4")}
      footer={
        <button type="button" onClick={press} disabled={busy && !added} className={cn(pill, "mt-4 flex items-center justify-center gap-2 disabled:opacity-80")}>
          <span style={label} className="inline-flex items-center gap-2">
            {added ? "Done" : busy ? <><span className={spinner} />Processing...</> : "Buy $20 tokens"}
          </span>
        </button>
      }
    >
      <div className="flex flex-col items-center gap-1 pt-3 pb-5">
        <span className={cn("mb-3 grid size-11 place-items-center rounded-full", added ? "bg-[var(--success)]" : "bg-white/[0.08]")}>
          {added ? <Check className="size-6" strokeWidth={3} /> : <Sparkles className="size-5 text-white/60" />}
        </span>
        <span className="text-[22px] font-semibold">{added ? "Credits added" : "Add credits"}</span>
        <span className="text-[13px] text-white/50">Current balance: {added ? "$105.73" : "$85.73"}</span>
      </div>
      <ul className="flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5 text-[13px] text-white/80">
        {PERKS.map((t) => (
          <li key={t} className="flex items-center gap-2.5"><Check className="size-3.5 text-white/50" strokeWidth={3} />{t}</li>
        ))}
      </ul>
    </DistortionTransition>
  );
}

const SCENES = { transfer: Transfer, crypto: Crypto, credits: Credits };

export default function DistortionTransitionDemo({ values: v }: DemoProps) {
  const Scene = SCENES[String(v.scene) as keyof typeof SCENES] ?? Transfer;
  const shared: Shared = {
    speed: Number(v.speed),
    intensity: Number(v.intensity),
    blur: Number(v.blur),
    split: Number(v.split),
  };
  const pal = DISTORT_DEMO_PALETTES[String(v.palette)]?.value as SpectrumPalette | undefined;
  if (pal) shared.palette = pal;
  if (v.sweep !== "auto") shared.sweep = v.sweep as DistortSweep;
  return (
    <div className="dark grid size-full place-items-center bg-black px-4 py-8">
      <Scene key={String(v.scene)} {...shared} />
    </div>
  );
}
