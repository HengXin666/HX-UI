// ChatGPT replica: reference, viewports and the states scripts/parity shoots
import type { LandingManifest } from "../manifest";

const clickButton = (name: string, exact = true) => ({ click: { role: "button" as const, name, exact } });
const clickItem = (name: string) => ({ click: { role: "menuitem" as const, name, exact: true } });
const openChat = clickButton("快速排序与归并排序对比");
const profile = clickButton("打开个人资料菜单");

export const manifest: LandingManifest = {
  slug: "chatgpt",
  title: "ChatGPT",
  reference: { url: "https://chatgpt.com", version: "web, signed out, zh-CN", captured: "2026-12-16" },
  load: () => import("./index"),
  ready: "[data-slot=prompt-input]",
  viewports: [
    { width: 1440, height: 900 },
    { width: 820, height: 900 },
    { width: 390, height: 844 },
  ],
  themes: ["light", "dark"],
  states: [
    { id: "shell", path: "/" },
    { id: "sidebar-collapsed", path: "/", steps: [clickButton("关闭边栏")], minWidth: 768 },
    { id: "attach-menu", path: "/", steps: [clickButton("添加文件等")] },
    { id: "dictating", path: "/", steps: [clickButton("听写")] },
    { id: "voice-mode", path: "/", steps: [clickButton("使用语音")] },
    { id: "temporary", path: "/", steps: [clickButton("开启临时聊天")] },
    { id: "model-menu", path: "/", steps: [clickButton("模型选择器", false)] },
    { id: "upgrade", path: "/", steps: [clickButton("免费获取 Plus")], minWidth: 768 },
    { id: "keys-dialog", path: "/", steps: [{ press: "Control+Slash" }] },
    { id: "search-dialog", path: "/", steps: [{ press: "Control+k" }] },
    { id: "profile-menu", path: "/", steps: [profile], minWidth: 768 },
    { id: "login-dialog", path: "/", steps: [profile, clickItem("退出登录")], minWidth: 768 },
    { id: "settings-tab-0", path: "/", steps: [profile, clickItem("设置")], minWidth: 768 },
    { id: "chat-done", path: "/", steps: [openChat], minWidth: 768 },
    { id: "chat-share", path: "/", steps: [openChat, clickButton("分享")], minWidth: 768 },
    { id: "chat-more-menu", path: "/", steps: [openChat, clickButton("更多操作")], minWidth: 768 },
    { id: "chat-regen-menu", path: "/", steps: [openChat, clickButton("重试")], minWidth: 768 },
  ],
};
