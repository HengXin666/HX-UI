import { useRef, useState, type ReactNode } from "react";
import { CircleCheck, Plane, Rocket } from "lucide-react";
import { PixelField } from "@/effects/pixel-field";
import { cn } from "@/lib/utils";
import type { Knobs } from "./pixel-field.knobs";

interface Face { body: ReactNode; action: string }

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <div className="divide-y divide-white/[0.07] rounded-[14px] bg-[#252525] px-[18px]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-3 py-[11px] text-[15px] sm:text-[16px]">
          <span className="text-white/55">{k}</span>
          <span className="font-medium text-white tabular-nums">{v}</span>
        </div>
      ))}
    </div>
  );
}

/** A card whose primary button sends a dither wave across it and swaps its content behind the wave */
function WaveCard({ faces, k, className, pill }: { faces: [Face, Face]; k: Knobs; className?: string; pill?: boolean }) {
  const card = useRef<HTMLDivElement>(null);
  const [plays, setPlays] = useState(0);
  const [side, setSide] = useState(0);
  const [busy, setBusy] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [origin, setOrigin] = useState<[number, number]>([0.5, 0.9]);
  const face = faces[side];
  const press = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (busy) return;
    const c = card.current?.getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect();
    if (c) setOrigin([(b.left + b.width / 2 - c.left) / c.width, (b.top + b.height / 2 - c.top) / c.height]);
    setBusy(true);
    setGlitch(true);
    const lead = 410 / k.speed, ms = 1300 / k.speed;
    window.setTimeout(() => setPlays((n) => n + 1), lead);
    window.setTimeout(() => setSide((s) => 1 - s), lead + ms * 0.15);
    window.setTimeout(() => setGlitch(false), lead + ms * 0.55);
  };
  const button = (
    <button
      type="button"
      onClick={press}
      disabled={busy}
      className={cn(
        "relative h-[49px] shrink-0 overflow-hidden rounded-full px-6 text-[15px] font-medium transition-[transform,background-color] active:scale-[0.98] sm:text-[16px]",
        pill ? "" : "mt-5 w-full",
        side === 0 ? "bg-white text-black" : "bg-white/[0.09] text-white",
      )}
    >
      {busy && side === 0 && glitch && <PixelField mode={{ kind: "field", level: 0.5 }} palette={["var(--background)"]} pixelSize={4} gap={0} radius={999} dither="bayer4" />}
      <span className="relative">{face.action}</span>
    </button>
  );
  return (
    <div
      ref={card}
      className={cn("relative isolate overflow-hidden bg-[#181818] text-white", pill ? "flex items-center gap-4 rounded-[37px] py-3 pl-4 pr-3" : "rounded-[24px] p-[17px]", className)}
    >
      <div className={cn("min-w-0", pill && "flex-1")} style={glitch ? { textShadow: "-2.5px 0 var(--destructive), 2.5px 0 var(--chart-2)", filter: "saturate(1.4)" } : undefined}>
        {face.body}
      </div>
      {button}
      <PixelField
        mode={{ kind: "wave", shape: pill ? "linear" : "radial" }}
        trigger="play"
        play={plays}
        origin={origin}
        direction={-90}
        palette={k.palette}
        pixelSize={4 * k.pixelScale}
        gap={k.pixelScale}
        cellRadius={k.round ? k.pixelScale : 0}
        density={k.density}
        speed={k.speed}
        glow={0.3 * k.glow}
        dither={k.dither}
        onDone={() => setBusy(false)}
      />
    </div>
  );
}

const big = "font-mono text-[34px] leading-none tracking-tight";

const boarding: [Face, Face] = [
  {
    body: (
      <>
        <div className="flex flex-col items-center pt-3 text-center">
          <Plane className="size-9 -rotate-45 fill-white" />
          <p className="mt-3 text-[15px] text-white/60 sm:text-[16px]">TP 209 · 里斯本 → 纽约</p>
          <p className="mt-2"><span className={big}>08:40</span> <span className="text-[16px] text-white/55">起飞</span></p>
        </div>
        <div className="mt-4"><Rows rows={[["乘客", "Ana Ribeiro"], ["座位", "14A · 靠窗"], ["行李", "1 件手提 · 1 件托运"]]} /></div>
      </>
    ),
    action: "确认值机",
  },
  {
    body: (
      <>
        <div className="flex flex-col items-center pt-3 text-center">
          <CircleCheck className="size-9 fill-[var(--success)] text-[#181818]" />
          <p className="mt-3 text-[15px] text-white/60 sm:text-[16px]">登机牌 · Ana Ribeiro</p>
          <p className="mt-2"><span className={big}>08:05</span> <span className="text-[16px] text-white/55">开始登机</span></p>
        </div>
        <div className="mt-4"><Rows rows={[["登机口", "B12"], ["座位", "14A"], ["登机组", "第 3 组"]]} /></div>
      </>
    ),
    action: "添加到钱包",
  },
];

const deploy: [Face, Face] = [
  {
    body: (
      <>
        <div className="flex items-center justify-between px-1 text-[16px]"><span className="font-medium">部署到生产环境</span><span className="text-white/50">acme-web</span></div>
        <p className="mt-4 text-center"><span className={big}>2.5.0</span> <span className="text-[16px] text-white/55">新版本</span></p>
        <div className="mt-4"><Rows rows={[["变更", "来自 main 的 12 个提交"], ["检查", "24 项全部通过"]]} /></div>
      </>
    ),
    action: "部署 2.5.0",
  },
  {
    body: (
      <>
        <div className="flex items-center justify-between px-1 text-[16px]"><span className="flex items-center gap-1.5 font-medium"><Rocket className="size-4 text-[var(--success)]" />已上线</span><span className="text-white/50">用时 38 秒</span></div>
        <p className="mt-4 text-center"><span className={big}>2.5.0</span> <span className="text-[16px] text-white/55">运行中</span></p>
        <div className="mt-4"><Rows rows={[["覆盖用户", "100%"], ["回滚", "2.4.3, 一键回滚"]]} /></div>
      </>
    ),
    action: "打开站点",
  },
];

const avatars = (
  <div className="flex shrink-0 -space-x-2.5">
    {["var(--chart-4)", "var(--chart-2)", "var(--warning)"].map((c, i) => (
      <span key={i} className="grid size-9 place-items-center rounded-full text-[13px] font-medium text-white ring-2 ring-[#181818]" style={{ background: `color-mix(in oklch, ${c} 70%, #222)` }}>{["M", "L", "A"][i]}</span>
    ))}
  </div>
);

const call: [Face, Face] = [
  { body: <div className="flex items-center gap-3">{avatars}<div className="min-w-0"><p className="truncate text-[16px] font-medium">设计评审</p><p className="truncate text-[14px] text-white/55">Mia, Leo 和 Ana 在等你</p></div></div>, action: "加入" },
  { body: <div className="flex items-center gap-3">{avatars}<div className="min-w-0"><p className="truncate text-[16px] font-medium">通话中 · 00:12</p><p className="truncate text-[14px] text-white/55">麦克风已开, 摄像头已关</p></div></div>, action: "离开" },
];

export function WaveScene({ k }: { k: Knobs }) {
  return (
    <div className="dark flex w-full flex-wrap items-start justify-center gap-5 px-4 py-8">
      <WaveCard faces={boarding} k={k} className="w-[332px] max-w-full" />
      <div className="hidden w-[442px] flex-col gap-5 lg:flex">
        <WaveCard faces={deploy} k={k} />
        <WaveCard faces={call} k={k} pill />
      </div>
    </div>
  );
}
