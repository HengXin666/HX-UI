/**
 * "@hx/ui/theme" 入口. 桶文件, 不写 "use client":
 * ThemeProvider / useTheme 来自客户端模块, themeScript / THEME_STORAGE_KEY 来自服务端安全模块,
 * 所以 Next.js 的 layout (服务端组件) 既能渲染 <ThemeProvider>, 也能把 themeScript 内联进 <head>.
 */
export { ThemeProvider, useTheme } from "./use-theme";
export {
  SEED_KEYS, SEED_VARS, SEED_CONTRAST_VAR, SEED_DEFAULTS, SEED_DEFAULT_INPUT, SEED_DEFAULT_CONTRAST,
  seedsFrom3, deriveSeedTokens, seedVars, themeContrast, contrastRatio, mixOklab, onAccent, seedModeOf, isSeedColor,
  seedChartColors, SEED_CHART_PALETTE, SEED_CHART_CHROMA_MIN, SEED_CHART_HUE_GAP, SEED_CHART_LIFT, SEED_CHART_MIN_CONTRAST,
} from "./seed-theme";
export type { SeedKey, SeedMode, SeedInput, ThemeSeeds, SeedContrastCheck } from "./seed-theme";
export { themeScript, THEME_STORAGE_KEY, THEME_ACCENTS, THEME_SKINS } from "./theme-script";
export type { ThemeMode, ThemeAccent, ThemeSkin } from "./theme-script";
export { THEME_MATERIALS, SHELL_LOOKS, FONT_SIZE_VAR, FONT_SIZES, shellLookAttrs } from "./material";
export type { ThemeMaterial, ShellLook, ShellLookSpec } from "./material";
