/**
 * 会话开头一轮已结束的历史 (数据为虚构, 场景取自 DSH 0.3 的 PTC 会话): 两条子 Agent 结束的上下文注入, 一段思考, 带行内代码的回复,
 * 一次程序调用 (run_code) 派出 16 个子调用: 三条命令, 查看团队任务, 读取 / 更新团队任务.
 */
import type { AgentEvent } from "@/agent";

const MSG = "m-history";

const THINK = `Teammates have finished (two sent messages, one left digest files). Their findings cross-check mine:

- the verifier confirmed the skill directory has no name prefix
- the bundle's discovery root is the package's own \`skills/\`
- activation goes through \`systemPrompt.context\`, not a hook script

One real-host check is left before the task board can close.`;

const REPLY = `Teammate reports cross-check my independent findings. Two members left full digests; verifier confirmed: **DSH declares no skill-directory name prefix** (so \`--discovery-name-prefix\` must not be passed), the bundle's discovery root is the package's own \`skills/\` (\`bundledSkillDir\`, canonical-source), activation is via \`systemPrompt.context\` not a hook script, and a profile restart + fresh session is required. Let me do one final optional real-host check and close the task board.`;

const CODE = `const checks = ["runtime-context-npx-root", "real-host-bootstrap-registration", "updater-host-tests"]
for (const description of checks) await bash({ description, command: \`npm run check:\${description}\` })
const { tasks } = await team_task_list({})
for (const task of tasks) {
  await team_task_get({ id: task.id })
  await team_task_update({ id: task.id, status: "completed" })
}`;

const TASKS = [
  { id: "t1", subject: "Aegis 仓库 DSH 宿主说明调研" },
  { id: "t2", subject: "本机 dsh 宿主环境取证" },
  { id: "t3", subject: "bootstrap 注册路径核对" },
];

const SUBAGENTS = ["7a2d339d-a38b-4c34-9a6a-0ef0d8ccb5a7", "952119d8-e366-48e4-8071-7aace0603a32"];

/** 历史这一轮的全部事件, 在回放开始时一次推完 */
export function historyTurn(): AgentEvent[] {
  const start = Date.now() - 6 * 60_000;
  const end = start + 3 * 60_000 + 12_000;
  let at = start;
  const tick = (ms: number) => (at += ms);
  const sub = (id: string, name: string, args: Record<string, unknown>, result: unknown): AgentEvent[] => [
    { type: "tool-sub-call", messageId: MSG, callId: "h-run", subCallId: id, name, args, status: "running", at: tick(400) },
    { type: "tool-sub-call", messageId: MSG, callId: "h-run", subCallId: id, status: "success", result, at: tick(1_600) },
  ];
  const commands = ["runtime-context-npx-root", "real-host-bootstrap-registration", "updater-host-tests"].flatMap((description, i) =>
    sub(`h-sh-${i}`, "bash", { description, command: `npm run check:${description}` }, { output: "ok", exitCode: 0 }),
  );
  const list = sub("h-list", "team_task_list", {}, JSON.stringify({ tasks: TASKS.map((t) => ({ ...t, status: "in_progress" })) }));
  const rows = [...TASKS, ...TASKS].flatMap((task, i) => [
    ...sub(`h-get-${i}`, "team_task_get", { id: task.id }, JSON.stringify({ ...task, status: "in_progress" })),
    ...sub(`h-update-${i}`, "team_task_update", { id: task.id, status: "completed" }, JSON.stringify({ ...task, status: "completed" })),
  ]);
  return [
    { type: "user-message", messageId: "u-history", text: "确认 Aegis 在真实宿主上的 bootstrap 注册, 然后关闭共享任务板", at: start - 2_000 },
    { type: "message-start", messageId: MSG, role: "assistant", model: "hx-opus", at: start },
    ...SUBAGENTS.map((id, i): AgentEvent => ({
      type: "context-injection",
      messageId: MSG,
      partId: `h-ctx-${i}`,
      label: "subagent-settled",
      summary: `Background subagent ${id} was stopped before it finished.`,
      text: `<subagent-settled id="${id}">\nBackground subagent ${id} was stopped before it finished. Its partial findings are in the team digest.\n</subagent-settled>`,
    })),
    { type: "reasoning-delta", messageId: MSG, partId: "h-think", delta: THINK, at: tick(1_000) },
    { type: "reasoning-end", messageId: MSG, partId: "h-think", at: tick(9_000) },
    { type: "text-delta", messageId: MSG, partId: "h-reply", delta: REPLY, at: tick(500) },
    { type: "text-end", messageId: MSG, partId: "h-reply" },
    { type: "tool-start", messageId: MSG, callId: "h-run", name: "run_code", at: tick(800) },
    { type: "tool-args", messageId: MSG, callId: "h-run", args: { description: "真实宿主 bootstrap 注册验证并关闭共享任务", code: CODE } },
    { type: "tool-status", messageId: MSG, callId: "h-run", status: "running", at: tick(200) },
    ...commands,
    ...list,
    ...rows,
    { type: "tool-result", messageId: MSG, callId: "h-run", result: "3 checks passed; 3 team tasks completed", status: "success", at: tick(500) },
    { type: "message-end", messageId: MSG, status: "done", at: end },
  ];
}
