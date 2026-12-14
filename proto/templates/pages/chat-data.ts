import type { AgentMessage } from "@/agent";

const T0 = Date.UTC(2026, 11, 14, 6, 0, 0);

export const MESSAGES: AgentMessage[] = [
  { id: "u1", role: "user", createdAt: T0, parts: [{ type: "text", id: "u1t", text: "帮我看看上周的工单，哪类问题最多？给出两三条改进建议。" }] },
  {
    id: "a1", role: "assistant", status: "done", createdAt: T0 + 1000, startedAt: T0 + 1000, endedAt: T0 + 19000, model: "北辰 2.0",
    usage: { inputTokens: 18200, outputTokens: 940, contextTokens: 19140, contextWindow: 200000 },
    parts: [
      { type: "reasoning", id: "a1r", startedAt: T0 + 1000, endedAt: T0 + 5000, text: "先按类别统计上周 12/08 到 12/14 的工单，再看每类的平均处理时长和重开率，找出最影响体验的类别。" },
      { type: "tool", id: "a1c", call: { id: "c1", name: "query_tickets", status: "success", startedAt: T0 + 5000, endedAt: T0 + 9000, args: { range: "2026-12-08..2026-12-14", group_by: "category" }, result: { total: 1384, categories: 9 } } },
      {
        type: "text", id: "a1t",
        text: [
          "上周共新建 **1,384** 张工单，问题集中在三类：",
          "",
          "| 类别 | 工单数 | 占比 | 平均处理时长 |",
          "| --- | ---: | ---: | ---: |",
          "| 退款与账单 | 412 | 29.8% | 3.2 小时 |",
          "| 账号与登录 | 276 | 19.9% | 1.1 小时 |",
          "| 接口与集成 | 198 | 14.3% | 6.8 小时 |",
          "",
          "**改进建议**",
          "",
          "1. **退款进度自助查询**：七成退款工单只是在问进度，在订单页加一个进度条，预计能减少 280 张左右。",
          "2. **单点登录排障指引**：账号类工单里有 41% 和单点登录配置有关，补一篇带截图的排障文档并让代理优先引用。",
          "3. **接口问题直达技术支持**：这类工单平均转手 2.4 次，建议按关键词直接分派给技术支持团队。",
        ].join("\n"),
      },
    ],
  },
  { id: "u2", role: "user", createdAt: T0 + 60000, parts: [{ type: "text", id: "u2t", text: "把第一条写成发给客户成功团队的通知，语气轻松一点。" }] },
  {
    id: "a2", role: "assistant", status: "done", createdAt: T0 + 61000, startedAt: T0 + 61000, endedAt: T0 + 68000, model: "北辰 2.0",
    parts: [
      {
        type: "text", id: "a2t",
        text: [
          "好的，草稿如下：",
          "",
          "> **退款进度，客户以后可以自己看啦**",
          ">",
          "> 大家好！上周近三成工单都在问退款进度。下周三起，订单页会新增退款进度条，客户可以实时看到每一步。",
          ">",
          "> 遇到客户追问时，直接把订单页链接发过去就好。有任何问题在群里喊我～",
          "",
          "需要我再准备一版发给客户的公告吗？",
        ].join("\n"),
      },
    ],
  },
];

export const HISTORY = [
  { group: "今天", items: ["上周工单分析与改进建议", "企业版报价单模板", "夜间自动接待规则"] },
  { group: "昨天", items: ["单点登录排障文档草稿", "客户满意度下降原因"] },
  { group: "近 7 天", items: ["季度复盘提纲", "新人培训问答整理", "Webhook 重试说明", "退款话术优化"] },
];
