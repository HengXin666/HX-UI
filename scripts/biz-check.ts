/**
 * 令牌色与业务特化条目的检查 (CONTRIBUTING.md「业务特化组件」).
 * 1. src 下的 ts / tsx 不新增裸色值 (hex, rgb, hsl, oklch): 令牌和主题文件 (src/styles, *.css) 除外, 已有的按 scripts/color-baseline.json 只减不增.
 *    src/vendor/ 是脚本生成的第三方数据 (如 Material Icon Theme 的 SVG, scripts/gen-file-icon-theme.ts), 颜色是上游图标自己的, 不是组件样式, 不扫
 * 2. 带 biz 元数据的文档条目: 有演示, 组件文件存在且没有裸色值, 读到的 --hx-* 变量都在 themeVars 里登记, 默认值只引用令牌
 * 3. 复刻页 site/src/landing/<brand>/ (docs/refs/landing-rules.md): 裸色值只在 tokens.css, tokens.css 只在 [data-landing="<brand>"] 下声明自定义属性, 有 manifest.ts 和 docs/refs/<brand>.md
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

function walk(dir: string, out: string[] = [], match = /\.tsx?$/): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out, match)
    else if (match.test(name)) out.push(p)
  }
  return out
}

const counts: Record<string, number> = {}
for (const f of walk(join(ROOT, "src"))) {
  const r = rel(f)
  if (r.startsWith("src/styles/") || r.startsWith("src/vendor/")) continue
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

/** Replica pages (docs/refs/landing-rules.md): colours only in <brand>/tokens.css, scoped custom properties only, manifest and mapping doc present */
const LANDING = join(ROOT, "site/src/landing");
let landings = 0;
for (const brand of readdirSync(LANDING)) {
  const dir = join(LANDING, brand);
  if (!statSync(dir).isDirectory()) continue;
  landings++;
  const where = `site/src/landing/${brand}`;
  const manifest = join(dir, "manifest.ts");
  if (!existsSync(manifest)) errors.push(`${where}: 缺 manifest.ts (LandingManifest)`);
  else if (!readFileSync(manifest, "utf8").includes(`slug: "${brand}"`)) errors.push(`${where}/manifest.ts: slug 要和目录名 "${brand}" 一致`);
  if (!existsSync(join(ROOT, `docs/refs/${brand}.md`))) errors.push(`${where}: 缺对照表 docs/refs/${brand}.md`);
  for (const f of walk(dir, [], /\.(tsx?|css)$/)) {
    const r = rel(f);
    const text = readFileSync(f, "utf8");
    if (r !== `${where}/tokens.css`) {
      if (count(text)) errors.push(`${r}: ${count(text)} 处裸色值; 色值只写在 ${where}/tokens.css, 这里用 var(--*)`);
      continue;
    }
    const css = text.replace(/\/\*[\s\S]*?\*\//g, "");
    const scope = `[data-landing="${brand}"]`;
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    if (css.replace(/([^{}]+)\{([^{}]*)\}/g, "").trim()) errors.push(`${r}: 只写平铺的规则, 不要 @ 规则或嵌套`);
    for (const [, selector, body] of rules) {
      for (const s of selector.split(",")) if (!s.includes(scope)) errors.push(`${r}: 选择器 "${s.trim()}" 要带 ${scope}`);
      for (const decl of body.split(";").map((d) => d.trim()).filter(Boolean)) if (!/^--[\w-]+\s*:/.test(decl)) errors.push(`${r}: 只声明自定义属性, "${decl.split(":")[0]}" 放到页面样式里`);
    }
  }
}

if (errors.length) {
  for (const e of errors) console.error(`FAIL ${e}`)
  process.exit(1)
}
console.log(`ok   colors: ${Object.keys(counts).length} files at or under baseline; biz entries: ${biz}; landings: ${landings}`)
