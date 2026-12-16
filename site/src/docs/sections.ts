import type { SectionId } from "./types";

/**
 * 文档站三大块, 各有一个章节色 (思路来自 Shopify Editions):
 * 业务特化 = 条目带 biz 元数据的组件, 不按目录分, registry 把它们放到这里.
 * UI 组件 = 做产品用的基础件, 特效只是参数 (拓展包 @hx/ui/agent 是其中的 "Agent" 分组); 视觉组件 = 能当一屏主视觉的效果; 落地页 = 整页可拿走的成品.
 * 旧的独立分区 #/agent/* 已并入 UI 组件, router.ts 负责重定向.
 */
export interface Section {
  id: SectionId;
  no: string;
  title: string;
  en: string;
  color: string;
  band: string;
  blurb: string;
  /** 侧栏分组, 按这个顺序排; 业务特化的分组是消费方, 由 registry 算出 */
  groups: string[];
  /** 分区里还没有条目时的说明 */
  empty?: string;
}

export const SECTIONS: Section[] = [
  { id: "ui", no: "01", title: "UI 组件", en: "UI Components", color: "oklch(0.62 0.2 262)", band: "oklch(0.43 0.23 264)", blurb: "做产品用的基础件。动效和特效只是它们的一个参数。", groups: ["操作", "导航", "展示", "反馈", "表单", "数据", "图表", "3D", "编辑器", "Agent"] },
  { id: "visual", no: "02", title: "视觉组件", en: "Visual Components", color: "oklch(0.64 0.24 305)", band: "oklch(0.45 0.23 305)", blurb: "能撑起一屏主视觉的效果。宁缺毋滥。", groups: ["文字", "背景", "交互", "滚动", "卡片"] },
  { id: "pages", no: "03", title: "落地页", en: "Landing Pages", color: "oklch(0.7 0.18 45)", band: "oklch(0.52 0.18 38)", blurb: "完整的产品落地页，整页拿走就能改。", groups: ["金融", "AI 产品"] },
  { id: "biz", no: "04", title: "业务特化", en: "Business-specific", color: "oklch(0.66 0.13 175)", band: "oklch(0.44 0.09 180)", blurb: "只为某个仓库或品牌做的组件。照样只用令牌, 可主题化, 发版后消费方改用发布版; 用的人多了就晋升为通用。", groups: [], empty: "还没有业务特化组件" },
];

export const sectionOf = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
