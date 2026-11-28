import { GitCommitHorizontal, GitPullRequest, CircleDot, Star } from "lucide-react";
import { StatTile } from "@/data";

// 演示数据为虚构
const D = [3, 8, 0, 12, 5, 9, 14, 6, 0, 4, 11, 7, 10, 13];

export default function StatTileDemo() {
  return (
    <div className="grid w-full grid-cols-2 gap-3 md:grid-cols-4">
      <StatTile label="提交" value="1,282" icon={<GitCommitHorizontal />} color="var(--chart-1)" values={D} />
      <StatTile label="PR" value="323" icon={<GitPullRequest />} color="var(--chart-4)" values={D.map((v) => v % 4)} />
      <StatTile label="Issue" value="216" icon={<CircleDot />} color="var(--chart-3)" values={D.map((v) => v % 3)} />
      <StatTile label="Star" value="407" icon={<Star />} color="var(--chart-2)" extra="+12" values={D.map((v) => (v * 7) % 5)} />
    </div>
  );
}
