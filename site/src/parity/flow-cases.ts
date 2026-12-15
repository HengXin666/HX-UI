/** Cases shared by the parity fixture (flow-rows.tsx) and its runner (scripts/parity-flow-rows.ts); shot paths are relative to the DSH baseline folder */
import type { GlyphName } from "./flow-rows";

export interface FlowRowSpec {
  icon: GlyphName;
  title: string;
  summary?: string;
  group?: boolean;
  open?: boolean;
  expandable?: boolean;
  children?: FlowRowSpec[];
}

export interface FlowCase {
  id: string;
  shot: string;
  theme: "light" | "dark";
  viewport: number;
  /** Subject width in CSS px, the DSH element's measured width */
  width: number;
  rows: FlowRowSpec[];
  /** Pointer rests on the first row */
  hover?: boolean;
  /** Subject x inside the shot: 6 plus the fraction of a pixel the DSH element sat at, found with HX_PARITY_PROBE=1 */
  left?: number;
  /** Compare only this top-left region of the shot */
  crop?: { width: number; height: number };
}

const THINK_1 = "用户要我检查 src 下三个模块和 README, 修掉里面的小问题。先列计划, 然后用 Promise.all 一次读完四个文件, 同时跑两个慢一点的命令统计行数和导出符号, 这样一步就能拿到全部上下文。";
const CONTEXT: FlowRowSpec = { icon: "context", title: "上下文注入", summary: "runtime-context" };
const THINK: FlowRowSpec = { icon: "think", title: "思考", summary: THINK_1 };
const PLAN: FlowRowSpec = { icon: "checklist", title: "计划", summary: "标记计划完成" };
const GROUP_0: FlowRowSpec = {
  icon: "think",
  title: "已完成分析",
  group: true,
  children: [CONTEXT, { ...CONTEXT, summary: "skill-catalog" }, { ...CONTEXT, summary: "time-context" }, THINK],
};

/** DSH column widths: 737.390625 at 1440 (measured), 314 at 390 (shot width minus the 6px pads); at 1440 the column ends on a whole pixel, so it starts 0.390625px left of the pad (probe) */
const WIDE = { viewport: 1440, width: 737.390625, left: 5.609375 };
const NARROW = { viewport: 390, width: 314 };
/** Process groups sit 5px wider than the rows in the DSH column */
const GROUP_WIDE = { viewport: 1440, width: 742.390625, left: 5.609375 };
const GROUP_NARROW = { viewport: 390, width: 319 };

const both = (id: string, shot: string, extra: Omit<FlowCase, "id" | "shot" | "theme" | "viewport" | "width">, sizes: { viewport: number; width: number; left?: number }[] = [WIDE, NARROW]): FlowCase[] =>
  sizes.flatMap((s) =>
    (["light", "dark"] as const).map((theme) => ({ id: `${id}-${theme}-${s.viewport}`, shot: `${theme}-${s.viewport}/${shot}.png`, theme, ...s, ...extra })),
  );

export const FLOW_CASES: FlowCase[] = [
  ...both("collapsed", "context-injection-rows", { rows: [CONTEXT] }),
  ...both("separator-target", "program-call-single", { rows: [PLAN] }),
  ...both("truncated", "reasoning-row", { rows: [THINK] }),
  ...both("group-collapsed", "process-group-0-collapsed", { rows: [GROUP_0] }, [GROUP_WIDE, GROUP_NARROW]),
  ...both("expanded", "process-group-0-expanded", { rows: [{ ...GROUP_0, open: true }] }, [GROUP_WIDE, GROUP_NARROW]),
  ...both("hover", "subagent-call-row", { rows: [{ icon: "checklist", title: "工具调用" }], hover: true, crop: { width: 82, height: 36 } }, [WIDE]),
];
