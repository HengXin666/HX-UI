import { useEffect, useMemo, useRef } from "react";
import { TimeTracks, type TimeTrack } from "@/blueprint/ui";
import type { DemoProps } from "../types";

// 演示数据为虚构: 一段 12 秒的副歌. 人声 / 伴奏波形, 每个音节的音高与响度, 三行鼓点, 两句歌词, 拍线; 播放头每帧只写 CSS 变量.

const T0 = 60, T1 = 72;
const rnd = (k: number) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
const SYL = "あおいそらをこえてきのうよりもっとちかづけたら".split("");
const syllables = SYL.map((text, i) => {
  const t0 = 60.6 + i * 0.44 + (i >= 12 ? 0.9 : 0), t1 = t0 + 0.4;
  return { text, t0, t1, midi: 64 + Math.round(4 * Math.sin(i / 2.3) + (i % 5 === 4 ? 3 : 0)), db: -18 + 10 * rnd(i + 3), strong: i % 5 === 4 };
});
const beats = Array.from({ length: 25 }, (_, i) => T0 + i * 0.5);
const drums = beats.flatMap((b, i) => [
  ...(i % 2 === 0 ? [{ t: b, row: 0 }] : [{ t: b, row: 1 }]),
  { t: b + 0.25, row: 2, v: 0.5 },
]);
const wave = (seed: number, gain: number) => Array.from({ length: 360 }, (_, i) => {
  const t = T0 + ((i + 0.5) / 360) * (T1 - T0);
  const sing = syllables.some((s) => t >= s.t0 && t <= s.t1 + 0.1) ? 1 : 0.15;
  return Math.min(1, gain * (0.35 + 0.65 * rnd(i * 7 + seed)) * (seed ? 0.7 + 0.3 * Math.abs(Math.sin(t * Math.PI * 2)) : sing));
});

export default function TimeTracksDemo({ values }: DemoProps) {
  const host = useRef<HTMLDivElement>(null);
  const play = values.playhead !== false;
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    if (!play) { el.style.removeProperty("--hx-tt-at"); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      el.style.setProperty("--hx-tt-at", ((((now - start) / 1000) % (T1 - T0)) / (T1 - T0)).toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play]);
  const tracks = useMemo<TimeTrack[]>(() => {
    const lo = Math.min(...syllables.map((s) => s.db)) - 3, hi = Math.max(...syllables.map((s) => s.db));
    const all: TimeTrack[] = [
      { kind: "spans", id: "lines", label: "歌词", items: [
        { id: "a", t0: 60.6, t1: 65.9, label: "青い空を越えて" }, { id: "b", t0: 66.8, t1: 71.6, label: "昨日よりもっと近づけたら" }] },
      { kind: "wave", id: "vocals", label: "人声", height: 36, tone: 1, values: wave(0, 1) },
      { kind: "wave", id: "backing", label: "伴奏", height: 26, tone: "muted", values: wave(5, 0.6) },
      { kind: "steps", id: "pitch", label: "音高", height: 40, tone: 3, items: syllables.map((s) => ({ t0: s.t0, t1: s.t1, v: s.midi, strong: s.strong })) },
      { kind: "bars", id: "loud", label: "响度", height: 30, tone: 2, items: syllables.map((s) => ({ t0: s.t0, t1: s.t1, v: (s.db - lo) / (hi - lo), strong: s.strong, label: s.text })) },
      { kind: "marks", id: "drums", label: "鼓点", height: 40, rows: ["kick", "snare", "hat"], marks: drums },
      { kind: "images", id: "shots", label: "画面", images: [], empty: "未收集" },
    ];
    return all.filter((t) => values.empty || t.id !== "shots");
  }, [values.empty]);
  return (
    <div ref={host} className="h-full w-full p-4">
      <div className="h-[330px] rounded-lg border border-border bg-card p-3">
        <TimeTracks t0={T0} t1={T1} tracks={tracks} grid={values.grid ? beats : undefined} labelWidth={Number(values.labelWidth)} />
      </div>
    </div>
  );
}
