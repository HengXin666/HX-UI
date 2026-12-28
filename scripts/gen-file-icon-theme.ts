/**
 * 生成 FileIcon 的默认主题数据: Material Icon Theme (MIT, https://github.com/material-extensions/vscode-material-icon-theme)
 * 取自 npm 包 material-icon-theme 的 dist/material-icons.json (VS Code 图标主题 JSON) 和 icons/*.svg.
 *
 *   node scripts/gen-file-icon-theme.ts                 # npm pack 固定版本, 解包, 生成
 *   node scripts/gen-file-icon-theme.ts <解包后的 package 目录>
 *
 * 产物 (提交进仓库, 第三方数据, biz-check 的裸色值棘轮不扫 src/vendor/):
 *   src/vendor/material-icon-theme/manifest.ts     主题 JSON (iconDefinitions 只留 iconPath; folderNamesExpanded 在加载时从 folderNames + "-open" 还原, 生成时逐条核对)
 *   src/vendor/material-icon-theme/icons-NN.ts     SVG 字符串, 按图标 id 排序后切成 ~48 KB 一块, 用到哪块才加载哪块
 *   src/vendor/material-icon-theme/index.ts        版本, 懒加载入口 loadManifest / loadIconSvg, 分块边界
 *   src/vendor/material-icon-theme/LICENSE         上游许可证原文
 * 只收主题 JSON 引用到的图标; highContrast 段不收 (FileIcon 只分亮 / 暗).
 */
import { execFileSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const VERSION = "5.41.0"
const ROOT = resolve(import.meta.dirname, "..")
const OUT = join(ROOT, "src/vendor/material-icon-theme")
const CHUNK = 48 * 1024

let pkgDir = process.argv[2] ? resolve(process.argv[2]) : ""
let tmp = ""
if (!pkgDir) {
  tmp = mkdtempSync(join(tmpdir(), "mit-"))
  execFileSync("npm", ["pack", `material-icon-theme@${VERSION}`, "--pack-destination", tmp, "--silent"], { stdio: ["ignore", "ignore", "inherit"] })
  const tgz = readdirSync(tmp).find((f) => f.endsWith(".tgz"))!
  execFileSync("tar", ["-xzf", join(tmp, tgz), "-C", tmp])
  pkgDir = join(tmp, "package")
}
const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"))
if (pkg.name !== "material-icon-theme") throw new Error(`${pkgDir} 不是 material-icon-theme`)
if (pkg.version !== VERSION) console.warn(`注意: 包版本 ${pkg.version}, 脚本固定的是 ${VERSION}`)

type Map = Record<string, string>
const json = JSON.parse(readFileSync(join(pkgDir, "dist/material-icons.json"), "utf8"))

/** folderNamesExpanded 能从 folderNames + "-open" 还原时就不存 (省一半体积), 否则原样存 */
function derivable(names: Map | undefined, expanded: Map | undefined): boolean {
  if (!names || !expanded) return !names && !expanded
  const keys = Object.keys(names)
  if (keys.length !== Object.keys(expanded).length) return false
  return keys.every((k) => expanded[k] === openOf(names[k]))
}
const openOf = (id: string) => (id.endsWith("_light") ? `${id.slice(0, -6)}-open_light` : `${id}-open`)

const pick = (src: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]))
const TABLES = ["file", "folder", "folderExpanded", "fileExtensions", "fileNames", "folderNames", "folderNamesExpanded", "languageIds"]
const theme: Record<string, unknown> = pick(json, TABLES)
const light: Record<string, unknown> = pick(json.light ?? {}, TABLES)
const derive: string[] = []
if (derivable(json.folderNames, json.folderNamesExpanded)) (delete theme.folderNamesExpanded, derive.push("dark"))
if (json.light && derivable(json.light.folderNames, json.light.folderNamesExpanded)) (delete light.folderNamesExpanded, derive.push("light"))
theme.light = light

/** 所有被引用的图标 id */
const used = new Set<string>()
const collect = (t: Record<string, unknown>) => {
  for (const v of Object.values(t)) {
    if (typeof v === "string") used.add(v)
    else if (v && typeof v === "object") for (const id of Object.values(v as Map)) used.add(id)
  }
}
collect(pick(json, TABLES))
collect(pick(json.light ?? {}, TABLES))

const svgs: [string, string][] = []
const defs: Record<string, { iconPath: string }> = {}
for (const id of [...used].sort()) {
  const def = json.iconDefinitions[id]
  if (!def?.iconPath) throw new Error(`图标 ${id} 没有 iconDefinitions.iconPath`)
  const file = join(pkgDir, "dist", def.iconPath)
  if (!existsSync(file)) throw new Error(`图标文件不存在: ${def.iconPath}`)
  const svg = readFileSync(file, "utf8").replace(/<\?xml[^>]*\?>/, "").replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").trim()
  if (/<script|\bon[a-z]+=/i.test(svg)) throw new Error(`图标 ${id} 带脚本`)
  if (!svg.includes("xmlns=")) throw new Error(`图标 ${id} 没有 xmlns`)
  defs[id] = { iconPath: `./icons/${id}.svg` }
  svgs.push([id, svg])
}
theme.iconDefinitions = defs

/** 切块: 按 id 排序, 每块累计到 CHUNK 字节就开新块; 边界 = 每块第一个 id */
const chunks: [string, string][][] = [[]]
let bytes = 0
for (const entry of svgs) {
  if (bytes + entry[1].length > CHUNK && chunks[chunks.length - 1].length) (chunks.push([]), (bytes = 0))
  chunks[chunks.length - 1].push(entry)
  bytes += entry[1].length
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
const HEAD = `// 生成文件, 不要手改. 由 scripts/gen-file-icon-theme.ts 从 material-icon-theme@${pkg.version} (MIT, Copyright (c) 2025 Material Extensions) 生成, 许可证见同目录 LICENSE.\n`
const lit = (s: string) => JSON.stringify(s)
/** 单引号字面量: JSON 里的双引号不用转义, 体积小一截 */
const sq = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")}'`
const pad = (i: number) => String(i).padStart(2, "0")

writeFileSync(
  join(OUT, "manifest.ts"),
  `${HEAD}import type { IconThemeJson } from "../../components/ui/file-icon-theme"

const theme: IconThemeJson = JSON.parse(${sq(JSON.stringify(theme))})

/** folderNamesExpanded 生成时省掉了 (逐条等于 folderNames 的 id + "-open"), 这里还原成完整的 VS Code 主题 JSON */
const open = (id: string) => (id.endsWith("_light") ? id.slice(0, -6) + "-open_light" : id + "-open")
const expand = (names?: Record<string, string>) => (names ? Object.fromEntries(Object.entries(names).map(([k, v]) => [k, open(v)])) : undefined)
${derive.includes("dark") ? "theme.folderNamesExpanded = expand(theme.folderNames)\n" : ""}${derive.includes("light") ? "if (theme.light) theme.light.folderNamesExpanded = expand(theme.light.folderNames)\n" : ""}
export default theme
`,
)
chunks.forEach((chunk, i) => {
  writeFileSync(
    join(OUT, `icons-${pad(i)}.ts`),
    `${HEAD}const icons: Record<string, string> = {\n${chunk.map(([id, svg]) => `  ${lit(id)}: ${lit(svg)},`).join("\n")}\n}\n\nexport default icons\n`,
  )
})
const bounds = chunks.map((c) => c[0][0])
writeFileSync(
  join(OUT, "index.ts"),
  `${HEAD}import type { IconThemeJson } from "../../components/ui/file-icon-theme"

/** 上游版本 */
export const MATERIAL_ICON_THEME_VERSION = ${lit(pkg.version)}

/** 主题 JSON, 单独一块, 第一次用到 FileIcon 时加载 */
export const loadManifest = (): Promise<IconThemeJson> => import("./manifest").then((m) => m.default)

/** 每块第一个图标 id (按 id 排序), 二分找图标在哪块 */
const BOUNDS: readonly string[] = ${JSON.stringify(bounds)}
const CHUNKS: readonly (() => Promise<{ default: Record<string, string> }>)[] = [
${chunks.map((_, i) => `  () => import("./icons-${pad(i)}"),`).join("\n")}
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
`,
)
copyFileSync(join(pkgDir, "LICENSE"), join(OUT, "LICENSE"))
if (tmp) rmSync(tmp, { recursive: true, force: true })

const total = svgs.reduce((n, [, s]) => n + s.length, 0)
console.log(`material-icon-theme@${pkg.version}: ${svgs.length} icons (${(total / 1024).toFixed(0)} KB svg) in ${chunks.length} chunks; manifest ${(JSON.stringify(theme).length / 1024).toFixed(0)} KB; folderNamesExpanded derived: ${derive.join(", ") || "none"}`)
