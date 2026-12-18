import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Blueprint, NodeCard, useBlueprint, type BlueprintHandle, type TraceMode } from "@/blueprint/ui";
import type { BlueprintGraph, BlueprintNode } from "@/blueprint";
import type { DemoProps } from "../types";
import { boardRegistry, CARDS, KIND_LABEL, KINDS, karaokeBoard, laneOf, stressBoard, type CardData } from "./blueprint-board.data";

// 演示数据为虚构. 卡拉 OK 制作的出处网络: 来源 -> 研究与证据 -> 歌曲数据 -> 逐句蓝图 -> 成品.
// 点一张卡片, 它的上游和下游整条链高亮, 其余变暗; 拖动空白或卡片平移, 滚轮缩放.

/** Small inline thumbnails in token colours (a real board passes image urls to NodeCard). */
function Thumb({ kind }: { kind: NonNullable<CardData["thumb"]> }) {
  if (kind === "frame") {
    return (
      <svg viewBox="0 0 52 52" fill="currentColor">
        <rect width="52" height="52" opacity="0.14" />
        <path d="M0 40 L14 28 L24 36 L36 22 L52 38 V52 H0 Z" opacity="0.4" />
        <circle cx="38" cy="13" r="5" opacity="0.55" />
        <path d="M21 18 L31 24 L21 30 Z" opacity="0.9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 52 52" fill="currentColor">
      <rect width="52" height="52" opacity="0.1" />
      {[10, 17, 24, 31, 38].map((y, i) => <rect key={y} x="9" y={y} width={i % 2 ? 26 : 34} height="3" rx="1.5" opacity={kind === "scan" ? 0.35 : 0.55} />)}
    </svg>
  );
}

/** Module-level, so the reference is stable and every card body stays memoised. */
function renderCard(node: BlueprintNode) {
  const c = CARDS.get(node.id);
  if (!c) return null;
  return (
    <NodeCard
      lines={c.lines}
      thumb={c.thumb ? <Thumb kind={c.thumb} /> : undefined}
      spark={c.spark}
      wave={c.wave}
      quote={c.quote}
      link={c.link}
      meta={c.meta}
    />
  );
}

/** Wire summary groups (wires="chain", nothing traced) and the overview line when zoomed out; module-level = stable. */
const laneKey = (node: BlueprintNode) => String(laneOf(node));
const summary = (node: BlueprintNode) => {
  const c = CARDS.get(node.id);
  return c?.lines?.[0] ?? c?.quote;
};

export interface BenchResult {
  nodes: number;
  edges: number;
  layoutMs: number;
  mountMs: number;
  panFps1x: number;
  panP95Ms1x: number;
  panFpsFit: number;
  zoomFps: number;
  traceApplyMs: number;
  traceFrameMs: number;
  selectFrameMs: number;
  domNodesVisible: number;
}

const nextFrame = () => new Promise<number>((r) => requestAnimationFrame((t) => r(t)));
/** After the next frame is produced (rAF, then a task after paint). */
const afterPaint = () => new Promise<number>((r) => requestAnimationFrame(() => setTimeout(() => r(performance.now()), 0)));

async function frames(n: number, step: (i: number) => void) {
  const ts: number[] = [];
  for (let i = 0; i < n; i++) {
    step(i);
    ts.push(await nextFrame());
  }
  const d = ts.slice(1).map((t, i) => t - ts[i]!).sort((a, b) => a - b);
  const mean = d.reduce((s, x) => s + x, 0) / Math.max(1, d.length);
  return { fps: 1000 / mean, p95: d[Math.floor(d.length * 0.95)] ?? 0 };
}

async function runBench(ed: BlueprintHandle, root: HTMLElement, base: Pick<BenchResult, "layoutMs" | "mountMs">): Promise<BenchResult> {
  const g = ed.graph;
  const prev = ed.traceMode;
  ed.setTrace("off");
  ed.clearSelection();
  await afterPaint();
  // pan at 100 % in the middle of the board
  const mid = g.nodes[Math.floor(g.nodes.length / 2)]!;
  ed.setViewport({ x: root.clientWidth / 2 - mid.x, y: root.clientHeight / 2 - mid.y, z: 1 });
  await afterPaint();
  const pan1 = await frames(120, (i) => ed.panBy(i % 60 < 30 ? -24 : 24, i % 40 < 20 ? -14 : 14));
  // zoom sweep 1 -> 0.2 -> 1
  const zoom = await frames(90, (i) => ed.zoomAt(root.clientWidth / 2, root.clientHeight / 2, i < 45 ? 0.965 : 1 / 0.965));
  // pan with the whole board on screen
  ed.fit();
  await afterPaint();
  const panFit = await frames(90, (i) => ed.panBy(i % 30 < 15 ? -6 : 6, 0));
  // trace: explicit roots (no React render), then real selections (React re-renders changed cards)
  ed.setViewport({ x: root.clientWidth / 2 - mid.x, y: root.clientHeight / 2 - mid.y, z: 0.8 });
  ed.setTrace("both");
  await afterPaint();
  const picks = Array.from({ length: 20 }, (_, i) => g.nodes[(i * 97) % g.nodes.length]!.id);
  let apply = 0, traceFrame = 0, selectFrame = 0;
  for (const id of picks) {
    const t0 = performance.now();
    ed.setTrace("both", [id]);
    apply += performance.now() - t0;
    traceFrame += (await afterPaint()) - t0;
  }
  ed.setTrace("both");
  for (const id of picks) {
    const t0 = performance.now();
    ed.select([id]);
    selectFrame += (await afterPaint()) - t0;
  }
  const visible = root.querySelectorAll(".bp-world > [data-node]:not([data-cull])").length;
  ed.setTrace(prev);
  return {
    nodes: g.nodes.length, edges: g.edges.length, ...base,
    panFps1x: pan1.fps, panP95Ms1x: pan1.p95, panFpsFit: panFit.fps, zoomFps: zoom.fps,
    traceApplyMs: apply / picks.length, traceFrameMs: traceFrame / picks.length, selectFrameMs: selectFrame / picks.length,
    domNodesVisible: visible,
  };
}

export default function BlueprintBoardDemo({ values: v }: DemoProps) {
  const stress = v.scale === "stress";
  return <Board key={stress ? "stress" : "board"} stress={stress} v={v} />;
}

function Board({ stress, v }: { stress: boolean; v: DemoProps["values"] }) {
  const t0 = useRef(performance.now());
  const [built] = useState(() => (stress ? stressBoard() : karaokeBoard()));
  const ed = useBlueprint({ registry: boardRegistry, initial: built.graph, renderNodeBody: renderCard });
  const host = useRef<HTMLDivElement>(null);
  const [mountMs, setMountMs] = useState<number | undefined>();
  const [bench, setBench] = useState<BenchResult | "running" | undefined>();

  useLayoutEffect(() => {
    // first frame after mount: layout + React + DOM for every card
    void afterPaint().then((t) => setMountMs(t - t0.current));
  }, []);
  // dev server or ?bpbench in the url: lets a profiling script drive this editor (pan / zoom / trace)
  useEffect(() => {
    if (!import.meta.env.DEV && !new URLSearchParams(location.search).has("bpbench")) return;
    const w = window as unknown as { __bpBoard?: unknown };
    w.__bpBoard = ed;
    return () => { if (w.__bpBoard === ed) delete w.__bpBoard; };
  }, [ed]);
  // start on the chain of the lyrics node so the trace is visible right away
  useEffect(() => {
    if (!stress) ed.select(["d_lyrics"]);
  }, [ed, stress]);

  const start = async () => {
    const root = host.current?.querySelector<HTMLElement>(".bp-root");
    if (!root || bench === "running") return;
    setBench("running");
    const r = await runBench(ed, root, { layoutMs: built.ms, mountMs: mountMs ?? 0 });
    (window as unknown as { __bpBoardBench?: BenchResult }).__bpBoardBench = r;
    setBench(r);
  };

  const graph: BlueprintGraph = ed.graph;
  return (
    <div ref={host} className="absolute inset-0">
      <Blueprint
        editor={ed}
        readOnly={Boolean(v.readOnly)}
        trace={String(v.trace) as TraceMode}
        cull={v.cull === "auto" ? "auto" : v.cull === "on"}
        minimap={Boolean(v.minimap)}
        wires={v.wires === "chain" ? "chain" : "all"}
        wireBundle={laneKey}
        nodeSummary={v.overview ? summary : undefined}
        breadcrumb={false}
        issues={false}
        wheel="zoom"
        aria-label="卡拉 OK 出处证据板"
        className="h-full w-full"
      >
        <div data-bp-overlay className="absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-popover/95 px-3 py-2 text-[11px] text-popover-foreground shadow-sm">
          {KINDS.map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: `var(--hx-bp-accent-${k})` }} />
              {KIND_LABEL[k]}
            </span>
          ))}
          <span className="text-muted-foreground">· {graph.nodes.length} 张卡片 / {graph.edges.length} 条连线</span>
        </div>
        <div data-bp-overlay className="absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded-lg border bg-popover/95 px-3 py-2 text-[11px] text-popover-foreground shadow-sm">
          <button type="button" onClick={start} disabled={bench === "running"}
            className="rounded-md border bg-background px-2 py-1 font-medium transition-opacity hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60">
            {bench === "running" ? "测速中…" : "测速"}
          </button>
          <span className="tabular-nums text-muted-foreground">
            布局 {built.ms.toFixed(0)}ms · 首帧 {mountMs === undefined ? "…" : `${mountMs.toFixed(0)}ms`}
            {bench && bench !== "running"
              ? ` · 平移 ${bench.panFps1x.toFixed(0)}fps (100%) / ${bench.panFpsFit.toFixed(0)}fps (全图) · 缩放 ${bench.zoomFps.toFixed(0)}fps · 追溯 ${bench.traceApplyMs.toFixed(2)}ms (到下一帧 ${bench.traceFrameMs.toFixed(1)}ms) · 点选到下一帧 ${bench.selectFrameMs.toFixed(1)}ms`
              : ""}
          </span>
        </div>
      </Blueprint>
    </div>
  );
}
