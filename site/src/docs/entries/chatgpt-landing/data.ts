// Sample chats, models and replies for the ChatGPT page
import type { AgentMessage } from "@/agent";

export interface Chat {
  id: string;
  title: string;
  group: string;
  project?: string;
}

export const HISTORY: Chat[] = [
  { id: "c1", title: "快速排序与归并排序对比", group: "今天" },
  { id: "c2", title: "周末杭州两日游行程", group: "今天" },
  { id: "c3", title: "React 19 新特性总结", group: "昨天" },
  { id: "c4", title: "给猫咪起名字", group: "昨天" },
  { id: "c5", title: "简历自我评价润色", group: "前 7 天" },
  { id: "c6", title: "家常红烧肉做法", group: "前 7 天" },
  { id: "c7", title: "SQL 窗口函数入门", group: "前 30 天" },
  { id: "c8", title: "英文邮件: 请假申请", group: "前 30 天" },
];

export const PROJECTS = ["毕业论文", "装修预算", "读书笔记"];

export interface Model {
  id: string;
  name: string;
  desc: string;
  plus?: boolean;
}

export const MODELS: Model[] = [
  { id: "auto", name: "Auto", desc: "自动决定思考多久" },
  { id: "instant", name: "Instant", desc: "立即回答" },
  { id: "thinking", name: "Thinking", desc: "思考更久, 回答更好" },
  { id: "pro", name: "Pro", desc: "研究级智能", plus: true },
];

export const SUGGESTIONS = ["你能做什么?", "帮我写一封感谢信", "解释一下量子纠缠", "制定一周健身计划"];

export const SORT_REPLY = `下面是一个简洁的 **快速排序** 实现, 思路是选一个基准值, 把数组分成小于, 等于, 大于三部分, 再递归处理两边:

\`\`\`python
def quick_sort(nums: list[int]) -> list[int]:
    if len(nums) <= 1:
        return nums
    pivot = nums[len(nums) // 2]
    left = [x for x in nums if x < pivot]
    mid = [x for x in nums if x == pivot]
    right = [x for x in nums if x > pivot]
    return quick_sort(left) + mid + quick_sort(right)


print(quick_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
\`\`\`

三种常见排序的对比:

| 算法 | 平均时间复杂度 | 额外空间 | 稳定 |
| --- | --- | --- | --- |
| 快速排序 | O(n log n) | O(log n) | 否 |
| 归并排序 | O(n log n) | O(n) | 是 |
| 堆排序 | O(n log n) | O(1) | 否 |

### 怎么选

1. 数据量大, 追求平均速度: 快速排序
2. 需要稳定排序 (如按多个字段排序): 归并排序
3. 内存很紧: 堆排序

需要我把它改成原地分区的版本吗?`;

export const GENERIC_REPLY = `好的, 我来帮你梳理一下:

- **先明确目标**: 你最想得到的结果是什么
- **再拆成步骤**: 每一步都能在一天内完成
- **最后定检查点**: 每周回顾一次进度

如果你愿意, 可以告诉我更多背景, 我会给出更具体的建议。`;

export function replyFor(prompt: string) {
  return /排序|sort|代码|python/i.test(prompt) ? SORT_REPLY : GENERIC_REPLY;
}

let seq = 0;
export const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export const textMessage = (role: "user" | "assistant", text: string, status: AgentMessage["status"] = "done"): AgentMessage =>
  ({ id: nextId(role), role, status, parts: [{ type: "text", id: nextId("t"), text }] }) as AgentMessage;

export const SEED: Record<string, AgentMessage[]> = {
  c1: [textMessage("user", "用 Python 写一个快速排序, 然后用表格对比快速排序, 归并排序, 堆排序"), textMessage("assistant", SORT_REPLY)],
  c2: [textMessage("user", "周末去杭州玩两天, 帮我排个行程"), textMessage("assistant", "第一天: 西湖断桥, 白堤, 苏堤骑行, 傍晚雷峰塔看日落。\n\n第二天: 灵隐寺, 龙井村喝茶, 晚上河坊街吃小吃。\n\n要我补充交通和预算吗?")],
};
