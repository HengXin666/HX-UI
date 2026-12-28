"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { resolveFileIcon, type FileIconTheme, type IconThemeJson, type ResolvedIcon } from "@/components/ui/file-icon-theme"
import { materialIconTheme } from "@/components/ui/file-icon-material"

export interface FileIconProps extends Omit<React.ComponentProps<"svg">, "children"> {
  /** 文件名, 目录名或路径; 按最后一段判断 */
  name: string
  /** 当目录画 */
  folder?: boolean
  /** 目录展开时的样子 */
  open?: boolean
  /** 语义种类 (skill, memory, wiki, context / rules; 目录 skills, memory, wiki, context, claude, src, docs, test, github, node_modules, assets), 优先于名字 */
  kind?: string
  /** 边长 px, 默认 16 */
  size?: number
  /** 可访问名; 不给时图标只做装饰 (aria-hidden) */
  title?: string
  /** 换一套 VS Code 图标主题; 不给时取 FileIconThemeProvider, 再没有就是 Material Icon Theme */
  theme?: FileIconTheme
}

const ThemeContext = React.createContext<FileIconTheme | null>(null)

/** 给一棵子树里的 FileIcon 换主题 */
function FileIconThemeProvider({ theme, children }: { theme: FileIconTheme; children?: React.ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
}

/* ---- 模块级缓存: 主题 JSON 和图标地址各加载一次, 之后同步命中 (不再闪占位) ---- */
const manifests = new Map<string, IconThemeJson | Promise<IconThemeJson | null> | null>()
const hrefs = new Map<string, string | Promise<string>>()

function peekManifest(theme: FileIconTheme): IconThemeJson | null | undefined {
  if (typeof theme.manifest !== "function") return theme.manifest
  const hit = manifests.get(theme.id)
  return hit instanceof Promise ? undefined : hit
}

function loadManifest(theme: FileIconTheme): Promise<IconThemeJson | null> {
  if (typeof theme.manifest !== "function") return Promise.resolve(theme.manifest)
  const hit = manifests.get(theme.id)
  if (hit !== undefined) return Promise.resolve(hit)
  const p = theme.manifest().then(
    (json) => (manifests.set(theme.id, json), json),
    () => (manifests.set(theme.id, null), null),
  )
  manifests.set(theme.id, p)
  return p
}

function plainHref(theme: FileIconTheme, json: IconThemeJson, id: string): string {
  const path = json.iconDefinitions[id]?.iconPath ?? ""
  if (!path || !theme.base) return path
  try {
    return new URL(path, theme.base).href
  } catch {
    return path
  }
}

function peekHref(theme: FileIconTheme, json: IconThemeJson, id: string): string | undefined {
  if (!id) return ""
  if (!theme.href) return plainHref(theme, json, id)
  const hit = hrefs.get(`${theme.id}\0${id}`)
  return typeof hit === "string" ? hit : undefined
}

function loadHref(theme: FileIconTheme, json: IconThemeJson, id: string): Promise<string> {
  const now = peekHref(theme, json, id)
  if (now !== undefined) return Promise.resolve(now)
  const key = `${theme.id}\0${id}`
  const hit = hrefs.get(key)
  if (hit !== undefined) return Promise.resolve(hit)
  const def = json.iconDefinitions[id] ?? {}
  const p = Promise.resolve()
    .then(() => theme.href!(id, def))
    .catch(() => "")
    .then((href) => (hrefs.set(key, href), href))
  hrefs.set(key, p)
  return p
}

interface Picked {
  dark: ResolvedIcon
  light: ResolvedIcon
  darkHref?: string
  lightHref?: string
}

/** 当前能画出来的图标; 还没加载好时 null, 加载完重渲染 */
function useThemeIcon(theme: FileIconTheme, name: string, folder: boolean, open: boolean, kind: string | undefined): Picked | null {
  const [, rerender] = React.useReducer((n: number) => n + 1, 0)
  const json = peekManifest(theme)
  let picked: Picked | null = null
  if (json) {
    const opts = { folder, open, kind }
    const dark = resolveFileIcon(json, name, opts)
    const light = resolveFileIcon(json, name, { ...opts, light: true })
    picked = { dark, light, darkHref: peekHref(theme, json, dark.id), lightHref: light.id === dark.id ? undefined : peekHref(theme, json, light.id) }
  }
  const ready = !!picked && picked.darkHref !== undefined && (picked.light.id === picked.dark.id || picked.lightHref !== undefined)
  React.useEffect(() => {
    if (ready || json === null) return
    let live = true
    loadManifest(theme)
      .then((m) => {
        if (!m) return
        const opts = { folder, open, kind }
        const ids = new Set([resolveFileIcon(m, name, opts).id, resolveFileIcon(m, name, { ...opts, light: true }).id])
        return Promise.all([...ids].map((id) => loadHref(theme, m, id)))
      })
      .then(() => live && rerender())
    return () => {
      live = false
    }
  }, [ready, json, theme, name, folder, open, kind])
  return ready ? picked : null
}

/**
 * 文件 / 目录图标, 由 VS Code 文件图标主题驱动 (默认 Material Icon Theme, MIT).
 * 主题 JSON 和图标 SVG 都是懒加载的: 第一次渲染时画同尺寸的中性占位, 加载完换成图标, 之后同步命中.
 * 主题有 light 段时亮色页面用 light 图标 (跟随祖先的 .dark).
 */
function FileIcon({ name, folder = false, open = false, kind, size = 16, title, theme, className, ...props }: FileIconProps) {
  const fromContext = React.useContext(ThemeContext)
  const active = theme ?? fromContext ?? materialIconTheme
  const icon = useThemeIcon(active, name, folder, open, kind)
  /* 首次渲染是占位的, 图标到了淡入; 一开始就命中缓存的不动 */
  const [waited] = React.useState(() => icon === null)
  const fade = waited && "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
  const split = icon && icon.light.id !== icon.dark.id && icon.lightHref
  return (
    <svg
      data-slot="file-icon"
      data-icon={icon?.dark.id}
      data-folder={folder || undefined}
      data-loading={icon ? undefined : true}
      viewBox="0 0 16 16"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0", className)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {!icon || !icon.darkHref ? (
        <rect x="2" y="2" width="12" height="12" rx="2.5" className="fill-muted-foreground/15" />
      ) : split ? (
        <>
          <image href={icon.lightHref} width="16" height="16" className={cn("dark:hidden", fade)} />
          <image href={icon.darkHref} width="16" height="16" className={cn("hidden dark:inline", fade)} />
        </>
      ) : (
        <image href={icon.darkHref} width="16" height="16" className={fade || undefined} />
      )}
    </svg>
  )
}

/** 预先加载主题 JSON (和可选的几个名字的图标), 让首屏的 FileIcon 直接出图标 */
function preloadFileIcons(names: { name: string; folder?: boolean; open?: boolean; kind?: string }[] = [], theme: FileIconTheme = materialIconTheme): Promise<void> {
  return loadManifest(theme).then(async (m) => {
    if (!m) return
    const ids = new Set<string>()
    for (const n of names) for (const light of [false, true]) ids.add(resolveFileIcon(m, n.name, { ...n, light }).id)
    await Promise.all([...ids].map((id) => loadHref(theme, m, id)))
  })
}

export { FileIcon, FileIconThemeProvider, preloadFileIcons }
export { materialIconTheme, svgDataUri, MATERIAL_ICON_THEME_VERSION } from "@/components/ui/file-icon-material"
export { resolveIcon, resolveFileIcon, languageOf, extensionsOf, EXT_LANGUAGE, KIND_PROBES } from "@/components/ui/file-icon-theme"
export type { FileIconTheme, IconThemeJson, IconDefinition, IconThemeAssociations, ResolveIconOptions, ResolvedIcon, IconMatch } from "@/components/ui/file-icon-theme"
