import type { DocEntry } from "../types";

const D = { grid: false, labelWidth: 52 };

export const blueprintTimeTracks: DocEntry = {
  slug: "blueprint-time-tracks",
  name: "TimeTracks",
  en: "Time Tracks",
  title: "时间轴轨道",
  section: "ui",
  group: "编辑器",
  description: "一条迷你 DAW 条：几条轨道共用一根时间轴 [t0, t1]——波形（镜像竖条）、钢琴卷帘（每段一个音高，相邻的连细线）、响度条（实心 = 重音，宽了显示字）、几行打点（kick / snare / hat）、按时段铺开的缩略图、带字的时段块（可点），外加穿过所有轨道的拍线和底部时刻刻度。为蓝图卡片体（renderNodeBody）和侧栏设计：纯 HTML + 每轨一个 svg，无 hook、无状态。播放头读祖先元素上的 CSS 变量 --hx-tt-at（0..1），宿主每帧写变量即可，React 不重渲染；画图区和时段块带 data-nodrag，放在蓝图卡片里点它们不会选中或拖动卡片。",
  file: "src/blueprint/ui/time-tracks.tsx",
  importFrom: "@/blueprint/ui",
  demo: () => import("./blueprint-time-tracks.demo"),
  source: () => import("./blueprint-time-tracks.demo.tsx?raw").then((m) => m.default),
  stageHeight: 380,
  remountOnChange: false,
  defaults: { ...D, grid: true, playhead: true, empty: false },
  componentDefaults: D,
  demoOnly: ["playhead", "empty"],
  controls: [
    { type: "toggle", key: "grid", label: "拍线" },
    { type: "toggle", key: "playhead", label: "播放头 (--hx-tt-at)" },
    { type: "toggle", key: "empty", label: "空轨道提示" },
    { type: "select", key: "labelWidth", label: "标签列", options: [{ value: "52", label: "52 px" }, { value: "72", label: "72 px" }, { value: "0", label: "不要" }] },
  ],
  usage: (v) => `import { TimeTracks, type TimeTrack } from "@/blueprint/ui";

// 每条轨道一个 kind; 时间都是秒, 与 t0 / t1 同一时钟
const tracks: TimeTrack[] = [
  { kind: "spans", id: "lines", label: "歌词", items: lines.map((l) => ({ id: l.id, t0: l.t0, t1: l.t1, label: l.text })), onPick: (s) => select(s.id) },
  { kind: "wave", id: "vocals", label: "人声", tone: 1, values: vocalPeaks },          // 0..1, 均匀铺满 [t0, t1]
  { kind: "steps", id: "pitch", label: "音高", tone: 3, items: syllables.map((s) => ({ t0: s.s, t1: s.e, v: s.midi, strong: s.stress })) },
  { kind: "bars", id: "loud", label: "响度", tone: 2, items: syllables.map((s) => ({ t0: s.s, t1: s.e, v: s.level, strong: s.stress, label: s.text })) },
  { kind: "marks", id: "drums", label: "鼓点", rows: ["kick", "snare", "hat"], marks: hits.map((h) => ({ t: h.t, row: ROW[h.kind] })) },
  { kind: "images", id: "shots", label: "画面", images: shots.map((s) => ({ t0: s.t0, t1: s.t1, src: s.thumb })), empty: "未收集" },
];

// 播放头: 每帧写变量, 不进 React
useEffect(() => clock.subscribe((t) => host.current?.style.setProperty("--hx-tt-at", String((t - t0) / (t1 - t0)))), []);

<div ref={host}>
  <TimeTracks t0={t0} t1={t1} tracks={tracks}${v.grid ? " grid={beats}" : ""}${Number(v.labelWidth) !== 52 ? ` labelWidth={${v.labelWidth}}` : ""} onSeek={(t) => clock.seek(t)} />
</div>`,
  props: [
    { name: "t0 / t1", type: "number", description: "时间轴的起止（秒）。所有轨道、拍线、刻度都按它换算到 0..1。" },
    { name: "tracks", type: "TimeTrack[]", description: "轨道，从上到下。共有字段 id、label、height（px，默认 28；images 40、spans 22）、tone、empty（没数据时画图区里的一行提示）。kind：wave（values 0..1，均匀铺满）、steps（items 的 v 是音高，range 默认数据最小到最大）、bars（items 的 v 0..1，strong 实心，够宽时显示 label）、marks（marks 的 t / row / v，rows 是每行的名字）、images（t0 / t1 / src，懒加载）、spans（带字时段块，给 onPick 就是按钮）。" },
    { name: "tone", type: "\"accent\" | \"muted\" | 1 | 2 | 3 | 4 | 5", default: "\"accent\"", description: "轨道（或单个 span / mark）的颜色：accent 读卡片的 --bp-accent，muted 是 --muted-foreground，数字是 --chart-N。marks 不给 tone 时按行取 --chart-(row+1)。" },
    { name: "grid", type: "number[]", description: "穿过所有轨道的竖线（拍）。" },
    { name: "axis", type: "boolean", default: "true", description: "底部时刻刻度，按跨度自动挑步长（最多 10 个）。" },
    { name: "labelWidth", type: "number", default: "52", description: "左侧轨道名一列的宽度，0 不要。" },
    { name: "onSeek", type: "(t: number) => void", description: "点画图区给出指针下的时刻。画图区带 data-nodrag：在蓝图卡片里点它只 seek，不选卡不拖动。" },
    { name: "--hx-tt-at", type: "CSS 变量 (0..1)", description: "播放头位置，写在任意祖先元素上；不在 0..1 时隐藏。每帧改它只触发合成，不重渲染 React。" },
    { name: "axisTicks / tickStep / wavePath / stepsPaths", type: "@/blueprint/ui", description: "同一套计算的纯函数（刻度、波形 path、钢琴卷帘 path），宿主自己画时可复用。" },
  ],
  themeVars: [
    { name: "--hx-tt-line", default: "color-mix(in oklab, var(--border) 70%, transparent)", description: "轨道分隔线与拍线" },
    { name: "--hx-tt-cursor", default: "var(--destructive)", description: "播放头" },
  ],
};
