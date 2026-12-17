/**
 * 令牌色与业务特化条目的检查 (CONTRIBUTING.md「业务特化组件」).
 * 1. src 下的 ts / tsx 不新增裸色值 (hex, rgb, hsl, oklch): 令牌和主题文件 (src/styles, *.css) 除外, 已有的按 scripts/color-baseline.json 只减不增
 * 2. 带 biz 元数据的文档条目: 有演示, 组件文件存在且没有裸色值, 读到的 --hx-* 变量都在 themeVars 里登记, 默认值只引用令牌
 * Run: node scripts/biz-check.ts [--update-baseline]
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"

const ROOT = join(import.meta.dirname, "..")
const BASELINE = join(ROOT, "scripts/color-baseline.json")
const ENTRIES = join(ROOT, "site/src/docs/entries")
const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/g
const HX_VAR = /--hx-[a-z0-9-]+/g

const errors: string[] = []
const rel = (p: string) => relative(ROOT, p).split("\\").join("/")
const count = (text: string) => text.match(RAW_COLOR)?.length ?? 0

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.tsx?$/.test(name)) out.push(p)
  }
  return out
}

const counts: Record<string, number> = {}
for (const f of walk(join(ROOT, "src"))) {
  const r = rel(f)
  if (r.startsWith("src/styles/")) continue
  const n = count(readFileSync(f, "utf8"))
  if (n) counts[r] = n
}

if (process.argv.includes("--update-baseline")) {
  writeFileSync(BASELINE, JSON.stringify(counts, Object.keys(counts).sort(), 2) + "\n")
  console.log(`baseline: ${Object.keys(counts).length} files`)
  process.exit(0)
}

const baseline: Record<string, number> = JSON.parse(readFileSync(BASELINE, "utf8"))
for (const [f, n] of Object.entries(counts)) {
  const allowed = baseline[f] ?? 0
  if (n > allowed) errors.push(`${f}: ${n} 处裸色值 (基线 ${allowed}); 改用令牌或 var(--hx-*)`)
}

/** 组件文件所在的一组源码: index.tsx 取整个目录, 否则只取它自己 */
function sourcesOf(file: string): string[] {
  const abs = join(ROOT, file)
  if (/\.css$/.test(file)) return [abs]
  return /\/index\.tsx?$/.test(file) ? walk(dirname(abs)) : [abs]
}

let biz = 0
for (const name of readdirSync(ENTRIES)) {
  if (!/\.ts$/.test(name)) continue
  const text = readFileSync(join(ENTRIES, name), "utf8")
  const where = `site/src/docs/entries/${name}`
  if (/section:\s*"biz"/.test(text)) errors.push(`${where}: 不要直接写 section: "biz", 用 biz 元数据分类`)
  const at = text.search(/\n\s*biz:\s*\{/)
  if (at < 0) continue
  biz++
  const slug = text.match(/slug:\s*"([^"]+)"/)?.[1]
  const file = text.match(/\bfile:\s*"([^"]+)"/)?.[1]
  if (!slug || !existsSync(join(ENTRIES, `${slug}.demo.tsx`))) errors.push(`${where}: 业务特化条目要有演示 ${slug}.demo.tsx`)
  if (!file || !existsSync(join(ROOT, file))) {
    errors.push(`${where}: file 指向的组件不存在 (${file})`)
    continue
  }
  const meta = text.slice(at)
  const declared = [...meta.matchAll(/name:\s*"(--hx-[a-z0-9-]+\*?)"/g)].map((m) => m[1])
  const defaults = [...meta.matchAll(/default:\s*"([^"]*)"/g)].map((m) => m[1])
  for (const d of defaults) if (count(d)) errors.push(`${where}: themeVars 默认值 "${d}" 只能引用令牌`)
  const known = (v: string) => declared.some((d) => (d.endsWith("*") ? v.startsWith(d.slice(0, -1)) : v === d))
  for (const src of sourcesOf(file)) {
    const code = readFileSync(src, "utf8")
    if (!/\.css$/.test(src) && count(code)) errors.push(`${rel(src)}: 业务特化组件不能有裸色值`)
    for (const v of new Set(code.match(HX_VAR) ?? [])) if (!known(v)) errors.push(`${rel(src)}: ${v} 没有在 ${where} 的 themeVars 里登记`)
  }
}

if (errors.length) {
  for (const e of errors) console.error(`FAIL ${e}`)
  process.exit(1)
}
console.log(`ok   colors: ${Object.keys(counts).length} files at or under baseline; biz entries: ${biz}`)
