/**
 * seed 皮肤的默认三色 (底, 前景, 强调色). 唯一写死色值的地方, 放在 src/styles 下和 theme.css 同属令牌文件.
 * 深色是默认 (深色优先): 取 HX-AIOA v4 外观原型的 "默认" 预设; 浅色是配套的一对.
 * 14 个 seed 由 seedsFrom3 从这里推出来, seed.css 里写的默认 seed 必须和推导结果一致 (scripts/seed-check.ts 核对).
 */
export const SEED_DEFAULT_INPUT = {
  dark: { bg: "#17181a", fg: "#e6e6e3", accent: "#5ed3c3" },
  light: { bg: "#fafaf9", fg: "#1c1d1f", accent: "#0b7d70" },
} as const;

/** 默认对比度, 0 柔和, 1 清晰; 和 v4 原型一致 */
export const SEED_DEFAULT_CONTRAST = 0.5;
