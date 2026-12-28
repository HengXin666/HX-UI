// 生成文件, 不要手改. 由 scripts/gen-file-icon-theme.ts 从 material-icon-theme@5.41.0 (MIT, Copyright (c) 2025 Material Extensions) 生成, 许可证见同目录 LICENSE.
import type { IconThemeJson } from "../../components/ui/file-icon-theme"

/** 上游版本 */
export const MATERIAL_ICON_THEME_VERSION = "5.41.0"

/** 主题 JSON, 单独一块, 第一次用到 FileIcon 时加载 */
export const loadManifest = (): Promise<IconThemeJson> => import("./manifest").then((m) => m.default)

/** 每块第一个图标 id (按 id 排序), 二分找图标在哪块 */
const BOUNDS: readonly string[] = ["3d","bower","cpp","firebase","folder-circleci-open","folder-download-open","folder-graphql","folder-kubernetes-open","folder-packages-open","folder-scripts-open","folder-unity-open","groovy","ifanr-cloud","macaulay2","openapi_light","racket","smarty","travis","wally"]
const CHUNKS: readonly (() => Promise<{ default: Record<string, string> }>)[] = [
  () => import("./icons-00"),
  () => import("./icons-01"),
  () => import("./icons-02"),
  () => import("./icons-03"),
  () => import("./icons-04"),
  () => import("./icons-05"),
  () => import("./icons-06"),
  () => import("./icons-07"),
  () => import("./icons-08"),
  () => import("./icons-09"),
  () => import("./icons-10"),
  () => import("./icons-11"),
  () => import("./icons-12"),
  () => import("./icons-13"),
  () => import("./icons-14"),
  () => import("./icons-15"),
  () => import("./icons-16"),
  () => import("./icons-17"),
  () => import("./icons-18"),
]

/** 图标 id 在哪块 */
export function chunkOf(id: string): number {
  let lo = 0
  let hi = BOUNDS.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (BOUNDS[mid] <= id) lo = mid
    else hi = mid - 1
  }
  return lo
}

/** 图标 id -> SVG 源码; 主题里没有时 undefined */
export const loadIconSvg = (id: string): Promise<string | undefined> => CHUNKS[chunkOf(id)]().then((m) => m.default[id])
