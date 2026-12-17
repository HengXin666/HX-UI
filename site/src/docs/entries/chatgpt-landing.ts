import type { DocEntry } from "../types";

export const chatgptLanding: DocEntry = {
  slug: "chatgpt-landing",
  name: "ChatGPTPage",
  en: "ChatGPT",
  title: "ChatGPT 对话页",
  section: "pages",
  group: "AI 产品",
  description:
    "照 chatgpt.com 复刻的整页对话界面, 全部由 @hx/ui 组件拼成: 可折叠的侧栏 (新聊天, 搜索, 项目, 历史记录的分享 / 重命名 / 移至项目 / 归档 / 删除), 模型选择, 临时聊天, 输入框 (加号菜单, 工具, 听写, 语音模式, 多行增高, 发送 / 停止), 流式回答, 代码块与表格, 消息操作 (复制, 赞 / 踩, 朗读, 分享, 重试, 分支, 编辑), 分享, 设置, 套餐, 登录, 搜索聊天, 快捷键, 提示与轻提示; 浅色与深色都用 ChatGPT 自己的灰阶, 深色不是纯黑",
  file: "site/src/landing/chatgpt/page.tsx",
  importFrom: "site/src/landing/chatgpt",
  demo: () => import("./chatgpt-landing.demo"),
  source: () => import("../../landing/chatgpt/page.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 720,
  remountOnChange: false,
  fullPage: { label: "ChatGPT 对话页", load: () => import("../../landing/chatgpt") },
  defaults: {},
  componentDefaults: {},
  controls: [],
  usage: () => `// 整页: #/landing/chatgpt (同 #/pages/chatgpt-landing/full)
// 快捷键: Ctrl+Shift+O 新聊天, Ctrl+K 搜索聊天, Ctrl+Shift+S 切换边栏, Ctrl+/ 快捷键, Shift+Esc 聚焦输入框
// 配色: site/src/landing/chatgpt/tokens.css, 对照表: docs/refs/chatgpt.md
import { ChatGPTPage } from "./landing/chatgpt/page";`,
  props: [],
};
