import type { DocEntry } from "../types";

const D = { trace: "off", readOnly: false, cull: "auto", minimap: false, wires: "all", overview: false };
const DEMO = { ...D, scale: "board", trace: "both", readOnly: true, wires: "chain", overview: true };

export const blueprintBoard: DocEntry = {
  slug: "blueprint-board",
  name: "Blueprint",
  en: "Evidence Board",
  title: "蓝图证据板",
  section: "ui",
  group: "编辑器",
  description: "把蓝图画布当作只读为主的「侦探板」：每个节点是一张证据卡（标题、几行字、缩略图、迷你波形或折线、引文、链接），按出处种类着色，按固定泳道从左到右排开（来源 → 研究与证据 → 歌曲数据 → 逐句蓝图 → 成品）。点一张卡，它的整条上游和下游链高亮，其余变暗；邻接表按图缓存，追溯只走链上的节点，高亮只改 data 属性，不重渲染 React。视口外的卡片和连线不参与布局与绘制，平移缩放照旧直接改变换；缩放手势中只改变换，网格、细节层级和随缩放的字号等停手 120ms 后才写。连线可以只画追溯链，没选中时按泳道汇总成几条带条数的粗线；缩小时卡片换成大字概览（标题 + 一行要点 + 出处色条）。2,000 张卡 / 3,000 条线的压力图可以在演示里切换并测速。",
  file: "src/blueprint/ui/node-card.tsx",
  importFrom: "@/blueprint/ui",
  demo: () => import("./blueprint-board.demo"),
  source: () => import("./blueprint-board.demo.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 640,
  remountOnChange: false,
  defaults: DEMO,
  componentDefaults: D,
  demoOnly: ["scale"],
  presets: [
    { label: "卡拉 OK 出处板", values: { ...DEMO } },
    { label: "只看上游", values: { ...DEMO, trace: "up" } },
    { label: "2,000 张卡", values: { ...DEMO, scale: "stress", minimap: true } },
  ],
  controls: [
    { type: "select", key: "scale", label: "数据", options: [{ value: "board", label: "卡拉 OK 出处板（约 40 张）" }, { value: "stress", label: "压力图（2,000 张 / 3,000 条）" }] },
    { type: "select", key: "trace", label: "追溯", options: [{ value: "both", label: "上下游" }, { value: "up", label: "只看上游" }, { value: "down", label: "只看下游" }, { value: "off", label: "关" }] },
    { type: "select", key: "cull", label: "视口裁剪", options: [{ value: "auto", label: "自动（200 张起）" }, { value: "on", label: "开" }, { value: "off", label: "关" }] },
    { type: "select", key: "wires", label: "连线", options: [{ value: "chain", label: "只画链 + 泳道汇总" }, { value: "all", label: "全部" }] },
    { type: "toggle", key: "overview", label: "缩小时大字概览" },
    { type: "toggle", key: "readOnly", label: "只读" },
    { type: "toggle", key: "minimap", label: "缩略图" },
  ],
  usage: (v) => `import { Blueprint, NodeCard, useBlueprint } from "@/blueprint/ui";
import { applyLayout, createRegistry, defineTypes, laneLayout, type BlueprintNode } from "@/blueprint";

// 1. 卡片类型: 每种 (泳道, 出处) 一种节点, accent 决定着色 (--hx-bp-accent-<名>), bodyHeight 给卡片内容留高度
const types = defineTypes({ evidence: { color: "bp-any" } });
const LANES = ["来源", "研究与证据", "歌曲数据", "逐句蓝图", "成品"];
const KINDS = ["web", "audio", "mv", "pv", "manual", "derived", "ai"];
const registry = createRegistry(types, LANES.flatMap((lane, l) => KINDS.map((k) => types.defineNode({
  id: \`ev.\${l}.\${k}\`, title: lane, accent: k, width: 240, bodyHeight: 96,
  inputs: l > 0 ? [{ id: "in", type: "evidence", multi: true, default: null }] : [],
  outputs: l < 4 ? [{ id: "out", type: "evidence", multi: true }] : [],
}))));

// 2. 泳道布局: 节点留在宿主指定的泳道里, 泳道内用重心法排序减少交叉, 结果确定
const lane = (n: BlueprintNode) => Number(n.type.split(".")[1]);
const { positions, lanes } = laneLayout(graph, registry, { key: lane, count: 5, gap: 150 });
const laid = applyLayout(graph, positions); // lanes[i].x / w / h 可以画泳道底板 (示例用注释框)

// 3. 卡片内容: 数据留在宿主, 按节点 id 取; 函数放模块级 (或 useCallback), 卡片按节点对象缓存
const renderCard = (node: BlueprintNode) => {
  const c = cards.get(node.id);
  return c ? <NodeCard lines={c.lines} image={c.thumbUrl} wave={c.wave} spark={c.spark} quote={c.quote} link={c.link} /> : null;
};

// 4. 缩小时概览卡的那一行 (可选), 同样放模块级
const summary = (node: BlueprintNode) => cards.get(node.id)?.lines?.[0];

export function EvidenceBoard() {
  const bp = useBlueprint({ registry, initial: laid, renderNodeBody: renderCard });
  // 代码里追溯: bp.setTrace("up", ["some-node"]); 关掉: bp.setTrace("off")
  return (
    <Blueprint
      editor={bp}${v.readOnly ? "\n      readOnly                 // 拖卡片或空白处平移, 点卡片追溯, 点空白取消" : ""}
      trace="${v.trace}"               // 选中卡片的上游 / 下游整条链高亮
      ${v.cull === "auto" ? `cull="auto"                // 200 个节点起只画视口附近` : `cull={${v.cull === "on"}}`}${v.wires === "chain" ? `
      wires="chain"              // 只画追溯链上的线, 其余 display: none
      wireBundle={lane}          // 没选中时: 每对泳道之间一条汇总线 + 条数` : ""}${v.overview ? `
      nodeSummary={summary}      // 缩小时: 标题 + 这一行大字, 出处色条` : ""}${v.minimap ? "\n      minimap" : ""}
      className="h-[640px]"
    />
  );
}`,
  props: [
    { name: "renderNodeBody", type: "(node: BlueprintNode) => ReactNode", description: "每个节点卡片的内容，画在节点定义 bodyHeight 留出的区域（引脚和参数下方）。按节点对象缓存：图是不可变的，只有变了的节点重跑；选中、追溯、平移、缩放都不会。缩放低于 lodThreshold 时整块隐藏，标了 data-bp-keep 的元素保留；带 data-nodrag 的元素（链接、按钮）保留自己的点击。也可以写在 useBlueprint({ renderNodeBody }) 里。传稳定的函数引用。" },
    { name: "NodeDef.bodyHeight / NodeDef.accent", type: "number / string", description: "defineNode 的两个字段。bodyHeight 计入 nodeSize，所以布局、适配视图、连线端点都对得上；accent 给卡片着色：读 var(--hx-bp-accent-<名>)，没有就退回 --hx-bp-accent。" },
    { name: "trace", type: "\"off\" | \"up\" | \"down\" | \"both\"", default: "\"off\"", description: "追溯：选中节点（或 setTrace 给的根）的上游、下游或两者整条链保留，其余节点和连线变暗。只改 data-chain / data-trace 属性，CSS 负责样式，不重渲染 React；邻接表按图缓存，代价跟链长成正比。上游链的连线和描边用 --hx-bp-trace-up，下游用 --hx-bp-trace-down。" },
    { name: "editor.setTrace(mode, roots?) / editor.lineage / editor.onTrace", type: "方法", description: "命令式追溯。roots 不给就跟随选中；lineage 是当前链（nodes: id → root | up | down | both，edges: id → up | down），按图、模式、根缓存。traceLineage(graph, roots, dir) 和 graphAdjacency(graph) 是同一套逻辑的纯函数，在 @/blueprint。" },
    { name: "cull / cullMargin", type: "boolean | \"auto\" / number", default: "\"auto\" / 0.5", description: "视口裁剪：视口外（外加每边 cullMargin 个屏幕）的节点和连线标 data-cull，不参与布局和绘制。平移缩放仍然只改变换，只在视口离开上次算好的范围时重算一遍矩形，只改可见性翻转的元素。auto 在 200 个节点起打开。" },
    { name: "wires / wireBundle", type: "\"all\" | \"chain\" / (node: BlueprintNode) => string | undefined", default: "\"all\"", description: "chain：只画追溯链上的连线，链外的连线 display: none（不是变透明，不参与绘制）。没有选中时，wireBundle 给每个节点一个分组键（例如泳道），同一对分组之间的连线合成一条汇总线，粗细随条数增加，条数标在两组之间的空隙里（不压卡片）；不给 wireBundle 就什么线都不画。chain 模式下连线和汇总线画在注释框（泳道底板）后面：稀疏的连线层压在注释框和卡片之间时，浏览器会把卡片拆成几十个合成层，平移变慢。组内连线和返回 undefined 的节点不计入。汇总线颜色 --hx-bp-bundle。wireBundles(graph, registry, key) 是同一套逻辑的纯函数。" },
    { name: "nodeSummary", type: "(node: BlueprintNode) => ReactNode", description: "缩小到 lodThreshold 以下时，每张卡换成概览：标题（最多两行）和这一行要点，大字，左边是 accent 色条；字号按停手后的缩放换算成固定的屏幕大小（--hx-bp-ov-title / --hx-bp-ov-line），小到方块级别时只留标题。按节点对象缓存，传稳定的函数引用；返回 undefined 只显示标题。" },
    { name: "缩放手势", type: "行为", description: "缩放时只改画布变换（合成器完成，不重绘卡片），网格按自身变换缩放；细节层级 data-lod、--bp-z（栏标题、概览字号、汇总条数）、网格格距在停手 120ms 后写一次。手势中根元素带 data-zooming。" },
    { name: "readOnly（看板交互）", type: "boolean", default: "false", description: "只读时：点卡片选中（并追溯），拖卡片或空白处平移视图，点空白取消选中，Shift / Ctrl 点击多选。编辑时的行为不变。" },
    { name: "laneLayout(graph, registry, { key, count?, gap?, width?, columnGap?, nodeGap?, iterations? })", type: "@/blueprint", description: "泳道布局：key(node) 给出泳道下标，节点只在自己的泳道里；泳道内部的连线按最长路径分出子列；然后在所有列上交替方向做重心法排序，保留交叉最少的顺序；最后在不改顺序、不重叠的前提下往邻居中心拉。按节点 id 打破平局，结果确定。返回 positions、lanes（每条泳道的 x / w / y / h，可画泳道底板）、crossings。autoLayout(graph, registry, { lanes }) 等价。" },
    { name: "<NodeCard>", type: "lines / image / thumb / wave / spark / quote / link / meta", description: "现成的证据卡内容：几行字（第一行是正文色）、缩略图（url 懒加载，或任意内容）、迷你波形（0..1 振幅）或折线、两行引文、链接（新标签页打开）、右下角小字。无状态、无 hook，图表各是一条 svg path，颜色取卡片 accent。" },
  ],
  biz: {
    consumers: ["HengXin666/HXLoLi-Music"],
    why: "HXLoLi-Music 的卡拉 OK 工作室 (scripts/studio/web) 要一张只读为主的出处网络「侦探板」: 目标 2,000 张证据卡, 5 条固定泳道, 点卡追溯整条上下游。现有蓝图节点体只有引脚和参数, 没有追溯高亮, autoLayout 不能固定泳道, 所有节点都在 DOM 里只做 LOD 不做裁剪; 用其它组件拼不出 UE5 蓝图的观感和交互。",
    issue: 190,
    promote: "第二个仓库用到, 或 accent 名不再带出处语义 (只剩通用的 --hx-bp-accent-<名>) 时晋升为通用, 删掉 biz 字段即可",
    themeVars: [
      { name: "--hx-bp-accent", default: "var(--muted-foreground)", description: "卡片 accent 的兜底色: 节点定义写了 accent 但没有对应的 --hx-bp-accent-<名> 时使用" },
      { name: "--hx-bp-accent-web", default: "var(--info)", description: "出处: 网页" },
      { name: "--hx-bp-accent-audio", default: "var(--chart-2)", description: "出处: 音频" },
      { name: "--hx-bp-accent-mv", default: "var(--chart-4)", description: "出处: MV" },
      { name: "--hx-bp-accent-pv", default: "var(--chart-3)", description: "出处: PV" },
      { name: "--hx-bp-accent-manual", default: "var(--success)", description: "出处: 人工" },
      { name: "--hx-bp-accent-derived", default: "var(--muted-foreground)", description: "出处: 派生 (由别的证据计算得到)" },
      { name: "--hx-bp-accent-ai", default: "var(--brand)", description: "出处: AI" },
      { name: "--hx-bp-accent-*", default: "var(--hx-bp-accent)", description: "任意 accent 名: 宿主自己声明 --hx-bp-accent-<名> 即可新增一类着色" },
      { name: "--hx-bp-card-head-mix", default: "16%", description: "卡片标题栏里 accent 的混合比例 (暗色 24%)" },
      { name: "--hx-bp-trace-up", default: "var(--chart-3)", description: "追溯时上游链的连线和描边" },
      { name: "--hx-bp-trace-down", default: "var(--info)", description: "追溯时下游链的连线和描边" },
      { name: "--hx-bp-trace-dim", default: "0.16", description: "追溯时链外节点的不透明度 (暗色 0.2)" },
      { name: "--hx-bp-trace-dim-wire", default: "0.07", description: "追溯时链外连线的不透明度 (暗色 0.09)" },
      { name: "--hx-bp-bundle", default: "color-mix(in oklab, var(--muted-foreground) 55%, transparent)", description: "wires=\"chain\" 时没选中卡片画的泳道汇总线" },
      { name: "--hx-bp-ov-title", default: "13px", description: "缩小时概览卡标题的屏幕字号" },
      { name: "--hx-bp-ov-line", default: "11px", description: "缩小时概览卡要点行的屏幕字号" },
      { name: "--hx-bp-ov-mix", default: "12%", description: "概览卡底色里 accent 的混合比例" },
    ],
  },
};
