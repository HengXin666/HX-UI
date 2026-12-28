/** FileIcon 的名字表与字形自检 (file-icon-model.ts, file-icon-glyphs.ts). Run: node scripts/file-icon-check.ts */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const m = await import("../src/components/ui/file-icon-model.ts")
const g = await import("../src/components/ui/file-icon-glyphs.ts")

const kind = (name: string, opts?: { folder?: boolean; kind?: string }) => m.fileIconOf(name, opts).kind
const cases: [string, string][] = [
  ["README.md", "readme"], ["docs/guide.md", "markdown"], ["SKILL.md", "skill"], ["skills/release/SKILL.md", "skill"], ["MEMORY.md", "memory"],
  ["AGENTS.md", "context"], ["CLAUDE.md", "context"], ["package.json", "package"], ["package-lock.json", "lock"], ["pnpm-lock.yaml", "lock"],
  ["Cargo.lock", "lock"], [".env", "env"], [".env.local", "env"], ["prod.env", "env"], [".gitignore", "git"], ["Dockerfile", "docker"],
  ["Dockerfile.dev", "docker"], ["api.dockerfile", "docker"], ["LICENSE", "license"], ["license.md", "license"], ["App.tsx", "tsx"],
  ["vite.config.mjs", "js"], ["index.d.ts", "ts"], ["a.cjs", "js"], ["x.jsonc", "json"], ["ci.yml", "yaml"], ["main.py", "python"],
  ["run.sh", "shell"], ["lib.rs", "rust"], ["x.go", "go"], ["A.java", "java"], ["A.kt", "kotlin"], ["a.c", "c"], ["a.cpp", "cpp"],
  ["a.h", "header"], ["q.sql", "sql"], ["logo.svg", "svg"], ["p.JPG", "image"], ["noext", "file"], [".hidden", "file"], ["C:\\x\\y.ts", "ts"],
]
for (const [name, want] of cases) assert.equal(kind(name), want, name)

const folders: [string, string][] = [
  ["skills", "skills"], [".claude", "claude"], ["memory", "memory"], ["wiki", "wiki"], ["rules", "context"], ["src", "src"], ["docs/", "docs"],
  ["__tests__", "test"], [".github", "github"], ["node_modules", "node_modules"], ["images", "assets"], ["whatever", "folder"], ["a/b/src", "src"],
]
for (const [name, want] of folders) assert.equal(kind(name, { folder: true }), want, name)

assert.equal(kind("intro.md", { kind: "wiki" }), "wiki")
assert.equal(kind("x.md", { kind: "rules" }), "context")
assert.equal(kind("x.md", { kind: "nope" }), "markdown")
assert.equal(kind("pages", { folder: true, kind: "skill" }), "skills")
assert.equal(kind("x", { folder: true, kind: ".claude" }), "claude")

for (const k of Object.keys(m.FILE_KINDS)) assert.ok(g.FILE_GLYPHS[k as keyof typeof g.FILE_GLYPHS]?.length, `glyph ${k}`)
for (const k of Object.keys(m.FOLDER_KINDS)) assert.ok(g.FOLDER_EMBLEMS[k as keyof typeof g.FOLDER_EMBLEMS], `emblem ${k}`)
const entry = readFileSync(new URL("../site/src/docs/entries/file-icon.ts", import.meta.url), "utf8")
for (const [hue, css] of Object.entries(m.FILE_ICON_COLORS)) {
  assert.ok(css.startsWith(`var(--hx-file-icon-${hue}, `), hue)
  const doc = entry.match(new RegExp(`name: "--hx-file-icon-${hue}", default: "([^"]+)"`))?.[1]
  assert.equal(`var(--hx-file-icon-${hue}, ${doc})`, css, `themeVars 默认值与模型一致: ${hue}`)
}

console.log(`ok   file-icon: ${cases.length + folders.length} names, ${Object.keys(m.FILE_KINDS).length} file kinds, ${Object.keys(m.FOLDER_KINDS).length} folder kinds`)
