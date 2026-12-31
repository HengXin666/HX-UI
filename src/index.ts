/**
 * @hx/ui 2 公共入口.
 * components/ui (shadcn 基础件, 按文件引: "@hx/ui/ui/button"), motion, effects, data, hooks, interactions.
 * Data 命名空间只含 2D 图表 + 表格; 3D 图表单独从 "@hx/ui/data/3d" 引 (需要 three), 让根入口不依赖 three.
 * 蓝图是拓展包, 不从这里导出: 逻辑 "@hx/ui/blueprint", 编辑器 "@hx/ui/blueprint/ui", 样式 "@hx/ui/blueprint.css" (见 README).
 */
export { cn } from "./lib/utils";
export { ThemeProvider, useTheme, themeScript, THEME_STORAGE_KEY } from "./hooks/theme";
export type { ThemeMode, ThemeAccent, ThemeSkin } from "./hooks/theme";
export { SEED_KEYS, SEED_VARS, SEED_DEFAULTS, seedsFrom3, deriveSeedTokens, seedChartColors, seedVars, themeContrast } from "./hooks/seed-theme";
export type { SeedKey, SeedMode, SeedInput, ThemeSeeds } from "./hooks/seed-theme";
export * as Motion from "./motion";
export * as Effects from "./effects";
export { Glow } from "./effects/glow";
export type { GlowProps, GlowLook, GlowTrigger } from "./effects/glow";
export { Spectrum } from "./effects/spectrum";
export type { SpectrumProps } from "./effects/spectrum";
export { SPECTRUM_PALETTES } from "./effects/spectrum-palette";
export { DistortionTransition } from "./effects/distortion-transition";
export type { DistortionTransitionProps, DistortionState } from "./effects/distortion-transition";
export type { DistortSweep } from "./effects/spectrum-distort";
export type { SpectrumMode, SpectrumShape, SpectrumTrigger, SpectrumPalette, SpectrumPaletteName } from "./effects/spectrum-palette";
export { HxProvider, useHxEffects, WorkingText } from "./effects/working";
export type { HxProviderProps, HxEffects, WorkingEffectProps, WorkingTextProps } from "./effects/working";
export * as Data from "./data/base";
export * from "./interactions";
export { SplitText } from "./text/split-text";
export type { SplitTextProps, SplitEffect, SplitFrom, SplitEase, SplitHover } from "./text/split-text";
export { NumberRoll } from "./text/number-roll";
export type { NumberRollProps } from "./text/number-roll";
export { DecryptedText } from "./text/decrypted-text";
export type { DecryptedTextProps, DecryptedTextHandle, DecryptChar, DecryptEffect, DecryptTrigger, DecryptDirection } from "./text/decrypted-text";
export { Aurora } from "./backgrounds/aurora";
export type { AuroraProps } from "./backgrounds/aurora";
export { Particles } from "./backgrounds/particles";
export type { ParticlesProps, ParticlesHandle, ParticleShape } from "./backgrounds/particles";
export { PixelField } from "./effects/pixel-field";
export type { PixelFieldProps, PixelFieldHandle } from "./effects/pixel-field";
export { PIXEL_PALETTE, PIXEL_DURATION } from "./effects/pixel-field-engine";
export type { PixelMode, PixelWaveMode, PixelNoiseMode, PixelGlyphMode, PixelTrigger, PixelDither, PixelColorBy, PixelMask } from "./effects/pixel-field-engine";
export { glyphFromRows, SUN_GLYPH, MOON_GLYPH, CHECK_GLYPH } from "./effects/pixel-glyphs";
export type { PixelGlyph, PixelCell } from "./effects/pixel-glyphs";
export { ClickSpark } from "./effects/click-spark";
export type { ClickSparkProps, ClickSparkHandle, SparkShape, SparkEasing } from "./effects/click-spark";
export { ScrollStack, ScrollStackItem } from "./scroll/scroll-stack";
export type { ScrollStackProps, ScrollStackItemProps } from "./scroll/scroll-stack";
export { ScrollReveal } from "./scroll/scroll-reveal";
export type { ScrollRevealProps, RevealEffect } from "./scroll/scroll-reveal";
export { Stage, StageScreen } from "./stage/stage";
export type { StageProps, StageScreenProps, StageHandle, StageDevice, StageBackground, StageArrange } from "./stage/stage";
export { SHOTS, MOTIONS, resolveShot, resolveMotion, sampleMotion } from "./stage/shots";
export type { Shot, ShotName, ShotInput, StageMotion, StageKeyframe, MotionName, MotionInput, StageEase } from "./stage/shots";
export { THEME_MATERIALS, SHELL_LOOKS, FONT_SIZE_VAR, shellLookAttrs } from "./hooks/material";
export type { ThemeMaterial, ShellLook } from "./hooks/material";
