import type { DocEntry } from "../types";

export const optionSelect: DocEntry = {
  slug: "option-select",
  name: "OptionSelect",
  title: "选项数组选择器",
  section: "ui",
  group: "表单",
  description: "Select 的选项数组写法: 传 options 即可, 值可以是空串 (如「全部」) 或 number, onValueChange 回传原类型。Radix 不收空串, 组件内部用哨兵换掉, 调用方无感。选项带 group 时自动分组。放在 Field 里读 label / error / disabled, 键盘与 Select 相同。",
  file: "src/components/ui/option-select.tsx",
  importFrom: "@/components/ui/option-select",
  demo: () => import("./option-select.demo"),
  source: () => import("@/components/ui/option-select.tsx?raw").then((m) => m.default),
  defaults: { size: "default", grouped: true, disabled: false },
  componentDefaults: { size: "default" },
  controls: [
    { type: "select", key: "size", label: "尺寸", options: [{ value: "sm", label: "小" }, { value: "default", label: "中" }, { value: "lg", label: "大" }] },
    { type: "toggle", key: "grouped", label: "分组 (group)" },
    { type: "toggle", key: "disabled", label: "禁用" },
  ],
  usage: (v) => `import { Field } from "@/components/ui/field";
import { OptionSelect } from "@/components/ui/option-select";

const ACCOUNTS = [
  { value: "", label: "全部账号" },
  { value: "work", label: "hx@company.com"${v.grouped ? `, group: "工作"` : ""} },
  { value: "me", label: "hengxin@gmail.com"${v.grouped ? `, group: "个人"` : ""} },
];

export function AccountFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field label="账号"${v.disabled ? " disabled" : ""}>
      <OptionSelect options={ACCOUNTS} value={value} onValueChange={onChange}${v.size !== "default" ? ` size="${v.size}"` : ""} />
    </Field>
  );
}
`,
  props: [
    { name: "options", type: "{ value: V, label, disabled?, textValue?, group? }[]", description: "选项; V 为 string | number, \"\" 合法。" },
    { name: "value / defaultValue", type: "V | null", description: "受控 / 非受控值; null 为未选, 显示 placeholder。" },
    { name: "onValueChange", type: "(value: V) => void", description: "回传选项原值 (number 不会变成字符串)。" },
    { name: "placeholder / icon", type: "ReactNode", description: "未选提示; 触发器里值前的图标。" },
    { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "同 SelectTrigger。" },
    { name: "className / contentClassName", type: "string", default: '"w-full" / -', description: "触发器与弹层的类名。" },
    { name: "position", type: '"popper" | "item-aligned"', default: '"popper"', description: "弹层定位。" },
    { name: "disabled / required / open / onOpenChange / id / aria-label", type: "同 Select", description: "透传。" },
    { name: "toOptionKey / fromOptionKey / groupOptions", type: "纯函数", description: "@/components/ui/option-select-model, 值映射与分组。" },
  ],
  biz: {
    consumers: ["HengXin666/HX-Email"],
    why: "HX-Email 的筛选与设置表单全是 { value, label }[] 数据驱动, 且用 \"\" 表示「全部 / 未设置」、用 number 表示条数; Radix Select 拒收空串值, 每个消费方都得自己写哨兵映射 (HX-Email 已有一份 OptionSelect.tsx)。",
    issue: "HengXin666/HX-Email#48",
    promote: "第二个仓库要用就晋升为通用, 删掉 biz 字段即可",
    themeVars: [],
  },
};
