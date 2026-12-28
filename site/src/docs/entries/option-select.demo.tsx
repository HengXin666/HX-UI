import * as React from "react";
import { InboxIcon } from "lucide-react";
import { Field } from "@/components/ui/field";
import { OptionSelect, type SelectOption } from "@/components/ui/option-select";
import type { DemoProps } from "../types";
import { FormCard } from "./_form";

const ACCOUNTS: SelectOption[] = [
  { value: "", label: "全部账号" },
  { value: "work", label: "hx@company.com", group: "工作" },
  { value: "ops", label: "ops@company.com", group: "工作" },
  { value: "me", label: "hengxin@gmail.com", group: "个人" },
  { value: "old", label: "old@163.com (已停用)", group: "个人", disabled: true },
];
const PAGE_SIZES: SelectOption<number>[] = [20, 50, 100].map((n) => ({ value: n, label: `${n} 封 / 页` }));

/** HX-Email 邮件筛选: "" = 全部账号, 每页条数是 number */
export default function OptionSelectDemo({ values }: DemoProps) {
  const size = values.size as "sm" | "default" | "lg";
  const grouped = values.grouped !== false;
  const disabled = Boolean(values.disabled);
  const [account, setAccount] = React.useState("");
  const [pageSize, setPageSize] = React.useState(50);
  const accounts = grouped ? ACCOUNTS : ACCOUNTS.map(({ group: _g, ...o }) => o);
  return (
    <FormCard title="邮件筛选">
      <div className="grid gap-4">
        <Field label="账号" description="空串值代表全部账号。" disabled={disabled}>
          <OptionSelect options={accounts} value={account} onValueChange={setAccount} size={size} icon={<InboxIcon />} />
        </Field>
        <Field label="每页" disabled={disabled}>
          <OptionSelect options={PAGE_SIZES} value={pageSize} onValueChange={setPageSize} size={size} />
        </Field>
        <p className="font-mono text-xs text-muted-foreground">
          {JSON.stringify({ account, pageSize })}
        </p>
      </div>
    </FormCard>
  );
}
