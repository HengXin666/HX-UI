import type * as React from "react"
import { cn } from "@/lib/utils"
import { FILE_GLYPHS, FOLDER_CLOSED, FOLDER_EMBLEMS, FOLDER_OPEN, type Glyph } from "@/components/ui/file-icon-glyphs"
import { FILE_ICON_COLORS, fileIconOf, type FileIconSpec } from "@/components/ui/file-icon-model"

export interface FileIconProps extends Omit<React.ComponentProps<"svg">, "children"> {
  /** 文件名, 目录名或路径; 按最后一段判断 */
  name: string
  /** 当目录画 */
  folder?: boolean
  /** 目录展开时的样子 */
  open?: boolean
  /** 直接指定种类 (skill, memory, wiki, context ...), 优先于名字 */
  kind?: string
  /** 边长 px, 默认 16 */
  size?: number
  /** 可访问名; 不给时图标只做装饰 (aria-hidden) */
  title?: string
}

const TINT = "var(--hx-file-icon-tint, 0.2)"
const STROKE = "var(--hx-file-icon-stroke, 1.25)"

function Parts({ glyph, accent }: { glyph: Glyph; accent: string }) {
  return glyph.map(([role, d], i) => {
    const lower = role.toLowerCase()
    const color = role === lower ? "currentColor" : accent
    const style: React.CSSProperties =
      lower === "f"
        ? { fill: color, stroke: "none" }
        : lower === "b"
          ? { fill: color, fillOpacity: TINT, stroke: color }
          : { fill: "none", stroke: color }
    return <path key={i} d={d} style={style} />
  })
}

/** 自研的带色文件 / 目录图标: 16 网格手绘, 浅色填充 + 描边, 颜色全走主题变量 (见文档条目 themeVars) */
function FileIcon({ name, folder, open, kind, size = 16, title, className, style, ...props }: FileIconProps) {
  const spec: FileIconSpec = fileIconOf(name, { folder, kind })
  const accent = FILE_ICON_COLORS[spec.accent ?? spec.hue]
  const glyph = spec.folder ? (open ? FOLDER_OPEN : FOLDER_CLOSED) : FILE_GLYPHS[spec.kind as keyof typeof FILE_GLYPHS]
  return (
    <svg
      data-slot="file-icon"
      data-kind={spec.kind}
      data-folder={spec.folder || undefined}
      viewBox="0 0 16 16"
      width={size}
      height={size}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0", className)}
      style={{ color: FILE_ICON_COLORS[spec.hue], strokeWidth: STROKE, ...style }}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <Parts glyph={glyph} accent={accent} />
      {spec.folder ? <Parts glyph={FOLDER_EMBLEMS[spec.kind as keyof typeof FOLDER_EMBLEMS]} accent={accent} /> : null}
    </svg>
  )
}

export { FileIcon }
export { fileIconOf, fileKindOf, folderKindOf, FILE_KINDS, FOLDER_KINDS, FILE_ICON_COLORS } from "@/components/ui/file-icon-model"
export type { FileIconSpec, FileIconHue, FileKind, FolderKind, FileIconOptions } from "@/components/ui/file-icon-model"
