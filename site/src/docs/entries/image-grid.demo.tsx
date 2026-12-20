import * as React from "react";
import { ImageGrid, type ImageGridImage } from "@/components/ui/image-grid";
import type { DemoProps } from "../types";

/** picsum 的固定 id: 横图和竖图混着来, 看裁切是否一致 */
const pic = (id: number, w: number, h: number, alt: string): ImageGridImage => ({ src: `https://picsum.photos/id/${id}/${w}/${h}`, alt });
const PHOTOS: ImageGridImage[] = [
  pic(1015, 900, 600, "峡谷河流, 横图"),
  pic(1025, 600, 900, "披毯子的巴哥犬, 竖图"),
  pic(1043, 900, 600, "海边岩石, 横图"),
  pic(1062, 600, 900, "雪地里的狗, 竖图"),
  pic(1074, 900, 600, "草丛里的狮子, 横图"),
  pic(1084, 600, 900, "海象, 竖图"),
  pic(1080, 900, 600, "草莓, 横图"),
];
/** 不存在的地址: 演示加载失败只留占位 */
const BROKEN: ImageGridImage = { src: "/__missing__/feed-cover.jpg", alt: "加载失败的配图" };

const RATIOS: Record<string, number> = { "4/3": 4 / 3, "1": 1, "3/4": 3 / 4, "16/9": 16 / 9 };

const CASES: { label: string; images: ImageGridImage[] }[] = [
  { label: "1 张 · singleRatio 16:9", images: PHOTOS.slice(1, 2) },
  { label: "2 张", images: PHOTOS.slice(0, 2) },
  { label: "3 张", images: PHOTOS.slice(2, 5) },
  { label: "7 张 · 第三格「共 7 张」", images: PHOTOS },
  { label: "加载失败 · 只留占位", images: [PHOTOS[4], BROKEN, PHOTOS[6]] },
];

export default function ImageGridDemo({ values }: DemoProps) {
  const ratio = RATIOS[String(values.ratio)] ?? 4 / 3;
  const [opened, setOpened] = React.useState<string | null>(null);
  return (
    <div className="grid w-full max-w-[480px] gap-5">
      {CASES.map((c) => (
        <section key={c.label} className="grid gap-1.5">
          <p className="text-xs text-muted-foreground">{c.label}</p>
          <ImageGrid
            images={c.images}
            max={Number(values.max)}
            gap={Number(values.gap)}
            ratio={ratio}
            singleRatio={16 / 9}
            className={c.images.length === 1 ? "max-w-[360px]" : undefined}
            onOpen={values.open ? (i) => setOpened(`${c.label}: 第 ${i + 1} 张 (${c.images[i].alt})`) : undefined}
          />
        </section>
      ))}
      <p className="h-4 text-xs text-muted-foreground" aria-live="polite">{opened ? `打开 ${opened}` : values.open ? "点任意一格 (这里可以接 Dialog 看大图)" : ""}</p>
    </div>
  );
}
