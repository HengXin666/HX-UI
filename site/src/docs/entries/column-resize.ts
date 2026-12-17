import type { DocEntry } from "../types";

export const columnResize: DocEntry = {
  slug: "column-resize",
  name: "useColumnWidths",
  en: "Column resize",
  title: "可拖列宽",
  section: "ui",
  group: "展示",
  description:
    "网格或表格的每一列拖表头右边缘改宽：双击列边按最宽的格子自适应，聚焦后方向键微调 (Shift 一大步, Home 回默认, Enter 自适应)，宽度按浏览器存进 localStorage，有重置。所有行读同一个 --hx-cols 变量，多层缩进的树也对齐。弹性列拖过就变固定宽，末尾补填充轨道。拖动用 pointer capture + rAF 直接改变量，行不重渲染。",
  file: "src/components/ui/column-resize.tsx",
  importFrom: "@/components/ui/column-resize",
  demo: () => import("./column-resize.demo"),
  source: () => import("@/components/ui/column-resize.tsx?raw").then((m) => m.default),
  defaults: { persist: true, indent: true },
  componentDefaults: {},
  demoOnly: ["indent"],
  controls: [
    { type: "toggle", key: "persist", label: "存进 localStorage" },
    { type: "toggle", key: "indent", label: "会话行缩进" },
  ],
  usage: (v) =>
    `import { ColumnResizeHandle, useColumnWidths } from "@/components/ui/column-resize";\n\nconst COLUMNS = [\n  { id: "state", width: 72, min: 56 },\n  { id: "title", flex: true, min: 160 },\n  { id: "last", width: 72, min: 56 },\n];\n\nexport function Sessions({ rows }: { rows: Row[] }) {\n  const cols = useColumnWidths({ columns: COLUMNS${v.persist ? `, storageKey: "app.sessions.cols"` : ""} });\n  const row = "grid gap-x-3 [grid-template-columns:var(--hx-cols)]";\n  return (\n    <div ref={cols.rootRef} style={cols.style}>\n      <div className={row}>\n        {COLUMNS.map((c) => (\n          <span key={c.id} data-col={c.id} className="relative truncate">\n            {c.id}\n            <ColumnResizeHandle {...cols.handle(c.id)} />\n          </span>\n        ))}\n      </div>\n      {rows.map((r) => (\n        <div key={r.id} className={row}>\n          <span data-col="state">{r.state}</span>\n          <span data-col="title" className="truncate" title={r.title}>{r.title}</span>\n          <span data-col="last">{r.last}</span>\n        </div>\n      ))}\n      {cols.custom && <button onClick={cols.reset}>重置列宽</button>}\n    </div>\n  );\n}\n`,
  props: [
    { name: "columns", type: "ColumnSpec[]", description: "列: id, width (默认宽), min, max, flex (没拖过时占剩余空间), resizable: false (工具列不给把手)。" },
    { name: "storageKey", type: "string", description: "给了就按浏览器存; 不给只在内存。" },
    { name: "storage", type: "ColumnStorage", default: "localStorage", description: "换成 sessionStorage 或自己的实现。" },
    { name: "返回 rootRef / style", type: "Ref / CSSProperties", description: "挂在容器上; style 带 --hx-cols, 行写 grid-template-columns: var(--hx-cols)。" },
    { name: "返回 handle(id, label?)", type: "ColumnResizeHandleProps", description: "展开到 <ColumnResizeHandle /> 上; 表头格子要 relative, 每个格子标 data-col。" },
    { name: "返回 custom / reset / setWidth", type: "boolean / () => void / (id, px?) => void", description: "有没有拖过, 全部重置, 改一列 (undefined 回默认)。" },
    { name: "ColumnResizeHandle gap", type: "number", default: "12", description: "列间距, 把手居中在间隙里。" },
  ],
};
