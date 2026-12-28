/**
 * OptionSelect 值映射与分组 (option-select-model.ts).  Run: node scripts/option-select-check.ts
 */
import assert from "node:assert/strict";

const m = await import("../src/components/ui/option-select-model.ts");

const OPTS = [
  { value: "", label: "全部" },
  { value: "a", label: "A", group: "工作" },
  { value: "b", label: "B", group: "个人" },
  { value: "c", label: "C", group: "工作" },
];
const NUMS = [20, 50, 100].map((n) => ({ value: n, label: String(n) }));

let passed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${e instanceof Error ? (e.stack ?? e.message) : String(e)}`);
    process.exit(1);
  }
}

check("toOptionKey: \"\" 换哨兵, null 为未选 \"\", undefined 不受控, number 转串", () => {
  assert.equal(m.toOptionKey(""), m.EMPTY_OPTION_VALUE);
  assert.equal(m.toOptionKey(null), "");
  assert.equal(m.toOptionKey(undefined), undefined);
  assert.equal(m.toOptionKey(0), "0");
  assert.equal(m.toOptionKey("x"), "x");
});

check("fromOptionKey: 哨兵回到 \"\", number 保持类型, 未知 key 为 undefined", () => {
  assert.equal(m.fromOptionKey(OPTS, m.EMPTY_OPTION_VALUE), "");
  assert.equal(m.fromOptionKey(NUMS, "50"), 50);
  assert.equal(typeof m.fromOptionKey(NUMS, "50"), "number");
  assert.equal(m.fromOptionKey(OPTS, "zz"), undefined);
});

check("groupOptions: 按首次出现归组, 分散的同组合并, 无组在前", () => {
  const g = m.groupOptions(OPTS);
  assert.deepEqual(g.map((x) => x.group), [undefined, "工作", "个人"]);
  assert.deepEqual(g[1].options.map((o) => o.value), ["a", "c"]);
  assert.equal(m.groupOptions(NUMS).length, 1);
});

console.log(`\n${passed} checks passed`);
