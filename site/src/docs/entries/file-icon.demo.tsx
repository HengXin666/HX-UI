import * as React from "react";
import { FileIcon } from "@/components/ui/file-icon";
import { Tree, type TreeNode } from "@/components/ui/tree";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";

/** 常见文件: [名字, kind?] */
const FILES: [string, string?][] = [
  ["App.tsx"], ["index.ts"], ["index.d.ts"], ["vite.config.mjs"], ["Button.jsx"], ["main.py"], ["lib.rs"], ["server.go"], ["Main.java"], ["App.kt"],
  ["engine.cpp"], ["util.h"], ["deploy.sh"], ["schema.sql"], ["theme.css"], ["base.scss"], ["index.html"], ["logo.svg"], ["cover.webp"], ["intro.mdx"],
  ["guide.md"], ["notes.txt"], ["tsconfig.json"], ["ci.yml"], ["pyproject.toml"], ["package.json"], ["pnpm-lock.yaml"], ["Cargo.lock"], [".env.local"], [".gitignore"],
  ["Dockerfile"], ["README.md"], ["LICENSE"], ["data.bin"], ["SKILL.md"], ["AGENTS.md"], ["MEMORY.md", "memory"], ["onboarding.md", "wiki"], ["frontend.md", "rules"],
];
/** 常见目录: [名字, kind?] */
const FOLDERS: [string, string?][] = [
  ["src"], ["components"], ["docs"], ["tests"], [".github"], ["node_modules"], ["assets"], ["images"], ["scripts"], ["packages"],
  [".claude"], ["skills"], ["memory", "memory"], ["wiki", "wiki"], ["rules"], ["prompts"], [".cursor"], ["whatever"],
];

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
  d("memory", [f("memory/MEMORY.md", "memory"), f("memory/2026-12-28.md", "memory")], "memory"),
  d("wiki", [f("wiki/onboarding.md", "wiki"), f("wiki/deploy.md", "wiki"), d("wiki/images", [f("wiki/images/arch.svg"), f("wiki/images/flow.png")])], "wiki"),
  d("rules", [f("rules/AGENTS.md"), f("rules/frontend.md", "rules")]),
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
        {FILES.map(([name, kind]) => (
          <Cell key={name} size={size} label={kind ? `${name} · ${kind}` : name} icon={<FileIcon name={name} kind={kind} size={size} />} />
        ))}
      </div>
      <div className={cols}>
        {FOLDERS.map(([name, kind]) => (
          <Cell
            key={name}
            size={size}
            label={`${name}/`}
            icon={
              <span className="flex items-center gap-1">
                <FileIcon name={name} kind={kind} folder size={size} />
                <FileIcon name={name} kind={kind} folder open size={size} />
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
