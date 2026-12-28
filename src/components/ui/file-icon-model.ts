/** FileIcon 的纯模型: 文件名 / 目录名 -> 图标种类与色相. 不带 "use client", 服务端和脚本都能用 */

/** 色相: 每个对应一个主题变量 --hx-file-icon-<hue> */
export type FileIconHue = "blue" | "sky" | "teal" | "green" | "yellow" | "amber" | "orange" | "red" | "pink" | "purple" | "brand" | "gray" | "folder"

export type FileKind =
  | "file" | "text" | "markdown" | "mdx" | "json" | "yaml" | "toml"
  | "ts" | "js" | "tsx" | "jsx" | "css" | "scss" | "html" | "svg" | "image"
  | "python" | "shell" | "rust" | "go" | "java" | "kotlin" | "c" | "cpp" | "header" | "sql"
  | "lock" | "env" | "git" | "docker" | "package" | "readme" | "license"
  | "skill" | "memory" | "wiki" | "context"

export type FolderKind =
  | "folder" | "skills" | "memory" | "wiki" | "context" | "claude"
  | "src" | "docs" | "test" | "github" | "node_modules" | "assets"

export interface FileIconSpec {
  folder: boolean
  kind: FileKind | FolderKind
  /** 主色 */
  hue: FileIconHue
  /** 点缀色 (如 Python 的尾巴, 技能的闪电) */
  accent?: FileIconHue
  /** 可读的类型名, 用作默认的 title */
  label: string
}

/** 每个色相的颜色: 主题变量, 退回到基础令牌. 彩色向前景色混一点, 亮色下更深, 暗色下更亮 */
export const FILE_ICON_COLORS: Record<FileIconHue, string> = {
  blue: "var(--hx-file-icon-blue, color-mix(in oklab, var(--spectrum-6) 90%, var(--foreground)))",
  sky: "var(--hx-file-icon-sky, color-mix(in oklab, var(--spectrum-5) 78%, var(--foreground)))",
  teal: "var(--hx-file-icon-teal, color-mix(in oklab, var(--chart-2) 86%, var(--foreground)))",
  green: "var(--hx-file-icon-green, color-mix(in oklab, color-mix(in oklab, var(--spectrum-4) 60%, var(--chart-5)) 86%, var(--foreground)))",
  yellow: "var(--hx-file-icon-yellow, color-mix(in oklab, color-mix(in oklab, var(--spectrum-3) 62%, var(--spectrum-2)) 80%, var(--foreground)))",
  amber: "var(--hx-file-icon-amber, color-mix(in oklab, var(--warning) 84%, var(--foreground)))",
  orange: "var(--hx-file-icon-orange, color-mix(in oklab, var(--spectrum-2) 90%, var(--foreground)))",
  red: "var(--hx-file-icon-red, color-mix(in oklab, var(--spectrum-1) 92%, var(--foreground)))",
  pink: "var(--hx-file-icon-pink, color-mix(in oklab, var(--chart-4) 92%, var(--foreground)))",
  purple: "var(--hx-file-icon-purple, color-mix(in oklab, var(--spectrum-7) 92%, var(--foreground)))",
  brand: "var(--hx-file-icon-brand, var(--brand))",
  gray: "var(--hx-file-icon-gray, var(--muted-foreground))",
  folder: "var(--hx-file-icon-folder, color-mix(in oklab, var(--brand) 42%, var(--muted-foreground)))",
}

type Def = [hue: FileIconHue, label: string, accent?: FileIconHue]

export const FILE_KINDS: Record<FileKind, Def> = {
  file: ["gray", "文件"],
  text: ["gray", "纯文本"],
  markdown: ["sky", "Markdown"],
  mdx: ["yellow", "MDX"],
  json: ["yellow", "JSON"],
  yaml: ["pink", "YAML"],
  toml: ["amber", "TOML"],
  ts: ["blue", "TypeScript"],
  js: ["yellow", "JavaScript"],
  tsx: ["sky", "TSX"],
  jsx: ["yellow", "JSX"],
  css: ["purple", "CSS"],
  scss: ["pink", "SCSS"],
  html: ["orange", "HTML"],
  svg: ["amber", "SVG"],
  image: ["teal", "图片"],
  python: ["blue", "Python", "yellow"],
  shell: ["green", "Shell"],
  rust: ["orange", "Rust"],
  go: ["sky", "Go"],
  java: ["red", "Java"],
  kotlin: ["purple", "Kotlin", "orange"],
  c: ["blue", "C"],
  cpp: ["blue", "C++", "pink"],
  header: ["purple", "C 头文件"],
  sql: ["pink", "SQL"],
  lock: ["gray", "锁文件", "amber"],
  env: ["yellow", "环境变量"],
  git: ["red", "Git"],
  docker: ["blue", "Docker"],
  package: ["red", "包清单", "amber"],
  readme: ["blue", "README"],
  license: ["amber", "许可证"],
  skill: ["purple", "技能", "yellow"],
  memory: ["teal", "记忆"],
  wiki: ["brand", "Wiki"],
  context: ["amber", "规则"],
}

export const FOLDER_KINDS: Record<FolderKind, Def> = {
  folder: ["folder", "目录"],
  skills: ["purple", "技能目录", "yellow"],
  memory: ["teal", "记忆目录"],
  wiki: ["brand", "Wiki 目录"],
  context: ["amber", "规则目录"],
  claude: ["orange", ".claude"],
  src: ["blue", "源码目录"],
  docs: ["sky", "文档目录"],
  test: ["green", "测试目录"],
  github: ["gray", ".github"],
  node_modules: ["gray", "依赖目录"],
  assets: ["pink", "资源目录"],
}

const EXT: Record<string, FileKind> = {
  md: "markdown", markdown: "markdown", mdown: "markdown", mdx: "mdx",
  txt: "text", text: "text", log: "text", rst: "text",
  json: "json", jsonc: "json", json5: "json", jsonl: "json", ndjson: "json",
  yaml: "yaml", yml: "yaml", toml: "toml", ini: "toml", cfg: "toml", conf: "toml",
  ts: "ts", mts: "ts", cts: "ts", tsx: "tsx",
  js: "js", mjs: "js", cjs: "js", jsx: "jsx",
  css: "css", pcss: "css", scss: "scss", sass: "scss", less: "scss",
  html: "html", htm: "html", xhtml: "html", vue: "html", svelte: "html",
  svg: "svg",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", avif: "image", bmp: "image", ico: "image", heic: "image",
  py: "python", pyi: "python", ipynb: "python",
  sh: "shell", bash: "shell", zsh: "shell", fish: "shell", ps1: "shell", bat: "shell", cmd: "shell",
  rs: "rust", go: "go", java: "java", kt: "kotlin", kts: "kotlin",
  c: "c", cc: "cpp", cpp: "cpp", cxx: "cpp", "c++": "cpp", hpp: "header", hh: "header", hxx: "header", h: "header",
  sql: "sql", sqlite: "sql", db: "sql", prisma: "sql",
  lock: "lock", lockb: "lock",
  env: "env", dockerfile: "docker",
}

const NAMES: Record<string, FileKind> = {
  "skill.md": "skill",
  "memory.md": "memory",
  "agents.md": "context", "claude.md": "context", "rules.md": "context", "gemini.md": "context", ".cursorrules": "context", ".windsurfrules": "context",
  "package.json": "package",
  "package-lock.json": "lock", "pnpm-lock.yaml": "lock", "yarn.lock": "lock", "bun.lock": "lock", "cargo.lock": "lock", "poetry.lock": "lock", "uv.lock": "lock", "go.sum": "lock",
  ".gitignore": "git", ".gitattributes": "git", ".gitmodules": "git", ".gitkeep": "git", ".git": "git",
  dockerfile: "docker", ".dockerignore": "docker", "docker-compose.yml": "docker", "docker-compose.yaml": "docker", "compose.yml": "docker", "compose.yaml": "docker",
  license: "license", licence: "license", copying: "license", notice: "license",
}

const FOLDERS: Record<string, FolderKind> = {
  skills: "skills", ".skills": "skills",
  memory: "memory", memories: "memory", ".memory": "memory",
  wiki: "wiki", ".wiki": "wiki", knowledge: "wiki",
  context: "context", rules: "context", ".rules": "context", ".cursor": "context", ".agents": "context",
  ".claude": "claude",
  src: "src", lib: "src", source: "src",
  docs: "docs", doc: "docs", documentation: "docs",
  test: "test", tests: "test", __tests__: "test", spec: "test", specs: "test", e2e: "test",
  ".github": "github", ".gitlab": "github",
  node_modules: "node_modules", vendor: "node_modules",
  assets: "assets", images: "assets", image: "assets", img: "assets", icons: "assets", static: "assets", public: "assets",
}

const isFileKind = (k: string): k is FileKind => Object.hasOwn(FILE_KINDS, k)
const isFolderKind = (k: string): k is FolderKind => Object.hasOwn(FOLDER_KINDS, k)

/** 路径的最后一段, 去掉结尾的 / 或 \ */
export function baseName(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, "")
  return trimmed.slice(Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\")) + 1)
}

/** 只按文件名判断种类 */
export function fileKindOf(name: string): FileKind {
  const n = baseName(name).toLowerCase()
  if (NAMES[n]) return NAMES[n]
  if (/^readme(\.|$)/.test(n)) return "readme"
  if (/^(license|licence|copying)(\.|$)/.test(n)) return "license"
  if (/^\.env(\.|$)/.test(n) || n.endsWith(".env")) return "env"
  if (/^dockerfile(\.|$)/.test(n) || n.endsWith(".dockerfile")) return "docker"
  const dot = n.lastIndexOf(".")
  return (dot > 0 ? EXT[n.slice(dot + 1)] : undefined) ?? "file"
}

/** 只按目录名判断种类 */
export function folderKindOf(name: string): FolderKind {
  return FOLDERS[baseName(name).toLowerCase()] ?? "folder"
}

export interface FileIconOptions {
  folder?: boolean
  /** 直接指定种类, 优先于名字; 不认识时退回按名字判断 */
  kind?: string
}

/** 文件名 / 目录名 / 路径 -> 图标种类, 色相与类型名 */
export function fileIconOf(name: string, opts: FileIconOptions = {}): FileIconSpec {
  const folder = !!opts.folder
  const k = opts.kind?.toLowerCase().replace(/^\./, "")
  if (folder) {
    const kind = k && isFolderKind(k) ? k : k === "skill" ? "skills" : k === "rules" ? "context" : folderKindOf(name)
    const [hue, label, accent] = FOLDER_KINDS[kind]
    return { folder, kind, hue, label, accent }
  }
  const kind = k && isFileKind(k) ? k : k === "rules" ? "context" : fileKindOf(name)
  const [hue, label, accent] = FILE_KINDS[kind]
  return { folder, kind, hue, label, accent }
}
