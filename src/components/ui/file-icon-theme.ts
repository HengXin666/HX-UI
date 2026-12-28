/**
 * VS Code 文件图标主题 (file icon theme JSON) 的解析器: 名字 -> 图标 id. 纯函数, 无 "use client", 服务端也能用.
 * 格式见 https://code.visualstudio.com/api/extension-guides/file-icon-theme
 * 查找顺序与 VS Code 一致: fileNames -> fileExtensions (多段扩展名长的优先) -> languageIds -> file; 目录: folderNames(Expanded) -> folder(Expanded).
 * light 段在亮色主题下逐项优先.
 */

export interface IconDefinition {
  /** 图标文件路径 (相对主题 JSON) 或任意可作 <image href> 的地址 */
  iconPath?: string
  [key: string]: unknown
}

type NameMap = Record<string, string>

/** 主题里可被 light / highContrast 覆盖的那几张表 */
export interface IconThemeAssociations {
  file?: string
  folder?: string
  folderExpanded?: string
  fileExtensions?: NameMap
  fileNames?: NameMap
  folderNames?: NameMap
  folderNamesExpanded?: NameMap
  languageIds?: NameMap
}

/** VS Code 文件图标主题 JSON (只用到的字段) */
export interface IconThemeJson extends IconThemeAssociations {
  iconDefinitions: Record<string, IconDefinition>
  light?: IconThemeAssociations
  highContrast?: IconThemeAssociations
}

/** 一套可给 FileIcon 用的主题: 主题 JSON (可懒加载) + 图标 id 到图片地址的换算 */
export interface FileIconTheme {
  /** 缓存键, 每套主题唯一 */
  id: string
  /** 主题 JSON, 或第一次用到时才加载它的函数 */
  manifest: IconThemeJson | (() => Promise<IconThemeJson>)
  /** 图标 id -> 可作 <image href> 的地址 (data: URI 或 URL). 不给时用 iconPath, 相对 base 解析 */
  href?: (id: string, def: IconDefinition) => string | Promise<string>
  /** iconPath 的基准地址 (主题 JSON 所在的 URL), 只在没给 href 时用 */
  base?: string
}

export interface ResolveIconOptions {
  folder?: boolean
  /** 目录展开 */
  open?: boolean
  /** 用 light 段 (亮色主题) */
  light?: boolean
  /** 直接给语言 id; 不给时按扩展名查 EXT_LANGUAGE */
  languageId?: string
}

/** 命中方式: 名字 > 扩展名 > 语言 > 默认 */
export type IconMatch = "name" | "extension" | "language" | "default"

export interface ResolvedIcon {
  id: string
  match: IconMatch
}

/**
 * 扩展名 / 文件名 -> VS Code 内置语言 id. 只在主题的 fileNames / fileExtensions 都没命中时用,
 * 很多主题 (含 Material Icon Theme) 对常见语言只登记 languageIds, 编辑器之外没有语言服务, 靠这张小表补上.
 */
export const EXT_LANGUAGE: Readonly<Record<string, string>> = {
  ts: "typescript", mts: "typescript", cts: "typescript", tsx: "typescriptreact",
  js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascriptreact",
  json: "json", jsonc: "jsonc", json5: "json5", jsonl: "jsonl",
  md: "markdown", markdown: "markdown", txt: "plaintext",
  py: "python", pyi: "python", rb: "ruby", php: "php", pl: "perl", lua: "lua", r: "r",
  sh: "shellscript", bash: "shellscript", zsh: "shellscript", ps1: "powershell", bat: "bat", cmd: "bat",
  c: "c", h: "c", cpp: "cpp", cc: "cpp", cxx: "cpp", hpp: "cpp", hh: "cpp", cs: "csharp", fs: "fsharp",
  java: "java", kt: "kotlin", scala: "scala", groovy: "groovy", go: "go", rs: "rust", swift: "swift", dart: "dart",
  m: "objective-c", mm: "objective-cpp", jl: "julia", ex: "elixir", exs: "elixir", erl: "erlang", hs: "haskell", clj: "clojure",
  html: "html", htm: "html", xml: "xml", svg: "svg", css: "css", scss: "scss", sass: "sass", less: "less",
  yml: "yaml", yaml: "yaml", toml: "toml", ini: "ini", sql: "sql", graphql: "graphql", gql: "graphql",
  vue: "vue", svelte: "svelte", tex: "latex", diff: "diff", patch: "diff", log: "log", csv: "csv", tsv: "tsv",
  dockerfile: "dockerfile", makefile: "makefile", gitignore: "ignore", dockerignore: "ignore",
}

/** 路径取最后一段, 去掉末尾的分隔符, 小写 (VS Code 的名字匹配不分大小写) */
export function baseName(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, "")
  return trimmed.slice(Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\")) + 1).toLowerCase()
}

/** 名字的所有扩展名候选, 长的在前: "a.d.ts" -> ["d.ts", "ts"]; ".env.local" -> ["env.local", "local"] */
export function extensionsOf(name: string): string[] {
  const out: string[] = []
  for (let i = name.indexOf("."); i >= 0 && i < name.length - 1; i = name.indexOf(".", i + 1)) out.push(name.slice(i + 1))
  return out
}

/** 文件名对应的 VS Code 语言 id (EXT_LANGUAGE), 没有时 undefined */
export function languageOf(name: string): string | undefined {
  const n = baseName(name)
  if (EXT_LANGUAGE[n] && !n.includes(".")) return EXT_LANGUAGE[n]
  for (const ext of extensionsOf(n)) if (EXT_LANGUAGE[ext]) return EXT_LANGUAGE[ext]
  return undefined
}

function lookup(theme: IconThemeJson, light: boolean, key: keyof IconThemeAssociations, name?: string): string | undefined {
  const layers = light && theme.light ? [theme.light, theme] : [theme]
  for (const layer of layers) {
    const v = layer[key]
    if (v === undefined) continue
    if (typeof v === "string") {
      if (name === undefined) return v
      continue
    }
    if (name !== undefined && Object.prototype.hasOwnProperty.call(v, name)) return v[name]
  }
  return undefined
}

/** 按 VS Code 的规则把名字解析成主题里的图标 id; 主题连默认图标都没有时 id 为 "" */
export function resolveIcon(theme: IconThemeJson, path: string, opts: ResolveIconOptions = {}): ResolvedIcon {
  const name = baseName(path)
  const light = !!opts.light
  if (opts.folder) {
    const named = opts.open
      ? (lookup(theme, light, "folderNamesExpanded", name) ?? lookup(theme, light, "folderNames", name))
      : lookup(theme, light, "folderNames", name)
    if (named) return { id: named, match: "name" }
    const fallback = opts.open ? (lookup(theme, light, "folderExpanded") ?? lookup(theme, light, "folder")) : lookup(theme, light, "folder")
    return { id: fallback ?? "", match: "default" }
  }
  const byName = lookup(theme, light, "fileNames", name)
  if (byName) return { id: byName, match: "name" }
  for (const ext of extensionsOf(name)) {
    const byExt = lookup(theme, light, "fileExtensions", ext)
    if (byExt) return { id: byExt, match: "extension" }
  }
  const lang = opts.languageId ?? languageOf(name)
  const byLang = lang ? lookup(theme, light, "languageIds", lang) : undefined
  if (byLang) return { id: byLang, match: "language" }
  return { id: lookup(theme, light, "file") ?? "", match: "default" }
}

/**
 * HX-UI 的语义种类 -> 去主题里查的代表名字, 按顺序试, 第一个按名字 (而不是扩展名或默认) 命中的胜出,
 * 都没有时用最后一个的结果 (file / folder 就是主题的默认图标). "lang:<id>" 表示按语言 id 查. 这样换一套主题, 种类照样落到那套主题自己的图标上.
 */
export const KIND_PROBES: { file: Readonly<Record<string, readonly string[]>>; folder: Readonly<Record<string, readonly string[]>> } = {
  file: {
    skill: ["SKILL.md"],
    memory: ["MEMORY.md", "memory.json", "lang:context"],
    wiki: ["wiki.md", "x.md"],
    context: ["AGENTS.md", "CLAUDE.md", "instructions.md"],
    rules: ["AGENTS.md", "CLAUDE.md", "instructions.md"],
    readme: ["README.md"], license: ["LICENSE"], package: ["package.json"], docker: ["Dockerfile"], git: [".gitignore"], env: [".env"],
    lock: ["x.lock"], markdown: ["x.md"], mdx: ["x.mdx"], json: ["x.json"], yaml: ["x.yaml"], toml: ["x.toml"], text: ["x.txt"],
    ts: ["x.ts"], js: ["x.js"], tsx: ["x.tsx"], jsx: ["x.jsx"], css: ["x.css"], scss: ["x.scss"], html: ["x.html"], svg: ["x.svg"], image: ["x.png"],
    python: ["x.py"], shell: ["x.sh"], rust: ["x.rs"], go: ["x.go"], java: ["x.java"], kotlin: ["x.kt"], c: ["x.c"], cpp: ["x.cpp"], header: ["x.h"], sql: ["x.sql"],
    file: [""],
  },
  folder: {
    skills: ["skills"], skill: ["skills"],
    memory: ["memory", "memories", "context"],
    wiki: ["wiki", "docs"],
    context: ["rules", "context"], rules: ["rules", "context"],
    claude: [".claude"], ".claude": [".claude"],
    src: ["src"], docs: ["docs"], test: ["tests", "test"], tests: ["tests"], github: [".github"], ".github": [".github"],
    node_modules: ["node_modules"], assets: ["assets"],
    folder: [""],
  },
}

/** resolveIcon 加上语义种类: kind 认识时按 KIND_PROBES 查, 不认识时退回按名字 */
export function resolveFileIcon(theme: IconThemeJson, name: string, opts: ResolveIconOptions & { kind?: string } = {}): ResolvedIcon {
  const probes = opts.kind ? (opts.folder ? KIND_PROBES.folder : KIND_PROBES.file)[opts.kind.toLowerCase()] : undefined
  if (!probes) return resolveIcon(theme, name, opts)
  let last: ResolvedIcon = { id: "", match: "default" }
  for (const probe of probes) {
    last = probe.startsWith("lang:")
      ? resolveIcon(theme, "", { ...opts, languageId: probe.slice(5) })
      : resolveIcon(theme, probe, opts)
    if (last.match === "name" || (probe.startsWith("lang:") && last.match === "language")) return last
  }
  return last
}
