/**
 * StatActions 的纯逻辑: 计数格式化. 不碰 DOM, 不带 "use client", 服务端 / 脚本里都能直接用.
 *
 *   formatCount(999)        // "999"
 *   formatCount(9994)       // "9994"
 *   formatCount(9999)       // "1 万"   (满 0.9995 个单位就进位, 免得出现 "9999" 紧挨 "1 万")
 *   formatCount(12345)      // "1.2 万"
 *   formatCount(340000000)  // "3.4 亿"
 *   formatCount(12345, "zh-TW") // "1.2 萬"
 *   formatCount(12345, "en")    // "12.3K" (非中文 locale 交给 Intl 的 compact 写法)
 */

/** 默认 locale */
export const COUNT_LOCALE = "zh-CN"

/** 中文大数单位, 从大到小 */
const ZH_UNITS: Record<"hans" | "hant", [number, string][]> = {
  hans: [[1e8, "亿"], [1e4, "万"]],
  hant: [[1e8, "億"], [1e4, "萬"]],
}

/** 一个单位下的数字: 小于 100 留一位小数 (去掉 .0), 否则取整 */
function unitDigits(v: number): string {
  if (v < 100) {
    const r = Math.round(v * 10) / 10
    // 99.96 -> 100.0: 进到整数档
    return r >= 100 ? String(Math.round(v)) : String(r)
  }
  return String(Math.round(v))
}

function zhScript(locale: string): "hans" | "hant" | null {
  const l = locale.toLowerCase()
  if (!l.startsWith("zh")) return null
  return /hant|-tw|-hk|-mo/.test(l) ? "hant" : "hans"
}

/**
 * 计数显示. 中文 locale (默认 zh-CN): 不到 9995 原样 ("999", "9994"), 之后 "1 万", "1.2 万", "36 万", "3.4 亿";
 * 数字与单位之间一个空格. 满 0.9995 个单位就用这个单位 (9999 -> "1 万", 99950000 -> "1 亿", 99940000 -> "9994 万").
 * 一个单位下小于 100 留一位小数 (去掉 .0), 否则取整.
 * 其他 locale 用 Intl.NumberFormat 的 compact 写法 (最多一位小数). 非有限数返回 "".
 */
export function formatCount(n: number, locale: string = COUNT_LOCALE): string {
  if (!Number.isFinite(n)) return ""
  const sign = n < 0 ? "-" : ""
  const abs = Math.abs(n)
  const script = zhScript(locale)
  if (!script) {
    try {
      return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n)
    } catch {
      return String(Math.round(n))
    }
  }
  for (const [size, unit] of ZH_UNITS[script]) {
    const v = abs / size
    if (Math.round(v * 1000) / 1000 >= 1) return `${sign}${unitDigits(v)} ${unit}`
  }
  return `${sign}${Math.round(abs)}`
}

/** 可访问名: "赞同, 6" / "群里, 14 条"; 没有数字时只有名字 */
export function statLabel(label: string, shown: string | null, unit?: string): string {
  if (shown == null || shown === "") return label
  return `${label}, ${shown}${unit ? ` ${unit}` : ""}`
}
