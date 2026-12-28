/**
 * FileIcon 的主题解析自检: src/components/ui/file-icon-theme.ts (通用 VS Code 图标主题解析) 对着一份手写的小主题,
 * 再对着生成的默认主题 (src/vendor/material-icon-theme, scripts/gen-file-icon-theme.ts) 查常见名字和语义种类, 并核对生成数据齐全.
 * Run: node scripts/file-icon-check.ts
 */
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { gzipSync } from "node:zlib"

const t = await import("../src/components/ui/file-icon-theme.ts")
const vendor = await import("../src/vendor/material-icon-theme/index.ts")
const material = (await import("../src/vendor/material-icon-theme/manifest.ts")).default

/* ---- 1. 解析规则, 用一份最小主题 */
const mini = {
  iconDefinitions: {},
  file: "file", folder: "folder", folderExpanded: "folder-open",
  fileNames: { "package.json": "npm", "skill.md": "skill" },
  fileExtensions: { "d.ts": "dts", ts: "ts", md: "md", "env.local": "env-local", env: "env" },
  languageIds: { python: "py", typescriptreact: "react" },
  folderNames: { src: "folder-src", skills: "folder-skills" },
  folderNamesExpanded: { src: "folder-src-open" },
  light: { fileExtensions: { md: "md_light" }, folderNames: { src: "folder-src_light" } },
}
const id = (name: string, o?: Record<string, unknown>) => t.resolveFileIcon(mini, name, o).id
const unit: [string, Record<string, unknown> | undefined, string][] = [
  ["package.json", undefined, "npm"], ["a/b/PACKAGE.JSON", undefined, "npm"], ["C:\\x\\Skill.md", undefined, "skill"],
  ["index.d.ts", undefined, "dts"], ["main.ts", undefined, "ts"], ["guide.md", undefined, "md"], ["guide.md", { light: true }, "md_light"],
  [".env", undefined, "env"], [".env.local", undefined, "env-local"], ["x.env", undefined, "env"],
  ["main.py", undefined, "py"], ["App.tsx", undefined, "react"], ["noext", undefined, "file"], ["trailing.", undefined, "file"],
  ["src", { folder: true }, "folder-src"], ["src/", { folder: true, open: true }, "folder-src-open"], ["src", { folder: true, light: true }, "folder-src_light"],
  ["skills", { folder: true, open: true }, "folder-skills"], ["other", { folder: true }, "folder"], ["other", { folder: true, open: true }, "folder-open"],
  ["whatever.txt", { kind: "skill" }, "skill"], ["x", { kind: "SKILL" }, "skill"], ["x.md", { kind: "nope" }, "md"], ["x.ts", { kind: "file" }, "file"],
  ["pages", { folder: true, kind: "skills" }, "folder-skills"], ["pages", { folder: true, kind: "folder" }, "folder"],
]
for (const [name, o, want] of unit) assert.equal(id(name, o), want, `${name} ${JSON.stringify(o ?? {})}`)
assert.deepEqual(t.extensionsOf("a.b.c"), ["b.c", "c"])
assert.deepEqual(t.extensionsOf(".env.local"), ["env.local", "local"])
assert.equal(t.languageOf("Dockerfile"), "dockerfile")
assert.equal(t.resolveIcon(mini, "main.py").match, "language")

/* ---- 2. 默认主题 (Material Icon Theme) 上的常见名字与语义种类 */
const m = (name: string, o?: Record<string, unknown>) => t.resolveFileIcon(material, name, o).id
const real: [string, Record<string, unknown> | undefined, string][] = [
  ["README.md", undefined, "readme"], ["docs/guide.md", undefined, "markdown"], ["SKILL.md", undefined, "skill"], ["AGENTS.md", undefined, "agent"],
  ["package.json", undefined, "nodejs"], ["pnpm-lock.yaml", undefined, "pnpm"], ["tsconfig.json", undefined, "tsconfig"], [".gitignore", undefined, "git"],
  ["Dockerfile", undefined, "docker"], [".env.local", undefined, "tune"], ["App.tsx", undefined, "react_ts"], ["index.ts", undefined, "typescript"],
  ["index.d.ts", undefined, "typescript-def"], ["main.py", undefined, "python"], ["lib.rs", undefined, "rust"], ["noext", undefined, "file"],
  ["src", { folder: true }, "folder-src"], ["src", { folder: true, open: true }, "folder-src-open"], [".github", { folder: true }, "folder-github"],
  ["skills", { folder: true }, "folder-skills"], [".claude", { folder: true, open: true }, "folder-claude-open"], ["whatever", { folder: true }, "folder"],
  ["notes.md", { kind: "skill" }, "skill"], ["notes.md", { kind: "context" }, "agent"], ["notes.md", { kind: "memory" }, "context"], ["notes.md", { kind: "wiki" }, "markdown"],
  ["x", { folder: true, kind: "memory" }, "folder-context"], ["x", { folder: true, kind: "wiki" }, "folder-docs"], ["x", { folder: true, kind: "rules" }, "folder-rules"],
  ["x", { folder: true, kind: "claude", open: true }, "folder-claude-open"], [".cursor", { folder: true, light: true }, "folder-cursor_light"],
]
for (const [name, o, want] of real) assert.equal(m(name, o), want, `material: ${name} ${JSON.stringify(o ?? {})}`)

/* ---- 3. 生成数据齐全: 每个被引用的 id 都有定义和 SVG, 分块边界有序 */
const refs = new Set<string>()
const walk = (o: Record<string, unknown>) => {
  for (const [k, v] of Object.entries(o)) {
    if (k === "iconDefinitions" || k === "light") continue
    if (typeof v === "string") refs.add(v)
    else if (v && typeof v === "object") Object.values(v as Record<string, string>).forEach((x) => refs.add(x))
  }
}
walk(material)
walk(material.light ?? {})
const dir = new URL("../src/vendor/material-icon-theme/", import.meta.url)
const chunks = readdirSync(dir).filter((f) => /^icons-\d+\.ts$/.test(f)).sort()
/* index.ts 的 import("./icons-NN") 在 Node 里解析不了 (没有 .ts 后缀), 这里直接读各块, 用 chunkOf 核对分块边界 */
const byChunk: Record<string, string>[] = []
for (const f of chunks) byChunk.push((await import(new URL(f, dir).href)).default)
for (const r of refs) {
  assert.ok(material.iconDefinitions[r], `iconDefinitions 缺 ${r}`)
  const svg = byChunk[vendor.chunkOf(r)]?.[r]
  assert.ok(svg?.startsWith("<svg") && svg.includes("xmlns="), `SVG 缺 ${r} (块 ${vendor.chunkOf(r)})`)
}
const total = byChunk.reduce((n, c) => n + Object.keys(c).length, 0)
assert.equal(total, Object.keys(material.iconDefinitions).length, "只收被引用的图标")
assert.ok(readFileSync(new URL("LICENSE", dir), "utf8").includes("MIT License"), "vendor LICENSE")

/* ---- 4. 懒加载块的体积预算 (gzip 源码, 产物只会更小): 主题 JSON 一块, SVG 每块; 都不进主包 */
const BUDGET_KB = { manifest: 48, chunk: 24 }
const gz = (f: string) => gzipSync(readFileSync(new URL(f, dir)), { level: 9 }).length / 1024
const sizes = { manifest: gz("manifest.ts"), chunk: Math.max(...chunks.map(gz)) }
assert.ok(sizes.manifest <= BUDGET_KB.manifest, `manifest.ts ${sizes.manifest.toFixed(1)} KB gz > ${BUDGET_KB.manifest} KB`)
assert.ok(sizes.chunk <= BUDGET_KB.chunk, `最大的 icons-NN.ts ${sizes.chunk.toFixed(1)} KB gz > ${BUDGET_KB.chunk} KB`)

console.log(`ok   file-icon: ${unit.length} resolver cases, ${real.length} material cases; material-icon-theme@${vendor.MATERIAL_ICON_THEME_VERSION}: ${refs.size} icons in ${chunks.length} chunks (manifest ${sizes.manifest.toFixed(1)} KB gz, largest chunk ${sizes.chunk.toFixed(1)} KB gz)`)
