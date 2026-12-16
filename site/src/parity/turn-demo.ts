/** The PARITY-A turn of the DSH 0.3 baseline (fake-llm.mjs scenario A) as HX-UI messages: reads four files and runs two commands in one program call, edits three files in parallel in the next */
import type { AgentMessage, AgentPart, ToolCallData } from "@/agent";

const CWD = "/tmp/dsh-parity-work";
const at = (m: number, s: number) => new Date(2026, 11, 16, 0, m, s).getTime();
const T0 = at(29, 40);

const todos = (a: string, b: string, c: string) => ({
  todos: [
    { content: "并行读取 4 个模块", status: a },
    { content: "并行修改 3 个文件", status: b },
    { content: "运行测试并汇总", status: c },
  ],
});

const FILES: Record<string, string[]> = {
  "src/alpha.ts": ["export function add(a: unknown, b: unknown) {", "  // @ts-expect-error loose input", "  return a + b", "}"],
  "src/beta.ts": ["export function request(url: string, { timeoutMs = 10 } = {}) {", "  return fetch(url, { signal: AbortSignal.timeout(timeoutMs) })", "}"],
  "src/gamma.ts": ['export const slug = (s: string) => s.trim().split(" ").join("-")'],
  "README.md": ["# parity-demo", "", "Tiny modules used to exercise parallel reads and edits."],
};

const readOutput = (p: string) => [`<path>${CWD}/${p}</path>`, "<type>file</type>", "<content>", ...FILES[p].map((l, i) => `${i + 1}: ${l}`), "", `(End of file - total ${FILES[p].length} lines)`, "</content>"].join("\n");

const sub = (id: string, name: string, args: Record<string, unknown>, output: string, start: number, end: number): ToolCallData => ({ id, name, status: "success", args, output, startedAt: start, endedAt: end });

const CODE_1 = `await tools.todo_write({ todos: [
  { content: "并行读取 4 个模块", status: "in_progress" },
  { content: "并行修改 3 个文件", status: "pending" },
  { content: "运行测试并汇总", status: "pending" },
] });
const [alpha, beta, gamma, readme, lines, names] = await Promise.all([
  tools.read({ file_path: "src/alpha.ts" }),
  tools.read({ file_path: "src/beta.ts" }),
  tools.read({ file_path: "src/gamma.ts" }),
  tools.read({ file_path: "README.md" }),
  tools.bash({ command: "sleep 5 && wc -l src/*.ts", description: "统计源文件行数" }),
  tools.bash({ command: "sleep 7 && grep -n export src/*.ts", description: "列出导出符号" }),
]);
inspect(lines.stdout?.text ?? lines);
inspect(names.stdout?.text ?? names);`;

const CODE_2 = `await tools.todo_write({ todos: [
  { content: "并行读取 4 个模块", status: "completed" },
  { content: "并行修改 3 个文件", status: "in_progress" },
  { content: "运行测试并汇总", status: "pending" },
] });
await Promise.all([
  tools.edit({ file_path: "src/alpha.ts", old_string: "return a + b", new_string: "return Number(a) + Number(b)" }),
  tools.edit({ file_path: "src/beta.ts", old_string: "timeoutMs = 10", new_string: "timeoutMs = 10_000" }),
  tools.edit({ file_path: "src/gamma.ts", old_string: "s.trim()", new_string: "s.trim().toLowerCase()" }),
]);
const test = await tools.bash({ command: "sleep 4 && node test.mjs", description: "运行测试" });
inspect(test.stdout?.text ?? test);`;

const CODE_3 = `await tools.todo_write({ todos: [
  { content: "并行读取 4 个模块", status: "completed" },
  { content: "并行修改 3 个文件", status: "completed" },
  { content: "运行测试并汇总", status: "completed" },
] });
inspect("done");`;

const WC = "  4 src/alpha.ts\n  3 src/beta.ts\n  1 src/gamma.ts\n  8 总计";
const GREP = 'src/alpha.ts:1:export function add(a: unknown, b: unknown) {\nsrc/beta.ts:1:export function request(url: string, { timeoutMs = 10 } = {}) {\nsrc/gamma.ts:1:export const slug = (s: string) => s.trim().split(" ").join("-")';

const call1: ToolCallData = {
  id: "call_1",
  name: "run_code",
  status: "success",
  args: { code: CODE_1, description: "并行读取模块并统计行数" },
  output: `${WC}\n${GREP}`,
  startedAt: at(29, 9),
  endedAt: at(29, 17),
  subCalls: [
    sub("call_1:ptc:0", "todo_write", todos("in_progress", "pending", "pending"), "Todos have been modified successfully.", at(29, 9), at(29, 9)),
    ...["src/alpha.ts", "src/beta.ts", "src/gamma.ts", "README.md"].map((p, i) => sub(`call_1:ptc:${i + 1}`, "read", { file_path: p }, readOutput(p), at(29, 9), at(29, 9))),
    sub("call_1:ptc:5", "bash", { command: "sleep 5 && wc -l src/*.ts", description: "统计源文件行数" }, WC, at(29, 9), at(29, 14)),
    sub("call_1:ptc:6", "bash", { command: "sleep 7 && grep -n export src/*.ts", description: "列出导出符号" }, GREP, at(29, 9), at(29, 16)),
  ],
};

const EDITS: [string, string, string][] = [
  ["src/alpha.ts", "return a + b", "return Number(a) + Number(b)"],
  ["src/beta.ts", "timeoutMs = 10", "timeoutMs = 10_000"],
  ["src/gamma.ts", "s.trim()", "s.trim().toLowerCase()"],
];

const call2: ToolCallData = {
  id: "call_2",
  name: "run_code",
  status: "success",
  args: { code: CODE_2, description: "并行修改三个文件并运行测试" },
  output: "ok   alpha\nok   beta\nok   gamma\n3/3 passed",
  startedAt: at(29, 21),
  endedAt: at(29, 27),
  subCalls: [
    sub("call_2:ptc:0", "todo_write", todos("completed", "in_progress", "pending"), "Todos have been modified successfully.", at(29, 21), at(29, 21)),
    ...EDITS.map(([p, o, n], i) => sub(`call_2:ptc:${i + 1}`, "edit", { file_path: p, old_string: o, new_string: n }, `The file ${CWD}/${p} has been updated successfully.`, at(29, 21), at(29, 21))),
    sub("call_2:ptc:4", "bash", { command: "sleep 4 && node test.mjs", description: "运行测试" }, "ok   alpha\nok   beta\nok   gamma\n3/3 passed", at(29, 21), at(29, 26)),
  ],
};

const call3: ToolCallData = {
  id: "call_3",
  name: "run_code",
  status: "success",
  args: { code: CODE_3, description: "标记计划完成" },
  output: "done",
  startedAt: at(29, 30),
  endedAt: at(29, 30),
  subCalls: [sub("call_3:ptc:0", "todo_write", todos("completed", "completed", "completed"), "Todos have been modified successfully.", at(29, 30), at(29, 30))],
};

export const FINAL_MARKDOWN = `## 改动摘要

三处问题都修好了, \`node test.mjs\` 全部通过 (3/3)。

- **src/alpha.ts**: 加法前把参数转成数字, 避免 \`"1" + 2\` 变成 \`"12"\`
- **src/beta.ts**: 默认超时从 \`10\` 毫秒改为 \`10_000\` 毫秒
- **src/gamma.ts**: \`slug()\` 先转小写再替换空白

| 文件 | 改动 | 测试 |
| --- | --- | --- |
| src/alpha.ts | 数字相加 | 通过 |
| src/beta.ts | 超时 10s | 通过 |
| src/gamma.ts | 小写 slug | 通过 |

\`\`\`ts
export function add(a: unknown, b: unknown) {
  return Number(a) + Number(b)
}
\`\`\`

> README 里的示例与实现一致, 没有改动。

需要的话我可以继续把这些改动同步到 \`lib/\`。`;

const reasoning = (id: string, text: string, s: number, e: number): AgentPart => ({ type: "reasoning", id, text, startedAt: at(29, s), endedAt: at(29, e) });

export const DEMO_PARTS: AgentPart[] = [
  { type: "context", id: "ctx-1", label: "runtime-context" },
  { type: "context", id: "ctx-2", label: "skill-catalog" },
  { type: "context", id: "ctx-3", label: "time-context" },
  reasoning("r1", "用户要我检查 src 下三个模块和 README, 修掉里面的小问题。先列计划, 然后用 Promise.all 一次读完四个文件, 同时跑两个慢一点的命令统计行数和导出符号, 这样一步就能拿到全部上下文。", 5, 8),
  { type: "text", id: "t1", text: "先列计划, 再并行读取四个文件, 同时统计行数和导出。" },
  { type: "tool", id: "call_1", call: call1 },
  reasoning("r2", "三个问题互不相关: alpha 的加法会拼接字符串, beta 的默认超时写成了 10 毫秒, gamma 的 slug 没有转小写。可以并行修改, 改完再跑一次测试。", 17, 20),
  { type: "text", id: "t2", text: "三处问题互不相关, 并行修改后跑测试。" },
  { type: "tool", id: "call_2", call: call2 },
  reasoning("r3", "测试通过, 更新计划收尾。", 27, 28),
  { type: "tool", id: "call_3", call: call3 },
  reasoning("r4", "整理结果: 列出每个文件的改动, 给一张表和关键代码。", 30, 31),
  { type: "text", id: "t3", text: FINAL_MARKDOWN },
];

export const DEMO_MESSAGES: AgentMessage[] = [
  { id: "u1", role: "user", status: "done", createdAt: T0, parts: [{ type: "text", id: "u1:text", text: "PARITY-A 检查 src 下三个模块和 README, 修掉里面的小问题, 改完跑测试" }] },
  { id: "a1", role: "assistant", status: "done", model: "deepseek-v4.1-flash", startedAt: T0, endedAt: T0 + 30_000, createdAt: T0, usage: { inputTokens: 73600, cachedInputTokens: 71680, outputTokens: 1700 }, parts: DEMO_PARTS },
];

export { CWD as DEMO_CWD };
