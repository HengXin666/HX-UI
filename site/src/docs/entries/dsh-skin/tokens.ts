// DSH (DeepSeek Harness 0.3 web) values of the Agent conversation tokens (--hx-agent-*), read by scripts/dsh-skin.ts (writes the dsh:tokens region of src/agent/agent.css, checks it in Chromium) and the DSH docs page
// Only Agent components read these: DSH is the look of the Agent extension, not a site-wide skin, so HX-UI base tokens (--background, --primary, --radius, fonts ...) are never mapped here

/** How a value is compared: computed through a probe property, so `#fff` and `#ffffff` match */
export type DshKind = "color" | "shadow" | "length" | "duration" | "easing" | "font" | "filter";

export interface DshToken {
  /** Agent custom property (--hx-agent-*) that takes the DSH value */
  hx: `--${string}`;
  /** DSH custom property the value comes from; text without the leading `--` cites a DSH source file for values DSH keeps outside custom properties */
  dsh: string;
  kind: DshKind;
  /** DSH value in light mode, verbatim */
  light: string;
  /** DSH value in dark mode when it differs from light */
  dark?: string;
}

export const DSH_TOKENS: readonly DshToken[] = [
  // Process ink HX-UI already had
  { hx: "--hx-agent-process", dsh: "--dsw-alias-label-tertiary", kind: "color", light: "#81858c", dark: "#adb2b8" },
  // Agent labels and surfaces
  { hx: "--hx-agent-label-secondary", dsh: "--dsw-alias-label-secondary", kind: "color", light: "#61666b", dark: "#cfd3d6" },
  { hx: "--hx-agent-label-tertiary", dsh: "--dsw-alias-label-tertiary", kind: "color", light: "#81858c", dark: "#adb2b8" },
  { hx: "--hx-agent-label-caption", dsh: "--dsw-alias-label-caption", kind: "color", light: "#adb2b8", dark: "#81858c" },
  { hx: "--hx-agent-label-shimmer", dsh: "--dsw-alias-label-shimmer", kind: "color", light: "color-mix(in srgb, #000 30%, transparent)", dark: "color-mix(in srgb, #fff 45%, transparent)" },
  { hx: "--hx-agent-deep-diving", dsh: "--dsw-alias-label-deep-diving", kind: "color", light: "color-mix(in srgb, #4176e6 70%, #172554)", dark: "color-mix(in srgb, #5686fe 55%, #adb2b8)" },
  { hx: "--hx-agent-deep-diving-shimmer", dsh: "--dsw-alias-label-deep-diving-shimmer", kind: "color", light: "color-mix(in srgb, #4176e6 30%, #172554)", dark: "color-mix(in srgb, #93c5fd 65%, #7aaaff)" },
  { hx: "--hx-agent-link", dsh: "--dsw-alias-link", kind: "color", light: "#4176e6", dark: "#7aaaff" },
  { hx: "--hx-agent-bubble", dsh: "--dsw-specific-bubble", kind: "color", light: "#edf3fe", dark: "#2c2c2e" },
  { hx: "--hx-agent-bubble-highlight", dsh: "--dsw-specific-bubble-highlight", kind: "color", light: "#d3e2ff", dark: "#43454a" },
  { hx: "--hx-agent-output", dsh: "--dsw-alias-bg-module-platform", kind: "color", light: "#f5f6f7", dark: "#353638" },
  { hx: "--hx-agent-code-block", dsh: "--dsw-alias-markdown-code-block", kind: "color", light: "#f9fafb", dark: "#1b1b1c" },
  { hx: "--hx-agent-code-banner", dsh: "--dsw-alias-markdown-code-block-banner", kind: "color", light: "#f9fafb", dark: "#2c2c2e" },
  { hx: "--hx-agent-inline-code", dsh: "--dsw-alias-markdown-inline-code", kind: "color", light: "#fafafa", dark: "#292929" },
  { hx: "--hx-agent-composer", dsh: "--dsw-specific-input-major", kind: "color", light: "#fff", dark: "#2c2c2e" },
  { hx: "--hx-agent-selector", dsh: "--dsw-specific-selector", kind: "color", light: "#f5f6f7", dark: "#353638" },
  { hx: "--hx-agent-turn-trigger", dsh: "--dsw-alias-turn-trigger-bg", kind: "color", light: "#f9fafb", dark: "#ffffff14" },
  { hx: "--hx-agent-turn-trigger-hover", dsh: "--dsw-alias-turn-trigger-bg-hover", kind: "color", light: "#2631480f", dark: "#ffffff24" },
  { hx: "--hx-agent-hover", dsh: "--dsw-alias-interactive-bg-hover", kind: "color", light: "#2631480f", dark: "#ffffff14" },
  { hx: "--hx-agent-active", dsh: "--dsw-alias-interactive-bg-active", kind: "color", light: "#2631481a", dark: "#ffffff24" },
  { hx: "--hx-agent-label-primary", dsh: "--dsw-alias-label-primary", kind: "color", light: "#0f1115", dark: "#f9fafb" },
  { hx: "--hx-agent-canvas", dsh: "--dsw-alias-bg-base", kind: "color", light: "#fff", dark: "#151517" },
  { hx: "--hx-agent-layer", dsh: "--dsw-alias-bg-layer-1", kind: "color", light: "#fff", dark: "#232324" },
  { hx: "--hx-agent-card", dsh: "--dsw-alias-card-fill", kind: "color", light: "#fafafa", dark: "#212123" },
  { hx: "--hx-agent-card-hover", dsh: "--dsw-alias-card-fill-hover", kind: "color", light: "#f5f5f5", dark: "#292929" },
  { hx: "--hx-agent-card-tile", dsh: "--dsw-alias-card-tile-fill", kind: "color", light: "color-mix(in srgb, #fff 50%, transparent)", dark: "color-mix(in srgb, #fff 5%, transparent)" },
  { hx: "--hx-agent-hover-solid", dsh: "--dsw-alias-interactive-bg-hover-solid", kind: "color", light: "#f1f3f5", dark: "#353638" },
  { hx: "--hx-agent-border-faint", dsh: "--dsw-alias-border-l1", kind: "color", light: "#0000000a", dark: "#ffffff0f" },
  { hx: "--hx-agent-border", dsh: "--dsw-alias-border-l2", kind: "color", light: "#0000001a", dark: "#ffffff1f" },
  { hx: "--hx-agent-border-l3", dsh: "--dsw-alias-border-l3", kind: "color", light: "#0000001f", dark: "#ffffff29" },
  { hx: "--hx-agent-border-strong", dsh: "--dsw-alias-border-l4", kind: "color", light: "#00000029", dark: "#fff3" },
  { hx: "--hx-agent-stroke", dsh: "--dsw-elevation-stroke", kind: "shadow", light: "0 0 0 .5px #00000029", dark: "0 0 0 .5px #fff3" },
  { hx: "--hx-agent-stroke-color", dsh: "--dsw-elevation-stroke-color", kind: "color", light: "#00000029", dark: "#fff3" },
  { hx: "--hx-agent-menu", dsh: "--dsw-menu-surface-fill", kind: "color", light: "#fcfdfeb3", dark: "#303136a3" },
  { hx: "--hx-agent-menu-filter", dsh: "--dsw-menu-backdrop-filter", kind: "filter", light: "blur(40px) saturate(150%)" },
  { hx: "--hx-agent-tooltip", dsh: "--dsw-alias-tooltip-bg", kind: "color", light: "#2c2c2e", dark: "#43454a" },
  { hx: "--hx-agent-toast", dsh: "--dsw-alias-toast-bg", kind: "color", light: "#353638", dark: "#43454a" },
  { hx: "--hx-agent-diff-added-bg", dsh: "--dsw-alias-file-diff-added-bg", kind: "color", light: "#e6f4e7", dark: "#1f3124" },
  { hx: "--hx-agent-diff-added-gutter", dsh: "--dsw-alias-file-diff-added-gutter", kind: "color", light: "#edf7ed", dark: "#132016" },
  { hx: "--hx-agent-diff-deleted-bg", dsh: "--dsw-alias-file-diff-deleted-bg", kind: "color", light: "#fce6e2", dark: "#3c1f1b" },
  { hx: "--hx-agent-diff-deleted-gutter", dsh: "--dsw-alias-file-diff-deleted-gutter", kind: "color", light: "#fdece9", dark: "#28130e" },
  { hx: "--hx-agent-chart-messages", dsh: "--dsw-alias-chart-messages", kind: "color", light: "#4d93f8" },
  { hx: "--hx-agent-chart-tools", dsh: "--dsw-alias-chart-tools", kind: "color", light: "#a78bfa" },
  { hx: "--hx-agent-chart-system", dsh: "--dsw-alias-chart-system", kind: "color", light: "#adb2b8" },
  // Agent states
  { hx: "--hx-agent-state-running", dsh: "--dsw-alias-state-business-primary", kind: "color", light: "#4176e6", dark: "#7aaaff" },
  { hx: "--hx-agent-state-done", dsh: "--dsw-alias-state-done-primary", kind: "color", light: "#7c3aed", dark: "#a78bfa" },
  { hx: "--hx-agent-state-idle", dsh: "--dsw-alias-state-idle-primary", kind: "color", light: "#d4d4d4", dark: "#545557" },
  { hx: "--hx-agent-state-success", dsh: "--dsw-alias-state-success-primary", kind: "color", light: "#22c55e" },
  { hx: "--hx-agent-state-warn", dsh: "--dsw-alias-state-warn-label", kind: "color", light: "#dd8629" },
  { hx: "--hx-agent-state-error", dsh: "--dsw-alias-state-error-primary", kind: "color", light: "#ec1313", dark: "#f25a5a" },
  // Code syntax colors
  { hx: "--hx-agent-syntax-comment", dsh: "--shiki-token-comment", kind: "color", light: "#868e96", dark: "#adb5bd" },
  { hx: "--hx-agent-syntax-constant", dsh: "--shiki-token-constant", kind: "color", light: "#1c7ed6", dark: "#4dabf7" },
  { hx: "--hx-agent-syntax-function", dsh: "--shiki-token-function", kind: "color", light: "#6741d9", dark: "#b197fc" },
  { hx: "--hx-agent-syntax-keyword", dsh: "--shiki-token-keyword", kind: "color", light: "#d6336c", dark: "#faa2c1" },
  { hx: "--hx-agent-syntax-link", dsh: "--shiki-token-link", kind: "color", light: "#1971c2", dark: "#74c0fc" },
  { hx: "--hx-agent-syntax-parameter", dsh: "--shiki-token-parameter", kind: "color", light: "#e8590c", dark: "#ffa94d" },
  { hx: "--hx-agent-syntax-punctuation", dsh: "--shiki-token-punctuation", kind: "color", light: "#495057", dark: "#ced4da" },
  { hx: "--hx-agent-syntax-string", dsh: "--shiki-token-string", kind: "color", light: "#2f9e44", dark: "#69db7c" },
  { hx: "--hx-agent-syntax-string-expression", dsh: "--shiki-token-string-expression", kind: "color", light: "#2b8a3e", dark: "#8ce99a" },
  // Type families
  { hx: "--hx-agent-font-code", dsh: "--dsh-font-family-code-default", kind: "font", light: '"SF Mono", "JetBrains Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, Courier, "PingFang SC", "Microsoft YaHei"' },
  // Radii
  { hx: "--hx-agent-radius-xs", dsh: "--dsw-radius-xs", kind: "length", light: "4px" },
  { hx: "--hx-agent-radius-sm", dsh: "--dsw-radius-sm", kind: "length", light: "8px" },
  { hx: "--hx-agent-radius-md", dsh: "--dsw-radius-md", kind: "length", light: "12px" },
  { hx: "--hx-agent-radius-lg", dsh: "--dsw-radius-lg", kind: "length", light: "16px" },
  { hx: "--hx-agent-radius-xl", dsh: "--dsw-radius-xl", kind: "length", light: "20px" },
  { hx: "--hx-agent-radius-panel", dsh: "--dsw-radius-panel", kind: "length", light: "28px" },
  // Type scale
  { hx: "--hx-agent-text", dsh: "--dsw-font-markdown-base-font-size", kind: "length", light: "14px" },
  { hx: "--hx-agent-leading", dsh: "--dsw-font-markdown-base-line-height", kind: "length", light: "calc(24px + calc(14px - 14px))" },
  { hx: "--hx-agent-text-secondary", dsh: "--dsh-content-font-size-secondary", kind: "length", light: "min(calc(14px - 1px), max(13px, calc(14px - 2px)))" },
  { hx: "--hx-agent-flow-text", dsh: "--dsh-content-font-size-secondary", kind: "length", light: "min(calc(14px - 1px), max(13px, calc(14px - 2px)))" },
  { hx: "--hx-agent-flow-leading", dsh: "DisclosureRow.module.css .title line-height", kind: "length", light: "calc(24px + calc(14px - 14px))" },
  { hx: "--hx-agent-header-text", dsh: "ChatGroupSeat.module.css .title font-size", kind: "length", light: "14px" },
  { hx: "--hx-agent-header-leading", dsh: "ChatGroupSeat.module.css .title line-height", kind: "length", light: "calc(24px + calc(14px - 14px))" },
  { hx: "--hx-agent-small-text", dsh: "--dsw-font-markdown-small-font-size", kind: "length", light: "12px" },
  { hx: "--hx-agent-small-leading", dsh: "--dsw-font-markdown-small-line-height", kind: "length", light: "20px" },
  { hx: "--hx-agent-code-text", dsh: "--dsw-font-markdown-code-font-size", kind: "length", light: "calc(12px + calc(11px - 11px))" },
  { hx: "--hx-agent-code-leading", dsh: "--dsw-font-markdown-code-line-height", kind: "length", light: "calc(19px + calc(11px - 11px))" },
  { hx: "--hx-agent-code-block-text", dsh: "--dsw-font-markdown-code-block-font-size", kind: "length", light: "11px" },
  { hx: "--hx-agent-code-block-leading", dsh: "--dsw-font-markdown-code-block-line-height", kind: "length", light: "calc(19px + calc(11px - 11px))" },
  { hx: "--hx-agent-h1-text", dsh: "--dsw-font-markdown-h1-font-size", kind: "length", light: "calc(21px + calc(14px - 14px))" },
  { hx: "--hx-agent-h1-leading", dsh: "--dsw-font-markdown-h1-line-height", kind: "length", light: "calc(30px + calc(14px - 14px))" },
  { hx: "--hx-agent-h2-text", dsh: "--dsw-font-markdown-h2-font-size", kind: "length", light: "calc(19px + calc(14px - 14px))" },
  { hx: "--hx-agent-h2-leading", dsh: "--dsw-font-markdown-h2-line-height", kind: "length", light: "calc(28px + calc(14px - 14px))" },
  { hx: "--hx-agent-h3-text", dsh: "--dsw-font-markdown-h3-font-size", kind: "length", light: "calc(18px + calc(14px - 14px))" },
  { hx: "--hx-agent-h3-leading", dsh: "--dsw-font-markdown-h3-line-height", kind: "length", light: "calc(26px + calc(14px - 14px))" },
  // Motion
  { hx: "--hx-agent-dur-fade-out", dsh: "flow-motion.ts FADE_OUT_MS", kind: "duration", light: "70ms" },
  { hx: "--hx-agent-dur-close-delay", dsh: "flow-motion.ts CLOSE_DELAY_MS", kind: "duration", light: "50ms" },
  { hx: "--hx-agent-dur-close", dsh: "flow-motion.ts CLOSE_MS", kind: "duration", light: "110ms" },
  { hx: "--hx-agent-dur-color", dsh: "flow rows color and opacity transition", kind: "duration", light: "100ms" },
  { hx: "--hx-agent-dur-flow", dsh: "ChatView.module.css margin-top transition", kind: "duration", light: "160ms" },
  { hx: "--hx-agent-dur-enter", dsh: "ChatView.module.css running-enters-slot animation", kind: "duration", light: "140ms" },
  { hx: "--hx-agent-ease", dsh: "flow-motion.ts EASING", kind: "easing", light: "cubic-bezier(0.4, 0, 0.2, 1)" },
  { hx: "--hx-agent-ease-enter", dsh: "ChatView.module.css running-enters-slot animation", kind: "easing", light: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
];
