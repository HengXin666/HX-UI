import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { Asterisk, Box, Check, Mic, MicOff, Plus, Sparkles, X } from "lucide-react";
import { Spectrum, type SpectrumProps } from "@/effects/spectrum";
import type { SpectrumPalette, SpectrumTrigger } from "@/effects/spectrum-palette";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";
import { SPECTRUM_DEMO_PALETTES } from "./spectrum";

type Shared = Pick<SpectrumProps, "trigger" | "palette" | "speed" | "intensity" | "spread">;

function AiButton(p: Shared) {
  const [runs, setRuns] = useState(0);
  return (
    <div className="dark grid size-full place-items-center bg-[oklch(0.27_0.006_320)] px-5">
      <div className="flex w-full max-w-[440px] flex-col items-start gap-5 rounded-[30px] border border-white/[0.07] bg-[linear-gradient(180deg,oklch(0.25_0.003_300),oklch(0.15_0.003_300))] p-8 shadow-[0_40px_80px_-30px_black]">
        <Spectrum
          as="button"
          type="button"
          mode="edge"
          {...p}
          play={runs}
          onClick={() => setRuns((n) => n + 1)}
          className="flex h-[55px] items-center gap-2.5 rounded-[15px] bg-[oklch(0.06_0.02_300)] pr-6 pl-5 text-[17px] font-semibold text-[oklch(0.9_0.02_300)] outline-none"
        >
          <Sparkles aria-hidden className="size-5 fill-current text-[oklch(0.8_0.09_300)]" />
          Think with AI
        </Spectrum>
        <p className="text-[13px] leading-relaxed text-white/45">Drafts a reply from the last 30 messages in this thread, in your tone.</p>
      </div>
    </div>
  );
}

const AGENTS = [
  { name: "Claude Code", icon: Asterisk, tone: "text-[oklch(0.65_0.13_40)]" },
  { name: "Cursor", icon: Box, tone: "text-neutral-900" },
  { name: "Codex", icon: Sparkles, tone: "text-neutral-900" },
];

/* badge centers and the label's left edge inside the pill, px */
const BADGE_X = [47, 93, 139];
const LABEL_X = 184;

function CopyTo(p: Shared) {
  const [runs, setRuns] = useState(0);
  const [from, setFrom] = useState(0);
  const [copied, setCopied] = useState(false);
  const copy = (e: MouseEvent<HTMLElement>) => {
    const badge = (e.target as Element).closest("[data-logo]");
    setFrom(badge ? Number(badge.getAttribute("data-logo")) : 0);
    setRuns((n) => n + 1);
    setCopied(true);
    void navigator.clipboard?.writeText("Refactor the invoice export to stream rows by month").catch(() => {});
  };
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);
  return (
    <div className="grid size-full place-items-center bg-[oklch(0.995_0_0)] px-4" style={{ "--hx-sp-ink-blend": "lighten" } as CSSProperties}>
      <div className="flex flex-col items-center gap-4">
        <Spectrum
          as="button"
          type="button"
          mode="band"
          shape="ring"
          ink
          origin={`${BADGE_X[from]}px 50%`}
          reach={Math.max(LABEL_X - BADGE_X[from], BADGE_X[from] - 22)}
          {...p}
          trigger={p.trigger === "always" ? "play" : p.trigger}
          play={runs}
          onClick={copy}
          aria-label="Copy prompt for your coding agent"
          className="flex h-[70px] items-center rounded-full bg-[oklch(0.92_0.002_120)] pr-7 pl-[22px] outline-none select-none [touch-action:manipulation]"
        >
          {AGENTS.map(({ name, icon: Icon, tone }, i) => (
            <span key={name} title={name} data-logo={i} className={cn("grid size-[50px] place-items-center rounded-full border-2 border-[oklch(0.86_0.002_120)] bg-white", i > 0 && "-ml-1")}>
              <Icon aria-hidden className={cn("size-6", tone)} strokeWidth={2.4} />
            </span>
          ))}
          <span className="ml-5 text-[40px] font-semibold tracking-tight text-neutral-900">{copied ? "Copied" : "Copy"}</span>
        </Spectrum>
        <p className="text-[13px] text-neutral-500">Prompt for Claude Code, Cursor or Codex</p>
      </div>
    </div>
  );
}

/** Microphone loudness 0..1 while on; null when off or blocked */
function useMicLevel(on: boolean) {
  const [level, setLevel] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return setLevel(null);
    let raf = 0;
    let stop = () => {};
    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((stream) => {
        const ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const b of buf) sum += ((b - 128) / 128) ** 2;
          setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 5));
          raf = requestAnimationFrame(tick);
        };
        tick();
        stop = () => { stream.getTracks().forEach((t) => t.stop()); void ctx.close(); };
      })
      .catch(() => setLevel(null));
    return () => { cancelAnimationFrame(raf); stop(); };
  }, [on]);
  return level;
}

function Voice(p: Shared) {
  const [mic, setMic] = useState(false);
  const level = useMicLevel(mic);
  const live = level != null;
  const round = "grid size-[46px] place-items-center rounded-full border border-white/10 bg-white/[0.07] text-white/85 transition-colors hover:bg-white/[0.12]";
  return (
    <div className="dark grid size-full place-items-center bg-black px-4">
      <Spectrum
        mode="band"
        shape="dots"
        {...p}
        trigger={live ? "value" : p.trigger}
        value={level ?? 0}
        className="flex w-full max-w-[580px] flex-col gap-10 rounded-[26px] border border-white/[0.06] bg-[oklch(0.235_0_0)] px-5 pt-6 pb-5 shadow-[0_30px_80px_-20px_black]"
      >
        <p className="text-[20px] text-white/35">{live || p.trigger === "always" ? "Listening..." : "Ask anything, or tap the mic"}</p>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Attach" className={round}><Plus className="size-5" /></button>
          <span className="flex-1" />
          <button type="button" aria-label={mic ? "Stop microphone" : "Use microphone"} aria-pressed={mic} onClick={() => setMic((m) => !m)} className={round}>
            {mic ? <Mic className="size-5" /> : <MicOff className="size-5" />}
          </button>
          <button type="button" aria-label="Close" onClick={() => setMic(false)} className={round}><X className="size-5" /></button>
        </div>
      </Spectrum>
    </div>
  );
}

const ROWS = [["From", "Everyday ·· 4821"], ["Arrived", "9:41 AM"], ["Fee", "Free"], ["Note", "Studio rent"]];

function Transfer(p: Shared) {
  const [runs, setRuns] = useState(0);
  const [sent, setSent] = useState(false);
  const busy = useRef(false);
  return (
    <div className="dark grid size-full place-items-center bg-black px-4">
      <Spectrum
        mode="distort"
        {...p}
        play={runs}
        onPeak={() => { setSent((s) => !s); busy.current = false; }}
        className="w-full max-w-[330px] rounded-[30px] border border-white/[0.06] bg-[oklch(0.225_0_0)] p-4 text-white shadow-[0_30px_80px_-20px_black]"
      >
        <div className="flex flex-col items-center gap-1 pt-3 pb-5">
          <span className={cn("mb-3 grid size-11 place-items-center rounded-full", sent ? "bg-[oklch(0.68_0.2_142)]" : "bg-white/[0.08]")}>
            {sent ? <Check className="size-6" strokeWidth={3} /> : <span className="size-5 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />}
          </span>
          <span className="text-[13px] text-white/55">{sent ? "Sent to" : "Sending to"} <b className="font-medium text-white/85">Maya Chen</b></span>
          <span className="text-[30px] font-semibold tabular-nums">$1,250.00</span>
        </div>
        <dl className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 text-[13px]">
          {ROWS.map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-white/[0.06] py-2.5 last:border-0">
              <dt className="text-white/45">{k}</dt>
              <dd className="font-medium text-white/90">{k === "Arrived" && !sent ? "Pending" : v}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => { if (busy.current) return; busy.current = true; setRuns((n) => n + 1); }}
          className="mt-4 h-11 w-full rounded-full bg-[oklch(0.93_0_0)] text-[14px] font-medium text-neutral-900 active:scale-[0.98]"
        >
          {sent ? "Done" : "Confirm"}
        </button>
      </Spectrum>
    </div>
  );
}

const SCENES = { button: AiButton, logos: CopyTo, voice: Voice, transfer: Transfer };

export default function SpectrumDemo({ values: v }: DemoProps) {
  const Scene = SCENES[String(v.scene) as keyof typeof SCENES] ?? AiButton;
  const shared: Shared = {
    trigger: v.trigger as SpectrumTrigger,
    palette: SPECTRUM_DEMO_PALETTES[String(v.palette)]?.value as SpectrumPalette | undefined,
    speed: Number(v.speed),
    intensity: Number(v.intensity),
    spread: Number(v.spread) > 0 ? Number(v.spread) : undefined,
  };
  return <Scene key={String(v.scene) + String(v.trigger)} {...shared} />;
}
