import type { DocEntry } from "../types";

export const agentConversation: DocEntry = {
  slug: "conversation",
  name: "Conversation",
  title: "会话",
  section: "ui",
  group: "Agent",
  sub: "会话",
  description:
    "完整接入后的对话页面：开头一轮已结束的历史，接着一段从提问到回答的回放。对话行直接移植自 DeepSeek Harness 0.3 的开源前端（上下文注入、思考、工具调用树、过程分组、轮次头、运行状态，MIT）。流式输出照 DSH 0.3：结束的轮次以「已完成，用时 30秒」开头并折起过程，过程行（思考、工具调用、并行读取与编辑）收进以动词为标题的过程分组；生成中这些行平铺，底部是「深度求索中」。计划（TODO）按 oh-my-pi 的做法实时更新：大项下挂小项、可折叠、显示 x/y，当前项高亮，新完成的项划线扫过；完整计划只在输入框上方的计划面板里（可收起成一行，宽屏可固定到侧边），对话里每次更新留一行「更新任务清单」，展开看与上次清单相比的变化，不再重复画整张计划。编排者派出子 Agent 时，派发处出现编排框：默认是派生树——每个子 Agent 是一张完整卡片，从父节点长出来（宽时父在左、子在右，窄时竖向缩进），各自显示实时 tok/s，头部是子 Agent 合计；编排框能弹出成悬浮面板（停在右下角或侧边、可收起成小条），原位置留占位、点它放回。顶栏的子 Agent 切换器（学 DSH）列出主 Agent 与全部子 Agent 的状态与速率，切过去看该子 Agent 的完整会话（只读），一键回主 Agent；点卡片在侧栏看（手机上是全屏抽屉）。输入框控件栏右边是 Agent 客户端 / 模型下拉（菜单学 T3 Code），推理强度按 Codex 的做法与模型分开，是控件栏左边可直接拖的档位条（Alt+, / Alt+. 降升一档，只列当前模型支持的档位）；下方居中的是实时上下文 / 用量条。顶栏可切到「轨迹」账本与「上下文」检视器（照 dsh-context 的 Context 页排成卡片：上下文统计、Token 与耗时统计、当前上下文、每次请求的趋势与步骤简报、按类别折叠的上下文浏览，回放到后段会越过压缩线并自动压缩），用量条的上下文弹层也能点进去。",
  file: "src/agent/message.tsx",
  importFrom: "@hx/ui/agent",
  demo: () => import("./agent-conversation.demo"),
  source: () => import("@/agent/message.tsx?raw").then((m) => m.default),
  fullPage: { label: "完整会话", load: () => import("./agent-conversation.full") },
  bleed: true,
  stageHeight: 820,
  remountOnChange: false,
  defaults: { speed: 1, mode: "flat", orchestraView: "graph", codeTheme: "dark", singleTitle: true },
  componentDefaults: { mode: "grouped", orchestraView: "graph", codeTheme: "dark", singleTitle: false },
  demoOnly: ["speed"],
  presets: [
    { label: "详细", values: { speed: 1, mode: "flat", orchestraView: "graph", codeTheme: "dark", singleTitle: true } },
    { label: "分组", values: { speed: 1, mode: "grouped", orchestraView: "graph", codeTheme: "dark", singleTitle: true } },
    { label: "泳道", values: { speed: 1, mode: "grouped", orchestraView: "lanes", codeTheme: "dark", singleTitle: true } },
    { label: "逐条", values: { speed: 1, mode: "flat", orchestraView: "graph", codeTheme: "dark", singleTitle: true } },
    { label: "只看结论", values: { speed: 2, mode: "zen", orchestraView: "cards", codeTheme: "dark", singleTitle: true } },
  ],
  controls: [
    { type: "number", key: "speed", label: "倍速", min: 0.25, max: 4, step: 0.25, unit: "x" },
    { type: "select", key: "mode", label: "显示模式", options: [{ value: "grouped", label: "分组" }, { value: "flat", label: "逐条" }, { value: "hide-success", label: "隐藏成功的" }, { value: "zen", label: "只看结论" }] },
    { type: "select", key: "orchestraView", label: "编排框视图", options: [{ value: "graph", label: "关系图" }, { value: "lanes", label: "泳道" }, { value: "cards", label: "卡片墙" }] },
    { type: "toggle", key: "singleTitle", label: "每轮只留轮次头" },
    { type: "select", key: "codeTheme", label: "代码配色", options: [{ value: "dark", label: "One Dark Pro" }, { value: "auto", label: "跟随亮暗" }] },
  ],
  usage: (v) => `import {
  AgentContextView, AgentModelPicker, AgentProvider, AgentSwitcher, AgentThread, Conversation, EffortControl, IconButton,
  MessageList, OrchestraDock, textOfParts, threadMessages, type AgentMessage, PlanPanel, PromptInput, SessionMeter, SubagentConversation, effortsOf, findModel, useAgentStream,
} from "@hx/ui/agent";
import { Quote } from "lucide-react";

export function Chat() {
  const { messages, agents, push, busy } = useAgentStream();
  const [open, setOpen] = useState<string | null>(null);      // 侧栏里看的子 Agent
  const [viewing, setViewing] = useState<string | null>(null); // 顶栏切过去的子 Agent (null = 主 Agent)
  const [model, setModel] = useState({ client: "claude-code", model: "opus", effort: "high" });
  const [view, setView] = useState<"chat" | "context">("chat");
  const [draft, setDraft] = useState("");
  // 主线程最后一条用户消息变了 (发出新消息) 就回到底部; 离底 96px 以内都算在底部
  const lastUserId = [...threadMessages(messages, agents)].reverse().find((m) => m.role === "user")?.id;
  // 用户消息操作条里的 "引用": 把原文放进输入框 (draft 是 PromptInput 的受控值); 用 useCallback 保持引用
  const quote = useCallback((m: AgentMessage) => (
    <IconButton label="引用" onClick={() => setDraft((d) => \`> \${textOfParts(m.parts).replace(/\\n/g, "\\n> ")}\\n\\n\${d}\`)}><Quote /></IconButton>
  ), []);
  const levels = effortsOf(findModel(CLIENTS, model.client, model.model).model); // 当前模型支持的推理档位
  // 后端事件 (SSE / WebSocket) 转成 AgentEvent 推进来:
  //   文字 / 工具: text-delta, tool-start, tool-args-delta, tool-output-delta, tool-result ...
  //   计划: todo_write / update_plan 的快照 (todos 里 children 嵌套) 或 OMP 的 todo 操作, 不用额外事件
  //   用量: usage, usage-delta (子 Agent 嵌在 task 调用里时用 tool-child 包一层, 速率归给子 Agent)
  //   上下文: context (系统提示 / 工具定义 / 注入的大小, 窗口与压缩线), tool-result 的 tokens, compaction (压缩前后)
  //   子 Agent: { type: "tool-child", event: { type: "agent-spawn", agentId, parentAgentId, ... } }, agent-status ...
  return (
    <AgentProvider
      mode="${v.mode}"
      agents={agents}
      messages={messages}
      openAgentId={open}
      onOpenAgent={setOpen}${v.orchestraView !== "graph" ? `\n      orchestraView="${v.orchestraView}"` : ""}
      actions={{ onApprove, onDeny, onAnswer, onOpenFile }}
    >
      <header>
        <AgentSwitcher value={viewing} onValueChange={setViewing} />
      </header>
      {view === "context" ? (
        <AgentContextView agentId={viewing} onAgentChange={setViewing} />
      ) : viewing ? (
        <SubagentConversation agentId={viewing} onBack={() => setViewing(null)} />
      ) : (
        <Conversation
          followEnd={lastUserId}
          endBand={96}
          overlay={<OrchestraDock />}
          footer={
            <>
              <PlanPanel />
              <PromptInput value={draft} onValueChange={setDraft} busy={busy} onSubmit={send} onStop={stop}
                toolbar={<EffortControl levels={levels} value={model.effort} onValueChange={(effort) => setModel({ ...model, effort })} />}
                status={<AgentModelPicker clients={CLIENTS} value={model} onValueChange={setModel} />} />
              <SessionMeter messages={messages} agents={agents} onOpenContext={() => setView("context")} />
            </>
          }
        >
          {/* 派出子 Agent 的消息里自动出现编排框 (可弹出到 OrchestraDock); 待办调用只留一行变更, 完整计划在 PlanPanel */}
          <MessageList
            messages={messages}${v.singleTitle ? "\n            singleTitle" : ""}
            userActions={quote}
          />
        </Conversation>
      )}
      {open && <AgentThread agentId={open} onClose={() => setOpen(null)} />}
    </AgentProvider>
  );
}
`,
  themeVars: [
    { name: "--hx-agent-bubble", default: "DSH 令牌", description: "用户气泡底色" },
    { name: "--hx-agent-bubble-fg", default: "var(--hx-agent-label-primary)", description: "用户气泡文字色" },
    { name: "--hx-agent-bubble-radius", default: "var(--hx-agent-radius-xl)", description: "用户气泡圆角" },
    { name: "--hx-agent-bubble-padding", default: "10px 16px", description: "用户气泡内边距" },
    { name: "--hx-agent-bubble-text", default: "var(--hx-agent-text)", description: "用户气泡字号" },
    { name: "--hx-agent-bubble-leading", default: "22px", description: "用户气泡行高" },
    { name: "--hx-agent-action-size", default: "28px", description: "消息操作键 (复制, 编辑...) 的边长, 操作条同高" },
    { name: "--hx-agent-action-icon", default: "16px (用户消息 15px)", description: "操作键图标边长" },
    { name: "--hx-agent-action-radius", default: "var(--hx-agent-radius-sm)", description: "操作键圆角" },
    { name: "--hx-prompt-submit-bg", default: "var(--foreground)", description: "PromptInput 发送 / 停止键底色" },
    { name: "--hx-prompt-submit-fg", default: "var(--background)", description: "发送 / 停止键图标色" },
    { name: "--hx-prompt-submit-size", default: "1.75rem", description: "两行时发送 / 停止键边长 (胶囊里固定 2.25rem)" },
    { name: "--hx-prompt-pill-padding", default: "0.375rem", description: "胶囊形态的内边距" },
    { name: "--hx-prompt-pill-padding-sm", default: "var(--hx-prompt-pill-padding)", description: "sm (640px) 起胶囊形态的内边距" },
  ],
  props: [
    { name: "UserMessage.editing / onEditSubmit / onEditCancel", type: "boolean / (text) => void / () => void", description: "原地编辑: 气泡变成编辑框, Enter 发送, Shift+Enter 换行, Esc 取消。" },
    { name: "PromptInput.addButton", type: "ReactNode | (pickFiles: () => void) => ReactNode", description: "换掉左下的加号键; 传函数时拿到 pickFiles, 菜单项调用它打开内置的文件选择。" },
    { name: "PromptInput.collapsible", type: 'boolean | "content"', default: "false", description: "true: 空闲且没聚焦时收成胶囊; \"content\": 只看内容, 一行放得下就是胶囊。" },
    { name: "PromptInput.idleAction", type: "ReactNode", description: "没有可发送内容时占发送键的位置 (例如语音模式键)。" },
    { name: "Conversation.scrollButton", type: '"pill" | "icon"', default: '"pill"', description: "回到最新键: 带文字的胶囊, 或始终居中的圆形箭头键。" },
    { name: "Conversation.followEnd", type: "React.Key | null", description: "变了就回到底部并恢复跟随（首次挂载不算）。传最后一条用户消息的 id：发出新消息时不管翻到哪都回到最新。" },
    { name: "Conversation.endBand", type: "number", default: "48", description: "离底部多少像素以内算「在底部」：这一段内继续跟随、不出「回到最新」；只有往上滚并离开这一段才松开。滚动区本身变矮（输入区上方出审批卡、状态条）时也贴底。" },
    { name: "MessageList.userActions", type: "(message) => ReactNode", description: "每条用户消息操作条里追加的按钮（排在复制、编辑后面），建议用 IconButton；UserMessage 对应的是 actions。" },
    { name: "MessageList.singleTitle", type: "boolean", default: "false", description: "每轮只留外层轮次头（已完成，用时 1分5秒）：结束的轮里活动分组不写标题、只留动作摘要；有轮次头时底部不再出「已停止」；正文已有错误原文时底部不再出「这一轮出错了」。AssistantMessage 上同名。" },
    { name: "useAgentStream()", type: "{ messages, agents, push, flush, reset, busy }", description: "事件 -> 消息快照与 Agent 树，按帧合批。事件见 AgentEvent；用量事件 usage / usage-delta，子 Agent 事件 agent-spawn / agent-status / agent-handoff / agent-message。" },
    { name: "AgentProvider.agents / messages", type: "AgentTree / AgentMessage[]", description: "给了才在会话里渲染编排框；messages 是全部消息（含子 Agent 自己的），编排框的泳道 / 卡片与子 Agent 轨迹从这里取。MessageList 只渲染主线程。" },
    { name: "AgentProvider.onOpenAgent / openAgentId", type: "(id | null) => void / string | null", description: "点编排框里的子 Agent；配合 AgentThread 在侧栏看它的只读轨迹。不给就只在框内选中。" },
    { name: "AgentProvider.orchestraView", type: '"graph" | "lanes" | "cards"', default: '"graph"', description: "编排框的默认视图，框内可切换。" },
    { name: "AgentProvider.planCalls", type: '"hidden" | "line" | "card"', default: '"line"', description: "对话里的待办调用怎么画：line 每次更新留一行「更新任务清单 · 0/3 已完成」，展开看与上次清单相比的变化；hidden 只留每份计划第一次列出的那次，完整计划只在 PlanPanel；card 同 line。" },
    { name: "AgentProvider.mode", type: '"grouped" | "flat" | "hide-success" | "zen"', default: '"grouped"', description: "过程的显示方式；审批、提问、错误、编排框在任何模式下都可见。" },
    { name: "ComposerModelMenu", type: "{ clients, value, onValueChange, sheet?, hotkeys?, align? }", default: "hotkeys", description: "Codex 式触发器「hx-opus ▂▄▆ 高 ⌄」，档名是 EffortBadge（按档位区分样式：关闭 / 低 淡，中 正常，高 品牌色，最高 渐变字 + 光晕）；点开是卡片：「模型 …… 当前模型 ›」（子菜单 / 手机进模型列表），下面「推理强度 …… 高」与渐变档位条 EffortTrack。sheet（手机）时是底部弹层。Alt+, / Alt+. 降 / 升一档，滑块聚焦时 ← → 换档。" },
    { name: "SessionMeter", type: "{ messages, agents?, agentId?, contextWindow?, compact?, align?, onOpenContext? }", default: 'align="center"', description: "实时上下文 / 用量条（默认居中）：上下文环、此刻 tokens/s（2 秒滑动窗口，并行加总）、累计 token 与缓存命中率、本轮耗时与费用；给 agentId 只看那个 Agent 的。给 onOpenContext 时上下文弹层里出构成条与「查看上下文构成」。" },
    { name: "AgentContextView", type: "{ messages?, agents?, agentId?, onAgentChange?, contextWindow?, topItems? }", description: "上下文检视器（照 dsh-context 的 Context 页）：卡片网格。上下文统计（轮次 / 请求 / 技能加载 / 回答，注入 / 压缩 / 大块结果事件，输入输出 · 工具调用 · 命令执行的计数，各 Agent，点了切过去）；Token 统计与耗时统计（环形图 + 两列图例，耗时条带）；当前上下文（总量 / 窗口，按窗口缩放的堆叠条，三列图例）；上下文趋势（每次请求一根堆叠柱，纵轴按数据最大值，右轴耗时折线，步 / 轮、总量 / 增量切换，点柱看步骤简报：用户 / 输入 / 回复与这次请求的构成）；上下文浏览（按类别折叠，条数、≈tokens、占比、与上一步 / 上一轮相比的增量，展开可筛选）。topItems 是浏览器每类默认列几项。随事件实时变化。" },
    { name: "contextRequests", type: "(messages, { agents?, agentId?, contextWindow? }, cache?) => ContextRequest[]", description: "每次请求一条：那一刻的构成（锚到报告值）、第几轮第几步、耗时（到下一次请求或消息结束）、步骤简报（用户消息 / 读进的工具结果 / 产出的回复）。" },
    { name: "requestsByTurn", type: "(requests: ContextRequest[]) => ContextRequest[]", description: "按轮聚合：每轮取最后一次请求，耗时是各步之和（有一步还没结束时不给）。" },
    { name: "requestDelta", type: "(cur: ContextSnapshot, prev?: ContextSnapshot) => Record<ContextCategory, number>", description: "与上一次请求按类别的差，可正可负；没有上一次时全是 0。" },
    { name: "contextStats / tokenStats / timingStats", type: "(messages, { agents?, agentId?, contextWindow? })", description: "上下文页的统计：轮次、请求、技能加载、回答、事件计数、输入输出（用户 / 读取 / 写入 / 搜索 / 图片）、工具调用与命令（按程序名）的排行；累计用量拆成缓存命中 / 未命中 / 写入缓存 / 输出 / 思考；耗时拆成首 token / 思考 / 工具运行 / 生成回复，附条带与输出速率。" },
    { name: "contextBreakdown / contextTimeline / contextEvents", type: "(messages, { agents?, agentId?, contextWindow? })", description: "上下文的纯函数选择器：固定开销取 context 事件的报告值，对话部分按消息估算（工具结果优先用 tool-result.tokens），总量取 max(最近 usage.contextTokens, 估算)；压缩前的对话收成摘要。" },
    { name: "AgentThread", type: "{ agentId, onClose?, variant?, onExpand?, agents?, messages? }", description: "子 Agent 的只读会话（侧栏；variant=\"drawer\" 是窄屏全屏抽屉）：状态、模型、计时、用量与它自己的实时速率，任务，收发的消息 / 交接，它的思考与工具调用。" },
    { name: "AgentTrajectory", type: '{ messages, agents?, defaultExpanded?, layout?: "auto" | "table" | "list" }', default: 'layout="auto"', description: "轨迹账本：按轮分组，类型标签、输入 / 输出 / 思考 token、时长与计时条；子调用与子 Agent 的工作折在父行下。窄于 600px（或 layout=\"list\"）时是单列卡片式行：序号 + 类型 + 一行摘要，token 与时长在右侧小字。" },
    { name: "ComposerMeters", type: "{ messages, agents?, agentId?, contextWindow?, compact?, turnTime?, sheet?, onOpenContext? }", default: "turnTime", description: "输入框下方那一行的指标（DSH 的 StatsPills 放进 Codex 底栏）：tok/s（按当前 Agent，生成中跳动）· 路数 · 累计（整段会话的 token 总数，只增不减，标签写明「累计」）· 缓存命中（累计值，悬停 / 明细里另给本次请求的）· 本轮用时 · 费用（每次请求都带）。实时的上下文占用在旁边的 ContextLeft，两者分开标签。等宽数字、占位不跳宽；compact（手机）留 tok/s · 累计 · 命中，其余进弹层。点开是用量明细（实时上下文 / 累计 两节）。" },
    { name: "ContextLeft", type: "{ messages, agents?, agentId?, contextWindow?, compact?, sheet?, onOpenContext? }", default: "—", description: "实时上下文：小环 +「上下文 68% · 13.6万 / 20万」（此刻主线程占了多少窗口，会涨，压缩后回落），悬停给精确值与剩余；与 ComposerMeters 的「累计」分开。compact（手机）只写「上下文 68%」。点开是用量明细。" },
    { name: "EffortTrack", type: '{ levels, value, onValueChange, label?, header?, hint?, size?: "md" | "lg", disabled? }', default: 'size="md"', description: "推理强度的渐变档位条：粗圆角胶囊轨道，渐变 淡蓝紫 → 蓝 → 紫（语义 token 混色），每档一个刻度点，浅色圆形滑块带边框（亮色取背景色、暗色取前景色，黑白主题下也是浅色）；档名在下方，每档是自己的 EffortBadge，当前档加底色。档位越高轨道越亮、越鲜艳（filter / opacity），流光越快（transform，减弱动效时停）。可点、可拖（松开吸附）、方向键 / PageUp / Home / End；role=slider，aria-valuetext 是档名。ComposerModelMenu 的菜单与手机弹层里用它。" },
    { name: "EffortBadge", type: "{ effort, glyph?, glow? }", default: "glyph", description: "档位徽标「▂▄▆█ 最高」：4 根小柱（像信号格）+ 档名，每档一种样子（effortLook）：关闭 70% 弱前景无柱，低 弱前景 1 柱，中 前景 2 柱，高 品牌色中等字重 3 柱，最高 渐变字（info → brand → chart-4）粗一档 4 柱 + 光晕（只动 opacity，减弱动效时静态）。黑白主题靠柱数与字重分高低。触发器、档名、标题行共用。" },
    { name: "usage 事件的 scope", type: '"total" | "request"', default: '"total"', description: "total（默认）是累计值快照，合并进 message.usage；request 是一次请求自己的用量：记进 message.request（本次请求），并累加进 message.usage（累计，没给 inputTokens 时按 contextTokens 算）。宿主按每次请求报用量时用 request，命中率读累计值不会随每次请求跳；sessionUsage 的 lastRequest 是最近一次请求。" },
    { name: "TurnUsage", type: "{ message }", description: "助手消息操作条上的这一轮用量胶囊：提示 / 缓存读取 / 写入 / 输出 / 首 token / 吞吐 / 费用。" },
    { name: "选择器", type: "sessionUsage / tokenRate / messageTiming / cacheHitRate / buildTrajectory / pendingRequests ...", description: "纯函数，服务端可用；自定义用量条或轨迹时直接用。" },
    { name: "PlanPanel", type: "{ plan?, agentId?, placement?, onPlacementChange?, defaultCollapsed?, live? }", description: "计划面板：dock 停在输入框上方（收起时一行「计划 3/9 · 当前项」），side 是侧边一栏；不给 plan 就取会话里主线程（或 agentId 的）计划。PlanTree / PlanCard 可单独用。" },
    { name: "planOf / planFromParts", type: "(messages, agents?, agentId?) => Plan", description: "从待办调用派生计划树：todo_write / update_plan 快照（children / subtasks 嵌套，参数流式时实时更新）与 OMP 的 todo 操作（init / start / done / drop / append / rm）；planProgress 给 x/y 与当前项，steps 记每次完成 / 新增 / 移除。" },
    { name: "OrchestraDock", type: "{ position?, defaultPosition?, onPositionChange?, defaultView? }", description: "悬浮编排面板的宿主，放进 Conversation 的 overlay。放了它，编排框头部才出现「弹出」；面板停在右下角或侧边、可收起成小条、可放回。" },
    { name: "AgentSwitcher", type: "{ value: string | null, onValueChange }", description: "顶栏的子 Agent 切换器（DSH 同款）：主 Agent + 全部子 Agent，状态点、各自实时 tok/s、时长；悬停 150ms 打开，点击固定，方向键 / Enter / Esc。" },
    { name: "SubagentConversation", type: "{ agentId, onBack?, contextWindow?, dock? }", description: "切到子 Agent 时的整个会话区：任务、它的完整轨迹（同一套组件）、只读输入条与它自己的用量条。" },
    { name: "AgentModelPicker", type: "{ clients, value, onValueChange, open?, onOpenChange?, sheet?, favorites?, recents?, onToggleFavorite?, effort? }", default: 'align="end"', description: "Agent（Codex / Claude Code / OpenCode …）+ 模型菜单，放在输入框控件栏右边（PromptInput 的 status）：收藏与最近、跨 Agent 搜索、受控打开、手机底部弹层，见「模型选择」页。换模型时强度吸附到新模型支持的最近一档（resolveModelSelection）。" },
    { name: "EffortControl", type: "{ levels, value, onValueChange, compact?, hotkeys?, disabled? }", default: "hotkeys", description: "输入框里的推理强度（Codex 同款：与模型分开，只走模型声明的档位）：一档一段的短条，拖动 / 点段 / 方向键，Alt+, / Alt+. 降升一档，改动时冒气泡说明；levels 为空（模型不能调）时不画。放在 PromptInput 的 toolbar。" },
    { name: "EffortSlider", type: "{ levels, value, onValueChange }", description: "带刻度的大号推理强度条（基于库里的 Slider），给设置页等单独用。" },
    { name: "agentTokenRates", type: "(messages, agents, now) => Map<agentId, tok/s>", description: "按 Agent 归属的实时速率：消息的 meter 归消息的 agentId，嵌在派发调用里的子 Agent 时间线（tool-child / usage-delta.callId）归它自己。" },
    { name: "PromptInput", type: "{ onSubmit, busy, onStop, commands, mentions, toolbar, status, attachments, value?, onValueChange? }", description: "value / onValueChange 受控（例如用户消息的「引用」往里插文字），不给就自己管；Enter 发送、Shift+Enter 换行、输入法组字不误发；附件可选择、拖拽、粘贴；/ 命令与 @ 提及菜单。" },
  ],
};
