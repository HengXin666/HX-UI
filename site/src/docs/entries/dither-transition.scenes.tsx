import { useState, type ReactNode } from "react";
import { Plane } from "lucide-react";
import { DitherTransition, type DitherTransitionProps } from "@/effects/dither-transition";
import { cn } from "@/lib/utils";
import { DotDigits, PixelBarcode, PixelCheck, PixelPlus } from "./dither-transition.pixels";

export type Tuning = Pick<DitherTransitionProps, "speed" | "density" | "pixelSize" | "gap" | "glitch" | "glow" | "ring" | "lift"> & {
  /** undefined keeps each scene's own palette */
  palette?: DitherTransitionProps["palette"];
};

function Action({ label, primary, onPress, className }: { label: string; primary: boolean; onPress: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "h-[49px] shrink-0 rounded-full px-6 text-[16px] font-medium outline-none transition-transform focus-visible:ring-2 focus-visible:ring-white/40 active:scale-[0.98]",
        primary ? "bg-[#fdfdfd] text-black" : "bg-[#2c2c2c] text-white",
        className,
      )}
    >
      {label}
    </button>
  );
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div className="divide-y divide-white/[0.07] rounded-[16px] bg-[#232323] px-[18px]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex h-[45px] items-center justify-between gap-3 text-[16px]">
          <span className="text-white/50">{k}</span>
          <span className="truncate font-medium text-white">{v}</span>
        </div>
      ))}
    </div>
  );
}

function Big({ value, unit }: { value: string; unit: string }) {
  return (
    <p className="flex items-end justify-center gap-[7px]">
      <DotDigits text={value} />
      <span className="text-[17px] leading-[19px] text-white/55">{unit}</span>
    </p>
  );
}

const card = "rounded-[28px] bg-[#181818] text-white";

export function FlightCard({ t }: { t: Tuning }) {
  const [done, setDone] = useState(false);
  const flip = () => setDone((d) => !d);
  return (
    <DitherTransition state={done ? "pass" : "flight"} {...t} palette={t.palette ?? "prism"} className={cn(card, "w-[333px] max-w-full")}>
      {done ? (
        <div className="flex flex-col px-[17px] pt-[19px] pb-[20px]">
          <PixelCheck className="mx-auto text-[var(--success)]" />
          <p className="mt-[10px] text-center text-[16px] text-white/60">Boarding pass · Ana Ribeiro</p>
          <div className="mt-[9px]"><Big value="08:05" unit="boarding" /></div>
          <div className="mt-[17px] rounded-[16px] bg-[#232323] px-[18px] pt-[11px] pb-[20px]">
            <div className="grid grid-cols-3 text-[15px]">
              {[["Gate", "B12"], ["Seat", "14A"], ["Group", "3"]].map(([k, v], i) => (
                <div key={k} className={cn(i === 1 && "text-center", i === 2 && "text-right")}>
                  <p className="text-white/50">{k}</p>
                  <p className="mt-[3px] font-semibold text-white">{v}</p>
                </div>
              ))}
            </div>
            <PixelBarcode className="mt-[13px] h-auto max-w-full text-white/95" />
          </div>
          <Action label="Add to Wallet" primary={false} onPress={flip} className="mt-[21px] w-full" />
        </div>
      ) : (
        <div className="flex flex-col px-[17px] pt-[30px] pb-[20px]">
          <Plane aria-hidden className="mx-auto size-[36px] -rotate-45 fill-white text-white" strokeWidth={1} />
          <p className="mt-[12px] text-center text-[16px] text-white/60">TP 209 · Lisbon to New York</p>
          <div className="mt-[9px]"><Big value="08:40" unit="departs" /></div>
          <div className="mt-[21px]"><Rows rows={[["Passenger", "Ana Ribeiro"], ["Seat", "14A · Window"], ["Bags", "1 cabin · 1 checked"]]} /></div>
          <Action label="Confirm check-in" primary onPress={flip} className="mt-[21px] w-full" />
        </div>
      )}
    </DitherTransition>
  );
}

export function DeployCard({ t }: { t: Tuning }) {
  const [live, setLive] = useState(false);
  const flip = () => setLive((d) => !d);
  return (
    <DitherTransition state={live ? "live" : "ready"} {...t} palette={t.palette ?? "ember"} className={cn(card, "w-[442px] max-w-full")}>
      <div className="flex flex-col px-[18px] pt-[22px] pb-[20px]">
        <div className="flex items-center justify-between px-[6px] text-[16px]">
          <span className="flex items-center gap-[7px] font-medium">{live && <PixelPlus className="text-[var(--success)]" />}{live ? "Live in production" : "Deploy to production"}</span>
          <span className="text-white/50">{live ? "Took 38 s" : "acme-web"}</span>
        </div>
        <div className="mt-[22px]"><Big value="2.5.0" unit={live ? "is live" : "new release"} /></div>
        <div className="mt-[20px]">
          <Rows rows={live ? [["Users on it", "100%"], ["Rollback", "2.4.3, one click"]] : [["Changes", "12 commits from main"], ["Checks", "24 of 24 passed"]]} />
        </div>
        <Action label={live ? "Open site" : "Deploy 2.5.0"} primary={!live} onPress={flip} className="mt-[18px] w-full" />
      </div>
    </DitherTransition>
  );
}

const PEOPLE = [
  { name: "Mia", bg: "#4d5560", skin: "#c99272", hair: "#2a1a12", top: "#1f2630", long: true },
  { name: "Leo", bg: "#6b6862", skin: "#d6a888", hair: "#7a7570", top: "#3d4950", long: false },
  { name: "Ana", bg: "#5e5a52", skin: "#e0b593", hair: "#a8834f", top: "#5a4a3c", long: true },
  { name: "Kai", bg: "#3f454d", skin: "#8a5a3e", hair: "#15100c", top: "#cfcac2", long: false },
];

/** A small painted portrait: soft backdrop, shoulders, shaded face and hair */
function Portrait({ p }: { p: (typeof PEOPLE)[number] }) {
  const id = `dt-face-${p.name}`;
  return (
    <svg viewBox="0 0 36 36" className="size-full" role="img" aria-label={p.name}>
      <defs>
        <radialGradient id={`${id}-bg`} cx="40%" cy="30%" r="80%"><stop offset="0" stopColor={p.bg} stopOpacity="0.95" /><stop offset="1" stopColor={p.bg} stopOpacity="0.55" /></radialGradient>
        <radialGradient id={`${id}-skin`} cx="42%" cy="38%" r="65%"><stop offset="0" stopColor={p.skin} /><stop offset="1" stopColor={p.skin} stopOpacity="0.8" /></radialGradient>
      </defs>
      <rect width="36" height="36" fill={`url(#${id}-bg)`} />
      {p.long && <path d="M8.5 31 C7 20 9 8 18 7.5 C27 8 29 20 27.5 31 Z" fill={p.hair} />}
      <path d="M3 36 C4 28.5 10 26 18 26 C26 26 32 28.5 33 36 Z" fill={p.top} />
      <rect x="15" y="21" width="6" height="6" rx="2" fill={p.skin} opacity="0.85" />
      <ellipse cx="18" cy="16.8" rx="7.4" ry="8.6" fill={`url(#${id}-skin)`} />
      <path d={p.long ? "M11.2 15.5 C11 9.5 14.5 8 18 8 C22.5 8 25.5 10.5 24.8 15.8 C22 12.5 16 12.6 11.2 15.5 Z" : "M11.3 14.5 C11 9.6 14.6 8.2 18.2 8.3 C22.4 8.4 25.2 10.2 24.7 14.4 C22.5 11.8 15 11.6 11.3 14.5 Z"} fill={p.hair} />
    </svg>
  );
}

function Faces({ count }: { count: number }) {
  return (
    <div className="flex shrink-0 -space-x-[11px]">
      {PEOPLE.slice(0, count).map((p) => (
        <span key={p.name} className="size-[36px] overflow-hidden rounded-full ring-[2.5px] ring-[#181818]">
          <Portrait p={p} />
        </span>
      ))}
    </div>
  );
}

export function CallPill({ t }: { t: Tuning }) {
  const [inCall, setInCall] = useState(false);
  const flip = () => setInCall((d) => !d);
  return (
    <DitherTransition state={inCall ? "in" : "waiting"} {...t} palette={t.palette ?? "tide"} shape="linear" direction={-90} className={cn(card, "w-[442px] max-w-full rounded-full")}>
      <div className="flex h-[71px] items-center gap-[14px] pr-[10px] pl-[16px]">
        <Faces count={inCall ? 4 : 3} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] leading-[22px] font-medium">{inCall ? "You're in" : "Design review"}</p>
          <p className="truncate text-[15px] leading-[20px] text-white/55">{inCall ? "4 on the call · 00:12" : "Mia, Leo and Ana waiting"}</p>
        </div>
        <Action label={inCall ? "Leave" : "Join"} primary={!inCall} onPress={flip} className="h-[51px] px-[28px]" />
      </div>
    </DitherTransition>
  );
}

export function DitherScenes({ t, only }: { t: Tuning; only?: "flight" | "deploy" | "call" }) {
  if (only === "flight") return <FlightCard t={t} />;
  if (only === "deploy") return <DeployCard t={t} />;
  if (only === "call") return <CallPill t={t} />;
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-[22px]">
      <FlightCard t={t} />
      <div className="flex w-[442px] max-w-full flex-col gap-[18px]">
        <DeployCard t={t} />
        <CallPill t={t} />
      </div>
    </div>
  );
}
