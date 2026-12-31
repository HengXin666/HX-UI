/**
 * 窗口材质 (data-material) 与字号 (--hx-font-size) 的纯数据部分: 五档材质名, 主人外观页的三档常用入口, 写到根元素上的属性与变量.
 * CSS 在 src/styles/material.css (材质) 与 theme.css 的 @theme (字号阶). 不写 "use client": 服务端和首屏脚本都能用.
 */

/** 五档材质, 名字与 HX-AIOA 主题文件 (hxTheme 1) 的 material 一致 */
export type ThemeMaterial = "flat" | "paper" | "glass" | "relief" | "solid";
export const THEME_MATERIALS: readonly ThemeMaterial[] = ["flat", "paper", "glass", "relief", "solid"];

/** 外观页的三档: 平面 (同一平面, 只靠间距分区), 嵌板 (内容在浮起的圆角面里), 壁纸 (毛玻璃面 + 壁纸层) */
export type ShellLook = "flat" | "inset" | "wallpaper";

export interface ShellLookSpec {
  label: string;
  material: ThemeMaterial;
  /** 在材质之上单项覆盖的数值令牌 */
  vars: Record<string, string>;
  /** 是否要铺 ShellBackdrop */
  wallpaper: boolean;
}

export const SHELL_LOOKS: Record<ShellLook, ShellLookSpec> = {
  flat: {
    label: "平面",
    material: "flat",
    vars: { "--hx-sheet-gap": "0px", "--hx-sheet-radius": "0px", "--hx-sheet-edge": "0 0 transparent", "--hx-sheet-bg": "var(--canvas, var(--sidebar))" },
    wallpaper: false,
  },
  inset: { label: "嵌板", material: "flat", vars: {}, wallpaper: false },
  wallpaper: { label: "壁纸", material: "glass", vars: {}, wallpaper: true },
};

/** 基准字号变量: text-sm 就是它, text-xs / base / lg / xl 跟着差 2 / 2 / 4 / 6 px; 不写时 0.875rem (14px), 画面不变 */
export const FONT_SIZE_VAR = "--hx-font-size";
/** 外观页给的档位 (px) */
export const FONT_SIZES: readonly number[] = [12, 13, 14, 15];

/** 宿主写到根元素上的属性与 style: data-material + 三档覆盖 + 字号 */
export function shellLookAttrs(look: ShellLook, fontSize?: number): { "data-material": ThemeMaterial; style: Record<string, string> } {
  const spec = SHELL_LOOKS[look] ?? SHELL_LOOKS.inset;
  const style: Record<string, string> = { ...spec.vars };
  if (fontSize != null && Number.isFinite(fontSize)) style[FONT_SIZE_VAR] = `${Math.min(18, Math.max(11, fontSize))}px`;
  return { "data-material": spec.material, style };
}
