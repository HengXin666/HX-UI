import * as React from "react";
import { FileIcon, FILE_KINDS, FOLDER_KINDS, type FileKind, type FolderKind } from "@/components/ui/file-icon";
import { Tree, type TreeNode } from "@/components/ui/tree";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";

/** 每个种类挑一个代表文件名, 网格里显示 */
const SAMPLE: Record<FileKind, string> = {
  file: "data.bin", text: "notes.txt", markdown: "guide.md", mdx: "intro.mdx", json: "tsconfig.json", yaml: "ci.yml", toml: "pyproject.toml",
  ts: "index.ts", js: "vite.config.mjs", tsx: "App.tsx", jsx: "Button.jsx", css: "theme.css", scss: "base.scss", html: "index.html", svg: "logo.svg", image: "cover.webp",
  python: "main.py", shell: "deploy.sh", rust: "lib.rs", go: "server.go", java: "Main.java", kotlin: "App.kt", c: "util.c", cpp: "engine.cpp", header: "util.h", sql: "schema.sql",
  lock: "pnpm-lock.yaml", env: ".env.local", git: ".gitignore", docker: "Dockerfile", package: "package.json", readme: "README.md", license: "LICENSE",
  skill: "SKILL.md", memory: "MEMORY.md", wiki: "onboarding.md", context: "AGENTS.md",
};
const FOLDER_SAMPLE: Record<FolderKind, string> = {
  folder: "packages", skills: "skills", memory: "memory", wiki: "wiki", context: "rules", claude: ".claude",
  src: "src", docs: "docs", test: "tests", github: ".github", node_modules: "node_modules", assets: "assets",
};
/** 只能靠 kind 认出来的 (wiki 页没有固定文件名) */
const KIND_ONLY = new Set<string>(["wiki"]);

const f = (path: string, kind?: string): TreeNode => {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return { id: path, label: name, icon: <FileIcon name={name} kind={kind} /> };
};
const d = (path: string, children: TreeNode[], kind?: string): TreeNode => {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return { id: path, label: name, icon: <FileIcon name={name} kind={kind} folder />, iconExpanded: <FileIcon name={name} kind={kind} folder open />, children };
};

/** HX-AIOA 作用域文件页: 一个作用域下的技能, 记忆, wiki 和规则 */
const NODES: TreeNode[] = [
  d(".claude", [d(".claude/skills", [d(".claude/skills/release", [f(".claude/skills/release/SKILL.md"), f(".claude/skills/release/bump.sh")])]), f(".claude/settings.json")]),
  d("memory", [f("memory/MEMORY.md"), f("memory/2026-12-28.md")]),
  d("wiki", [f("wiki/onboarding.md", "wiki"), f("wiki/deploy.md", "wiki"), d("wiki/images", [f("wiki/images/arch.svg"), f("wiki/images/flow.png")])]),
  d("rules", [f("rules/AGENTS.md"), f("rules/frontend.md", "context")]),
  d("src", [d("src/components", [f("src/components/FileTree.tsx"), f("src/components/file-tree.css")]), f("src/main.ts"), f("src/api.py")]),
  d("tests", [f("tests/scope.test.ts")]),
  d(".github", [d(".github/workflows", [f(".github/workflows/ci.yml")])]),
  d("node_modules", []),
  f(".env.example"), f(".gitignore"), f("Dockerfile"), f("package.json"), f("pnpm-lock.yaml"), f("README.md"), f("LICENSE"),
];
const OPEN = [".claude", ".claude/skills", ".claude/skills/release", "memory", "wiki", "rules", "src"];

function Cell({ icon, label, size }: { icon: React.ReactNode; label: string; size: number }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent/60" title={label}>
      <span className="flex shrink-0 items-center justify-center" style={{ minWidth: Math.max(size, 20) }}>{icon}</span>
      <span className="truncate font-mono text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

function Grid({ size }: { size: number }) {
  const cols = "grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-0.5";
  return (
    <div className="flex flex-col gap-3">
      <div className={cols}>
        {(Object.keys(FILE_KINDS) as FileKind[]).map((k) => (
          <Cell key={k} size={size} label={SAMPLE[k]} icon={<FileIcon name={SAMPLE[k]} kind={KIND_ONLY.has(k) ? k : undefined} size={size} title={FILE_KINDS[k][1]} />} />
        ))}
      </div>
      <div className={cols}>
        {(Object.keys(FOLDER_KINDS) as FolderKind[]).map((k) => (
          <Cell
            key={k}
            size={size}
            label={`${FOLDER_SAMPLE[k]}/`}
            icon={
              <span className="flex items-center gap-1">
                <FileIcon name={FOLDER_SAMPLE[k]} folder size={size} title={FOLDER_KINDS[k][1]} />
                <FileIcon name={FOLDER_SAMPLE[k]} folder open size={size} />
              </span>
            }
          />
        ))}
      </div>
    </div>
  );
}

function Pane({ dark, view, size, label }: { dark: boolean; view: string; size: number; label?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-1 flex-col gap-3 rounded-xl border bg-background p-3 text-foreground", dark && "dark")}>
      <div className="px-1 text-xs text-muted-foreground">{label ?? (dark ? "暗色" : "亮色")}</div>
      {view !== "tree" && <Grid size={size} />}
      {view !== "grid" && (
        <div className="rounded-lg border bg-card p-1.5">
          <Tree aria-label={`作用域文件 (${dark ? "暗色" : "亮色"})`} nodes={NODES} defaultExpanded={OPEN} size="sm" />
        </div>
      )}
    </section>
  );
}

/** 页面是不是暗色: 暗色页里画不出亮色, 只并排一栏 */
const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
const pageDark = () => document.documentElement.classList.contains("dark");

export default function FileIconDemo({ values }: DemoProps) {
  const size = Number(values.size) || 16;
  const view = String(values.view ?? "all");
  const dark = React.useSyncExternalStore(subscribe, pageDark, () => false);
  const both = values.theme !== "page" && !dark;
  return (
    <div className={cn("grid w-full gap-4 p-4", both && view === "tree" ? "md:grid-cols-2" : "")}>
      <Pane dark={false} view={view} size={size} label={both ? undefined : dark ? "暗色 (切到亮色主题可以亮暗并排)" : "亮色"} />
      {both && <Pane dark view={view} size={size} />}
    </div>
  );
}
