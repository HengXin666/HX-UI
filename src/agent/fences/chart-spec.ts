/**
 * ```chart 围栏的 JSON 规则 (纯函数, 服务端安全): 渲染端和服务端校验 Agent 产出用同一份.
 *
 *   import { parseChartFence } from "@hx/ui/agent/chart";
 *   const r = parseChartFence(code);            // 字符串或已解析的对象
 *   if (!r.ok) console.warn(r.error);           // 一行中文说明, 带字段路径
 *
 * 只有三种 type: area (面积趋势), bar (柱状对比), gauge (仪表盘). 颜色只走图表令牌 --chart-*,
 * JSON 里的 color 等字段一律不收 (解析结果里没有).
 */

/** 一条系列: key 是 data 每行里的字段名, label 是图例 / 提示里的名字 (默认同 key) */
export interface ChartSeries {
  key: string;
  label?: string;
}

/** data 的一行: x 字段 (文字或数字) + 各系列数值 (null 表示缺口) */
export type ChartRow = Record<string, string | number | null>;

interface ChartSpecBase {
  /** 图的题注 (figcaption) */
  title?: string;
  /** 数值单位, 进轴刻度与提示, 例如 "元", "%", "GB" */
  unit?: string;
}

export interface AreaChartSpec extends ChartSpecBase {
  type: "area";
  /** x 轴字段名 */
  x: string;
  series: ChartSeries[];
  data: ChartRow[];
  stacked?: boolean;
}

export interface BarChartSpec extends ChartSpecBase {
  type: "bar";
  x: string;
  series: ChartSeries[];
  data: ChartRow[];
  stacked?: boolean;
  /** 横向柱 (类目多, 名字长时) */
  horizontal?: boolean;
}

export interface GaugeChartSpec extends ChartSpecBase {
  type: "gauge";
  value: number;
  /** 默认 100 */
  max?: number;
  /** 默认 0 */
  min?: number;
  /** 表盘中心数字下面的一行说明 */
  label?: string;
}

export type ChartSpec = AreaChartSpec | BarChartSpec | GaugeChartSpec;
export type ChartType = ChartSpec["type"];

export type ChartParseResult = { ok: true; spec: ChartSpec } | { ok: false; error: string };

export const CHART_TYPES: readonly ChartType[] = ["area", "bar", "gauge"];
/** data 行数上限: 再多就该在服务端先聚合 */
export const CHART_MAX_ROWS = 2000;
/** 系列数上限: 图表令牌只有 --chart-1..5 */
export const CHART_MAX_SERIES = 5;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

class SpecError extends Error {}
function fail(msg: string): never {
  throw new SpecError(msg);
}

function optString(o: Obj, key: string, path = key): string | undefined {
  const v = o[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "string") fail(`${path} 要是字符串`);
  return (v as string).trim() || undefined;
}

function optBool(o: Obj, key: string): boolean | undefined {
  const v = o[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "boolean") fail(`${key} 要是 true 或 false`);
  return v as boolean;
}

function parseSeries(v: unknown): ChartSeries[] {
  if (!Array.isArray(v) || v.length === 0) fail("series 要是非空数组, 例如 [{\"key\": \"p\", \"label\": \"到手价\"}]");
  const list = v as unknown[];
  if (list.length > CHART_MAX_SERIES) fail(`series 最多 ${CHART_MAX_SERIES} 条 (现在 ${list.length} 条)`);
  const seen = new Set<string>();
  return list.map((s, i) => {
    if (!isObj(s)) fail(`series[${i}] 要是对象 {"key", "label"}`);
    const o = s as Obj;
    if (!nonEmpty(o.key)) fail(`series[${i}].key 要是非空字符串`);
    const key = (o.key as string).trim();
    if (seen.has(key)) fail(`series[${i}].key "${key}" 重复`);
    seen.add(key);
    const label = optString(o, "label", `series[${i}].label`);
    return label ? { key, label } : { key };
  });
}

function parseRows(v: unknown, x: string, series: ChartSeries[]): ChartRow[] {
  if (!Array.isArray(v) || v.length === 0) fail("data 要是非空数组");
  const rows = v as unknown[];
  if (rows.length > CHART_MAX_ROWS) fail(`data 最多 ${CHART_MAX_ROWS} 行 (现在 ${rows.length} 行)`);
  return rows.map((r, i) => {
    if (!isObj(r)) fail(`data[${i}] 要是对象`);
    const o = r as Obj;
    const xv = o[x];
    if (!(nonEmpty(xv) || isNum(xv))) fail(`data[${i}].${x} (x 轴) 要是文字或数字`);
    const row: ChartRow = { [x]: xv as string | number };
    for (const s of series) {
      const val = o[s.key];
      if (val === undefined || val === null) row[s.key] = null;
      else if (isNum(val)) row[s.key] = val;
      else fail(`data[${i}].${s.key} 要是数字 (或 null 表示缺口)`);
    }
    return row;
  });
}

function parseSpec(raw: unknown): ChartSpec {
  if (!isObj(raw)) fail("chart 围栏要是一个 JSON 对象");
  const o = raw as Obj;
  const type = o.type as ChartType;
  if (typeof o.type !== "string" || !(CHART_TYPES as readonly string[]).includes(o.type)) fail(`type 要是 ${CHART_TYPES.map((t) => `"${t}"`).join(" / ")}${o.type === undefined ? " (缺 type)" : `, 不认 ${JSON.stringify(o.type)}`}`);
  const title = optString(o, "title");
  const unit = optString(o, "unit");
  const base = { ...(title ? { title } : {}), ...(unit ? { unit } : {}) };
  if (type === "gauge") {
    if (!isNum(o.value)) fail("gauge 的 value 要是数字");
    if (o.max !== undefined && !isNum(o.max)) fail("gauge 的 max 要是数字");
    if (o.min !== undefined && !isNum(o.min)) fail("gauge 的 min 要是数字");
    const min = (o.min as number | undefined) ?? 0;
    const max = (o.max as number | undefined) ?? 100;
    if (!(max > min)) fail(`gauge 的 max (${max}) 要大于 min (${min})`);
    const label = optString(o, "label");
    return { type, ...base, value: o.value as number, ...(o.min !== undefined ? { min } : {}), ...(o.max !== undefined ? { max } : {}), ...(label ? { label } : {}) };
  }
  if (!nonEmpty(o.x)) fail(`${type} 要有 x (x 轴字段名, 例如 "d")`);
  const x = (o.x as string).trim();
  const series = parseSeries(o.series);
  if (series.some((s) => s.key === x)) fail(`series 的 key 不能和 x ("${x}") 相同`);
  const data = parseRows(o.data, x, series);
  const stacked = optBool(o, "stacked");
  if (type === "area") return { type, ...base, x, series, data, ...(stacked !== undefined ? { stacked } : {}) };
  const horizontal = optBool(o, "horizontal");
  return { type, ...base, x, series, data, ...(stacked !== undefined ? { stacked } : {}), ...(horizontal !== undefined ? { horizontal } : {}) };
}

/**
 * 校验 ```chart 围栏的内容. 字符串先按 JSON 解析; 永不抛错, 失败时 error 是一行中文说明.
 * 结果里只有本规则认识的字段 (颜色等其它字段被丢掉).
 */
export function parseChartFence(input: unknown): ChartParseResult {
  let raw = input;
  if (typeof input === "string") {
    if (!input.trim()) return { ok: false, error: "chart 围栏是空的" };
    try {
      raw = JSON.parse(input);
    } catch (e) {
      const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
      return { ok: false, error: `JSON 解析失败: ${msg}` };
    }
  }
  try {
    return { ok: true, spec: parseSpec(raw) };
  } catch (e) {
    if (e instanceof SpecError) return { ok: false, error: e.message };
    return { ok: false, error: `chart 围栏无法解析: ${e instanceof Error ? e.message : String(e)}` };
  }
}

/** 流式时从半截 JSON 里猜 type 和 title, 给占位用 (不校验) */
export function sniffChartFence(partial: string): { type?: ChartType; title?: string } {
  const type = /"type"\s*:\s*"(area|bar|gauge)"/.exec(partial)?.[1] as ChartType | undefined;
  const title = /"title"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(partial)?.[1];
  let t: string | undefined;
  if (title !== undefined) {
    try {
      t = JSON.parse(`"${title}"`);
    } catch {
      t = title;
    }
  }
  return { ...(type ? { type } : {}), ...(t ? { title: t } : {}) };
}

/** 数值 + 单位: "%" / "‰" 等符号紧贴, 文字单位也紧贴 (中文习惯 "1069元") */
export function withUnit(text: string, unit?: string): string {
  return unit ? `${text}${unit}` : text;
}
