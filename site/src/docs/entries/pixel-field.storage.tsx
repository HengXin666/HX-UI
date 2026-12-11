import { useEffect, useRef, useState } from "react";
import { AppWindow, Archive, Clapperboard, Code, FileText, Image, Music, RefreshCw, Settings, Trash2 } from "lucide-react";
import { PixelField } from "@/effects/pixel-field";
import { cn } from "@/lib/utils";
import type { Knobs } from "./pixel-field.knobs";

interface Category { id: string; name: string; gb: number; color: string; icon: typeof Image; clearable?: boolean }

const TOTAL = 512;
const CATS: Category[] = [
  { id: "apps", name: "应用", gb: 52.6, color: "var(--info)", icon: AppWindow },
  { id: "dev", name: "开发者", gb: 36.3, color: "var(--success)", icon: Code },
  { id: "photos", name: "照片", gb: 58.6, color: "var(--chart-4)", icon: Image },
  { id: "movies", name: "影片", gb: 44.1, color: "var(--brand)", icon: Clapperboard },
  { id: "docs", name: "文稿", gb: 41.7, color: "var(--chart-2)", icon: FileText },
  { id: "music", name: "音乐", gb: 12.1, color: "var(--chart-3)", icon: Music },
  { id: "system", name: "系统数据", gb: 34.2, color: "var(--muted-foreground)", icon: Settings },
  { id: "caches", name: "缓存", gb: 46.8, color: "var(--warning)", icon: Archive, clearable: true },
  { id: "trash", name: "废纸篓", gb: 31.4, color: "var(--destructive)", icon: Trash2 },
];

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Storage card: each category is a dithered pixel block; scanning lights them from a moving front, clearing disintegrates one */
export function StorageScene({ k }: { k: Knobs }) {
  const [scan, setScan] = useState(1);
  const [scanning, setScanning] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [clearing, setClearing] = useState(0);
  const [cleared, setCleared] = useState(false);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const gbOf = (c: Category) => (cleared && c.clearable ? 0 : c.gb);
  const used = CATS.reduce((s, c) => s + gbOf(c), 0);
  const startScan = () => {
    if (scanning) return;
    const t0 = performance.now(), ms = 3600 / k.speed;
    setScanning(true);
    setCleared(false);
    setClearing(0);
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      setScan(ease(t));
      if (t < 1) raf.current = requestAnimationFrame(tick);
      else setScanning(false);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const hover = (id: string | null) => (e: React.PointerEvent) => e.pointerType === "mouse" && setFocus(id);
  const tap = (id: string) => () => setFocus((f) => (f === id ? null : id));

  let acc = 0;
  const lastId = [...CATS].reverse().find((c) => gbOf(c) > 0)?.id;
  const front = scan * used;
  const pitch = 5.5 * k.pixelScale;
  return (
    <div className="dark w-full max-w-[616px] px-4 py-6">
      <div className="rounded-[18px] bg-[#17191a] px-[22px] pb-4 pt-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="tabular-nums"><span className="text-[26px] font-semibold tracking-tight">{(used * scan).toFixed(1)} GB</span> <span className="text-[15px] text-white/55">已用, 共 {TOTAL} GB</span></p>
            <p className="mt-1 text-[14px] text-white/25 tabular-nums">{scanning ? "正在扫描…" : `可用 ${(TOTAL - used).toFixed(1)} GB`}</p>
          </div>
          <button type="button" onClick={startScan} disabled={scanning} className="flex items-center gap-1.5 whitespace-nowrap py-1 text-[15px] text-white/55 transition-colors hover:text-white disabled:opacity-50">
            <RefreshCw className={cn("size-4", scanning && "animate-spin")} />重新扫描
          </button>
        </div>

        <div className="relative mt-5 h-20 rounded-[12px] ring-1 ring-white/[0.06]">
          <PixelField mode={{ kind: "field", level: 0 }} palette={["var(--muted-foreground)"]} ghost={0.1} pixelSize={pitch} gap={1.5 * k.pixelScale} />
          <div className="absolute inset-0 flex">
            {CATS.map((c, i) => {
              const s0 = acc, gb = gbOf(c);
              const first = i === 0, last = c.id === lastId;
              acc += gb;
              const p = gb > 0 ? Math.max(0, Math.min(1, (front - s0) / gb)) : 0;
              const live = scanning && p > 0 && p < 1;
              const out = c.clearable && clearing > 0;
              return (
                <div
                  key={c.id}
                  onPointerEnter={hover(c.id)}
                  onPointerLeave={hover(null)}
                  onClick={tap(c.id)}
                  className={cn("relative h-full transition-[opacity,width] duration-300", focus && focus !== c.id && "opacity-35")}
                  style={{ width: `${(gb / TOTAL) * 100}%` }}
                >
                  <div
                    className={cn("absolute inset-y-0 left-0 border-[1.5px]", first && "rounded-l-[11px]", last && "rounded-r-[11px]")}
                    style={{
                      width: `${(out ? (cleared ? 0 : 1) : p) * 100}%`,
                      opacity: p > 0 || out ? 1 : 0,
                      borderColor: c.color,
                      background: `color-mix(in oklch, ${c.color} 18%, transparent)`,
                      boxShadow: `0 0 14px -2px color-mix(in oklch, ${c.color} 70%, transparent), inset 0 0 10px -4px ${c.color}`,
                    }}
                  />
                  <PixelField
                    key={out ? "out" : "in"}
                    mode={{ kind: "field", level: 0.42, ramp: 0.65, rampDirection: 180, twinkle: 0.55, scale: 3, edge: live || out ? 1 : 0, edgeWidth: pitch * 5 }}
                    trigger={out ? "play" : "progress"}
                    play={out ? 1 : 0}
                    reverse={out}
                    duration={700}
                    progress={p}
                    direction={out ? -90 : 90}
                    palette={k.palette ?? [c.color]}
                    ghost={0.2}
                    radius={first || last ? 10 : 0}
                    pixelSize={pitch}
                    gap={1.5 * k.pixelScale}
                    cellRadius={k.round ? k.pixelScale : 0}
                    density={k.density}
                    speed={k.speed}
                    glow={0.45 * k.glow}
                    dither={k.dither}
                    shed={out ? 1 : 0}
                    shedDirection={35}
                    bleed={out ? 120 : 0}
                    onDone={out ? () => setCleared(true) : undefined}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 sm:gap-x-6">
          {CATS.filter((c) => gbOf(c) > 0).map((c) => (
            <li key={c.id}>
              <button type="button" onClick={tap(c.id)} onPointerEnter={hover(c.id)} onPointerLeave={hover(null)} aria-pressed={focus === c.id} className={cn("flex w-full items-center gap-2 whitespace-nowrap text-left text-[13px] transition-opacity sm:text-[14px] xl:gap-2.5 xl:text-[15px]", focus && focus !== c.id && "opacity-40")}>
                <c.icon className="size-4 shrink-0 sm:size-[18px]" style={{ color: c.color }} />
                <span className="text-white/90">{c.name}</span>
                <span className="ml-auto text-white/45 tabular-nums">{c.gb.toFixed(1)} GB</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          <p className="flex items-center gap-2 text-[13px] text-white/35">
            <Archive className="size-4 text-[var(--warning)]" />
            {cleared ? "已清理 46.8 GB 缓存" : "缓存占用 46.8 GB, 应用需要时会重新生成"}
          </p>
          <button
            type="button"
            onClick={() => setClearing((n) => n + 1)}
            disabled={scanning || cleared || clearing > 0}
            className="h-10 whitespace-nowrap rounded-[12px] bg-white/[0.08] px-4 text-[15px] font-medium text-white transition-colors hover:bg-white/[0.12] disabled:opacity-40"
          >
            清理缓存
          </button>
        </div>
      </div>
    </div>
  );
}
