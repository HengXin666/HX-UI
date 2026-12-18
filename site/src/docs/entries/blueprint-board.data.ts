import { applyLayout, createRegistry, defineTypes, laneLayout, type BlueprintComment, type BlueprintEdge, type BlueprintGraph, type BlueprintNode, type LaneFrame } from "@/blueprint";

// 演示数据为虚构: 一首虚构歌曲的卡拉 OK 制作出处网络, 节点, 链接和数值都不对应真实作品.

export const LANES = ["来源", "研究与证据", "歌曲数据", "逐句蓝图", "成品"] as const;
export const KINDS = ["web", "audio", "mv", "pv", "manual", "derived", "ai"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = { web: "网页", audio: "音频", mv: "MV", pv: "PV", manual: "人工", derived: "派生", ai: "AI" };

/** Card height reserved for the body per lane (graph units). */
const BODY = [96, 104, 84, 64, 72];
const WIDTH = [236, 248, 236, 220, 236];

const types = defineTypes({ evidence: { color: "bp-any", label: "出处" } });

/** One card type per (lane, provenance kind): the accent comes from the kind, the size from the lane. */
export const boardRegistry = createRegistry(types, LANES.flatMap((lane, l) => KINDS.map((k) => types.defineNode({
  id: `board.${l}.${k}`, title: lane, category: lane, kind: "default", accent: k, width: WIDTH[l]!, bodyHeight: BODY[l]!,
  inputs: l > 0 ? [{ id: "in", type: "evidence", label: "依据", multi: true, default: null }] : [],
  outputs: l < 4 ? [{ id: "out", type: "evidence", label: "支撑", multi: true }] : [],
}))));

export interface CardData {
  readonly lines?: readonly string[];
  readonly quote?: string;
  readonly link?: { readonly href: string; readonly label: string };
  readonly spark?: readonly number[];
  readonly wave?: readonly number[];
  readonly thumb?: "frame" | "doc" | "scan";
  readonly meta?: string;
}

/** Card content lives with the host, keyed by node id (the graph stays plain JSON). */
export const CARDS = new Map<string, CardData>();

export const laneOf = (n: BlueprintNode) => Number(n.type.split(".")[1] ?? 0);
export const kindOf = (n: BlueprintNode) => (n.type.split(".")[2] ?? "derived") as Kind;

let seed = 1;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const series = (n: number, smooth = 0.6) => {
  let v = rnd();
  return Array.from({ length: n }, () => (v = v * smooth + rnd() * (1 - smooth)));
};

interface Spec { id: string; lane: number; kind: Kind; title: string; from?: string[]; card: CardData }

const LINES = [
  "夜风吹过旧站台", "你说灯会替我们等", "我把名字写在车窗", "雾气里慢慢变轻",
  "若明天还下着雨", "就把伞留在门口", "副歌里的那一句", "我们一起唱到最后",
  "旧磁带转了又转", "像心跳没有停", "如果你还记得", "这一首就叫晴",
];

const SPECS: Spec[] = [
  { id: "s_mv", lane: 0, kind: "mv", title: "官方 MV", card: { thumb: "frame", lines: ["视频 4:12 · 1080p", "字幕内嵌, 有两处改词"], link: { href: "https://example.com/mv", label: "example.com/mv" } } },
  { id: "s_pv", lane: 0, kind: "pv", title: "巡演现场 PV", card: { thumb: "frame", lines: ["现场版 4:30", "副歌多一遍"], link: { href: "https://example.com/pv", label: "example.com/pv" } } },
  { id: "s_flac", lane: 0, kind: "audio", title: "专辑音源", card: { wave: series(48, 0.3), lines: ["44.1 kHz · 24 bit", "专辑版 4:08"], meta: "sha 9f3c" } },
  { id: "s_site", lane: 0, kind: "web", title: "歌词站页面", card: { thumb: "doc", lines: ["用户提交的歌词", "第 7 句与歌词本不同"], link: { href: "https://example.com/lyrics", label: "example.com/lyrics" } } },
  { id: "s_wiki", lane: 0, kind: "web", title: "百科条目", card: { thumb: "doc", lines: ["发行信息与曲式", "BPM 标注 92"], link: { href: "https://example.com/wiki", label: "example.com/wiki" } } },
  { id: "s_talk", lane: 0, kind: "web", title: "作词人访谈", card: { quote: "副歌那句录音前一晚才改掉。", link: { href: "https://example.com/talk", label: "example.com/talk" } } },
  { id: "s_book", lane: 0, kind: "manual", title: "CD 歌词本扫描", card: { thumb: "scan", lines: ["第 3 页, 人工录入", "含振假名"], meta: "人工" } },
  { id: "s_ear", lane: 0, kind: "manual", title: "人工听写", card: { lines: ["两人各听写一遍", "差异 3 处"], meta: "2 人" } },

  { id: "e_ocr", lane: 1, kind: "ai", title: "MV 字幕 OCR", from: ["s_mv"], card: { lines: ["逐帧识别 312 条字幕", "置信度均值 0.94"], spark: series(24), meta: "0.94" } },
  { id: "e_diff", lane: 1, kind: "derived", title: "PV 与 MV 歌词差异", from: ["s_mv", "s_pv"], card: { lines: ["差异 2 处", "现场版副歌重复"], quote: "就把伞留在门口 / 就把伞留给门口" } },
  { id: "e_sep", lane: 1, kind: "ai", title: "人声分离", from: ["s_flac"], card: { wave: series(48, 0.45), lines: ["干声轨 + 伴奏轨"], meta: "SDR 9.1" } },
  { id: "e_beat", lane: 1, kind: "derived", title: "节拍检测", from: ["s_flac"], card: { spark: series(28, 0.8), lines: ["拍点 366 个", "首拍 0:01.92"] } },
  { id: "e_cmp", lane: 1, kind: "derived", title: "歌词三方对照", from: ["s_site", "s_book", "e_ocr"], card: { lines: ["歌词站 / 歌词本 / OCR", "采信歌词本, 2 处存疑"], meta: "3 方" } },
  { id: "e_read", lane: 1, kind: "manual", title: "读音考证", from: ["s_talk", "s_book"], card: { lines: ["「晴」读作 はれ", "依据访谈第 2 段"], quote: "这首歌的名字要读成晴天的晴。" } },
  { id: "e_struct", lane: 1, kind: "derived", title: "段落结构", from: ["e_beat", "s_wiki"], card: { lines: ["前奏 A B 副歌 × 3", "桥段 2:51"], spark: series(16, 0.2) } },
  { id: "e_quote", lane: 1, kind: "web", title: "访谈引用: 副歌改词", from: ["s_talk"], card: { quote: "最后一句从「唱到天亮」改成了「唱到最后」。", link: { href: "https://example.com/talk#q2", label: "访谈第 2 段" } } },
  { id: "e_check", lane: 1, kind: "manual", title: "听写校对", from: ["s_ear", "e_sep"], card: { lines: ["对照干声逐句确认", "3 处差异已裁定"], meta: "已裁定" } },

  { id: "d_bpm", lane: 2, kind: "derived", title: "BPM 与拍号", from: ["e_beat", "s_wiki"], card: { lines: ["92 BPM · 4/4", "桥段放慢到 88"], spark: series(32, 0.9) } },
  { id: "d_lyrics", lane: 2, kind: "derived", title: "歌词全文", from: ["e_cmp", "e_quote", "e_diff"], card: { lines: ["12 句 · 主歌 / 副歌", "版本: 专辑版"], meta: "v3" } },
  { id: "d_kana", lane: 2, kind: "manual", title: "振假名", from: ["e_read", "d_lyrics"], card: { lines: ["每句读音", "人工复核 2 次"], meta: "复核" } },
  { id: "d_sections", lane: 2, kind: "derived", title: "段落时间轴", from: ["e_struct", "d_bpm"], card: { lines: ["8 段, 对齐到小节"], spark: series(20, 0.1) } },
  { id: "d_pitch", lane: 2, kind: "ai", title: "人声音高曲线", from: ["e_sep"], card: { lines: ["F0 每 10ms 一点", "音域 G3 到 D5"], spark: series(40, 0.7) } },
  { id: "d_parts", lane: 2, kind: "manual", title: "演唱分段", from: ["e_check", "e_diff"], card: { lines: ["主唱 / 和声", "副歌第二遍和声"] } },

  ...LINES.map((text, i): Spec => {
    const t = 12.4 + i * 15.2;
    const ts = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
    return {
      id: `l${String(i + 1).padStart(2, "0")}`, lane: 3, kind: i === 6 || i === 7 ? "manual" : "derived", title: `第 ${i + 1} 句`,
      from: ["d_lyrics", "d_sections", "d_pitch", ...(i % 3 === 0 ? ["d_kana"] : []), ...(i === 6 || i === 7 ? ["d_parts"] : [])],
      card: { lines: [text, `${ts(t)} 到 ${ts(t + 3.4)}`], wave: series(28, 0.5) },
    };
  }),

  { id: "o_ass", lane: 4, kind: "derived", title: "卡拉 OK 字幕", from: LINES.map((_, i) => `l${String(i + 1).padStart(2, "0")}`), card: { lines: ["ASS · 逐字变色", "12 句全部对齐"], meta: "ass" } },
  { id: "o_practice", lane: 4, kind: "derived", title: "练唱视图", from: ["l01", "l04", "l07", "l08", "l10", "d_pitch"], card: { lines: ["音高参考线 + 歌词", "副歌重点标注"], spark: series(24, 0.6) } },
  { id: "o_report", lane: 4, kind: "ai", title: "出处报告", from: ["d_lyrics", "d_kana", "d_parts"], card: { lines: ["每句歌词的出处链", "存疑 2 处待人工"], meta: "2 存疑" } },
  { id: "o_pack", lane: 4, kind: "derived", title: "导出包", from: ["o_ass", "o_practice", "o_report"], card: { lines: ["字幕 + 伴奏 + 报告", "可直接导入练唱"], link: { href: "https://example.com/pack", label: "下载 (示例)" } } },
];

function build(specs: readonly Spec[]): BlueprintGraph {
  const nodes: BlueprintNode[] = [];
  const edges: BlueprintEdge[] = [];
  for (const s of specs) {
    nodes.push({ id: s.id, type: `board.${s.lane}.${s.kind}`, title: s.title, x: 0, y: 0 });
    CARDS.set(s.id, s.card);
    for (const f of s.from ?? []) edges.push({ id: `w_${f}_${s.id}`, from: { node: f, pin: "out" }, to: { node: s.id, pin: "in" } });
  }
  return { nodes, edges };
}

/** Lane bands drawn as comment boxes behind the cards (title grows when zoomed out). */
function laneComments(frames: readonly LaneFrame[]): BlueprintComment[] {
  return frames.map((f) => ({
    id: `lane_${f.index}`, x: f.x - 28, y: f.y - 64, w: f.w + 56, h: f.h + 100,
    title: `${f.index + 1} · ${LANES[f.index]}`, tone: "neutral" as const, moveWithNodes: false,
  }));
}

export function layoutBoard(graph: BlueprintGraph, opts: { gap?: number; wrap?: number } = {}): { graph: BlueprintGraph; ms: number; crossings: number } {
  const t0 = performance.now();
  const r = laneLayout(graph, boardRegistry, { key: laneOf, count: LANES.length, gap: opts.gap ?? 150, nodeGap: 22, ...(opts.wrap ? { wrap: opts.wrap } : {}) });
  const ms = performance.now() - t0;
  return { graph: { ...applyLayout(graph, r.positions), comments: laneComments(r.lanes) }, ms, crossings: r.crossings };
}

export function karaokeBoard() {
  seed = 1;
  return layoutBoard(build(SPECS));
}

/** 2,000 cards / 3,000 wires, same lanes and kinds, deterministic. */
export function stressBoard(n = 2000, m = 3000) {
  seed = 7;
  const share = [0.14, 0.3, 0.2, 0.28, 0.08];
  const lanes: string[][] = LANES.map(() => []);
  const specs: Spec[] = [];
  for (let i = 0; i < n; i++) {
    let r = rnd(), lane = 0;
    while (lane < 4 && r > share[lane]!) { r -= share[lane]!; lane++; }
    const kind = lane === 0 ? (["web", "audio", "mv", "pv", "manual"] as const)[Math.floor(rnd() * 5)]! : KINDS[Math.floor(rnd() * KINDS.length)]!;
    const id = `x${String(i).padStart(4, "0")}`;
    lanes[lane]!.push(id);
    const pick = rnd();
    specs.push({
      id, lane, kind, title: `${LANES[lane]} #${i}`,
      card: {
        lines: [`${KIND_LABEL[kind]} · 证据 ${i}`, `置信度 ${(0.6 + rnd() * 0.4).toFixed(2)}`],
        ...(pick < 0.3 ? { spark: series(20) } : pick < 0.55 ? { wave: series(24, 0.4) } : pick < 0.7 ? { quote: "这一句的出处在第二段访谈里。" } : {}),
        ...(lane === 0 && rnd() < 0.5 ? { thumb: kind === "mv" || kind === "pv" ? ("frame" as const) : ("doc" as const) } : {}),
        ...(rnd() < 0.2 ? { link: { href: `https://example.com/e/${i}`, label: `example.com/e/${i}` } } : {}),
      },
    });
  }
  const graph = build(specs);
  const seen = new Set<string>();
  const edges: BlueprintEdge[] = [];
  for (let tries = 0; edges.length < m && tries < m * 20; tries++) {
    const a = Math.floor(rnd() * 4);
    const b = Math.min(4, a + 1 + (rnd() < 0.12 ? 1 : 0));
    // neighbours are local-ish (like real provenance): pick near the same relative position
    const from = lanes[a]![Math.floor(rnd() * lanes[a]!.length)]!;
    const rel = lanes[a]!.indexOf(from) / lanes[a]!.length;
    const j = Math.min(lanes[b]!.length - 1, Math.max(0, Math.round((rel + (rnd() - 0.5) * 0.12) * lanes[b]!.length)));
    const to = lanes[b]![j]!;
    if (seen.has(`${from}>${to}`)) continue;
    seen.add(`${from}>${to}`);
    edges.push({ id: `w${edges.length}`, from: { node: from, pin: "out" }, to: { node: to, pin: "in" } });
  }
  // 400-600 cards per lane: wrap each lane into a grid of at most 40 rows instead of one tall strip
  return layoutBoard({ ...graph, edges }, { wrap: 40, gap: 220 });
}
