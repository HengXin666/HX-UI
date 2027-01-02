/**
 * 弹簧令牌: 各端共用的一份弹簧手感, 导出到 dist/tokens.json 的 motion.spring.
 * response: 无阻尼周期 (秒) = 2π·√(m/k); dampingRatio: ζ = c / (2·√(k·m)), 1 为临界阻尼, 越小越弹.
 * 各端自己换算: motion/react 用下面的 springOf, Compose 是 spring(dampingRatio, stiffness = (2π / response)²).
 * 纯常量, 不带 "use client" (export-tokens.ts 在 Node 里直接读).
 */
export type SpringToken = { readonly response: number; readonly dampingRatio: number };

export const SPRING_TOKENS = {
  /** 按压 / 小控件: 快, 几乎不过冲 */
  snappy: { response: 0.2464, dampingRatio: 0.8335 },
  /** 默认: 入场 / 布局变化 */
  smooth: { response: 0.3897, dampingRatio: 0.9303 },
  /** 有弹性: 徽标 / 数字 / 强调 */
  bouncy: { response: 0.3628, dampingRatio: 0.4619 },
  /** 大面积, 慢: 材质渐入, 图表首次描线 */
  gentle: { response: 0.6, dampingRatio: 1 },
} as const satisfies Record<string, SpringToken>;

export type SpringName = keyof typeof SPRING_TOKENS;

/**
 * motion/react 的弹簧参数由令牌换算: stiffness = (2π / response)²·m, damping = 4π·ζ·m / response, 取整.
 * 令牌保留 4 位小数, 取整后正好回到 2.33.0 以前手写的数, 画面不变 (scripts/ui-check.ts 核对). Node 脚本直接跑本文件, 所以放这里不放 presets.ts.
 */
export function springOf(t: SpringToken, mass = 1) {
  const w = (2 * Math.PI) / t.response;
  return { type: "spring", stiffness: Math.round(w * w * mass), damping: Math.round(2 * t.dampingRatio * w * mass), mass } as const;
}
