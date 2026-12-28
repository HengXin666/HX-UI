/**
 * FileIcon 的默认主题: Material Icon Theme (MIT, Copyright (c) 2025 Material Extensions, 见 THIRD_PARTY_NOTICES.md).
 * 主题 JSON 和 SVG 都是 scripts/gen-file-icon-theme.ts 生成在 src/vendor/material-icon-theme/ 的懒加载块,
 * 这个模块本身只有几行: 第一次渲染 FileIcon 时才 import() 主题 JSON, 用到哪个图标才加载它所在的那一块 SVG.
 * 纯模块, 无 "use client".
 */
import type { FileIconTheme } from "@/components/ui/file-icon-theme"
import { loadIconSvg, loadManifest, MATERIAL_ICON_THEME_VERSION } from "@/vendor/material-icon-theme/index"

/** SVG 源码 -> data: URI, 给 <image href> 用 (各图标的 id / 渐变互不干扰) */
export const svgDataUri = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

/** Material Icon Theme (material-extensions/vscode-material-icon-theme), FileIcon 的默认主题 */
export const materialIconTheme: FileIconTheme = {
  id: `material-icon-theme@${MATERIAL_ICON_THEME_VERSION}`,
  manifest: loadManifest,
  href: (id) => loadIconSvg(id).then((svg) => (svg ? svgDataUri(svg) : "")),
}

export { MATERIAL_ICON_THEME_VERSION }
