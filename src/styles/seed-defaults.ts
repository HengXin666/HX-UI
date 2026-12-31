/**
 * seed 皮肤的默认三色 (底, 前景, 强调色) 与图表色板. 唯一写死色值的地方, 放在 src/styles 下和 theme.css 同属令牌文件.
 * 深色是默认 (深色优先): 取 HX-AIOA v4 外观原型的 "默认" 预设; 浅色是配套的一对.
 * 14 个 seed 由 seedsFrom3 从这里推出来, seed.css 里写的默认 seed 必须和推导结果一致 (scripts/seed-check.ts 核对).
 */
export const SEED_DEFAULT_INPUT = {
  dark: { bg: "#17181a", fg: "#e6e6e3", accent: "#5ed3c3" },
  light: { bg: "#fafaf9", fg: "#1c1d1f", accent: "#0b7d70" },
} as const;

/** 默认对比度, 0 柔和, 1 清晰; 和 v4 原型一致 */
export const SEED_DEFAULT_CONTRAST = 0.5;

/**
 * 图表的分类色板 (OKLCH 色相 h, 色度 c, 两个模式的亮度): 和 default / quiet / multica 皮肤同一组色相
 * (靛 275, 青 190, 琥珀 75, 品红 330, 绿 150). 深色一档就是 theme.css 的暗色值 (靛 = 暗色 --brand); 浅色一档压暗, 在浅底上过 3:1.
 * seed.css 的 --chart-1..5 写的是同一组数 (scripts/seed-check.ts 核对), 推导见 seedChartColors (src/hooks/seed-theme.ts).
 */
export const SEED_CHART_PALETTE: readonly { readonly h: number; readonly c: number; readonly dark: number; readonly light: number }[] = [
  { h: 275, c: 0.19, dark: 0.68, light: 0.56 },
  { h: 190, c: 0.14, dark: 0.7, light: 0.56 },
  { h: 75, c: 0.15, dark: 0.75, light: 0.6 },
  { h: 330, c: 0.2, dark: 0.65, light: 0.56 },
  { h: 150, c: 0.12, dark: 0.6, light: 0.54 },
];
