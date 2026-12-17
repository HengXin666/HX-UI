// Multica replica: reference, viewports and the states scripts/parity shoots
import type { LandingManifest } from "../manifest";

const clickButton = (name: string, exact?: boolean) => ({ click: { role: "button" as const, name, exact } });

export const manifest: LandingManifest = {
  slug: "multica",
  title: "Multica",
  reference: { url: "https://multica.ai", version: "v0.16.0 self-hosted, zh-Hans", captured: "2026-12-15" },
  load: () => import("./index"),
  ready: "main[aria-label=Multica]",
  viewports: [
    { width: 1440, height: 900 },
    { width: 820, height: 900 },
    { width: 390, height: 844 },
  ],
  themes: ["light", "dark"],
  states: [
    { id: "issues", path: "/issues" },
    { id: "issues-list", path: "/issues?layout=list" },
    { id: "issue", path: "/issues/NW-20" },
    { id: "inbox", path: "/inbox" },
    { id: "projects", path: "/projects" },
    { id: "agents", path: "/agents?scope=mine" },
    { id: "squads", path: "/squads" },
    { id: "skills", path: "/skills" },
    { id: "runtimes", path: "/runtimes" },
    { id: "members", path: "/members" },
    { id: "autopilots", path: "/autopilots" },
    { id: "my-issues", path: "/my-issues" },
    { id: "docs", path: "/docs" },
    { id: "chat-new", path: "/chat" },
    { id: "settings", path: "/settings/profile" },
    { id: "settings-appearance", path: "/settings/appearance" },
    { id: "command-palette", path: "/issues", steps: [{ press: "Control+k" }] },
    { id: "create-issue-manual", path: "/issues", steps: [clickButton("新建任务")] },
    { id: "issues-filter-menu", path: "/issues", steps: [clickButton("筛选")] },
    { id: "issues-display-menu", path: "/issues", steps: [clickButton("显示设置")] },
    { id: "picker-status", path: "/issues/NW-20", steps: [clickButton("状态", true)], minWidth: 1024 },
  ],
};
