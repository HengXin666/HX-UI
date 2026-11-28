import { MixChart } from "@/data";

const data = Array.from({ length: 14 }, (_, i) => ({
  day: `11/${i + 10}`,
  commits: [12, 30, 8, 0, 22, 41, 18, 9, 26, 33, 5, 0, 17, 28][i],
  prOpened: [1, 2, 0, 0, 1, 3, 1, 0, 2, 2, 0, 0, 1, 2][i],
  prMerged: [0, 1, 1, 0, 0, 2, 1, 1, 1, 2, 0, 0, 0, 1][i],
  issueOpened: [2, 1, 0, 1, 3, 1, 0, 2, 1, 0, 1, 0, 2, 1][i],
  issueClosed: [1, 2, 0, 0, 1, 2, 1, 1, 0, 2, 0, 0, 1, 2][i],
  comments: [4, 7, 2, 1, 6, 9, 3, 2, 5, 8, 1, 0, 4, 6][i],
}));

export default function Demo() {
  return (
    <MixChart
      data={data}
      x="day"
      highlightLast="今天"
      strip="commits"
      series={[
        { key: "commits", label: "提交", style: "area", axis: "right", color: "var(--chart-1)" },
        { key: "prOpened", label: "PR 新开", style: "line", color: "var(--chart-4)" },
        { key: "prMerged", label: "PR 合入", style: "bar", color: "var(--success)" },
        { key: "issueOpened", label: "Issue 新开", style: "dashed", color: "var(--chart-3)" },
        { key: "issueClosed", label: "Issue 关闭", style: "bar", color: "var(--chart-2)" },
        { key: "comments", label: "评论", style: "dots", color: "var(--chart-5)" },
      ]}
    />
  );
}
