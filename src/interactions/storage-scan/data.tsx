import {
  AppWindow,
  Clapperboard,
  FileText,
  Image,
  Layers,
  Music,
  Package,
  Settings,
  Trash2,
} from "lucide-react";
import type { StorageCategory, StorageCleanup } from "./model";

const ic = { fill: "currentColor", fillOpacity: 0.22, strokeWidth: 2 } as const;

/** A 512 GB Mac mid-autumn, the reference clip's numbers */
export const DEMO_CAPACITY = 512;

export function demoCategories(zh: boolean): StorageCategory[] {
  const t = (en: string, cn: string) => (zh ? cn : en);
  return [
    {
      id: "apps",
      label: t("Apps", "应用"),
      size: 52.6,
      color: "var(--info)",
      icon: <AppWindow {...ic} />,
      detail: t(
        "Penrose Studio is the largest at 6.2 GB.",
        "最大的是 Penrose Studio, 6.2 GB",
      ),
      paths: [
        "/Applications/Utilities",
        "/Applications/Penrose Studio.app",
        "/Applications/Northwind.app",
      ],
    },
    {
      id: "dev",
      label: t("Developer", "开发者"),
      size: 36.3,
      color: "var(--success)",
      icon: <Package {...ic} />,
      detail: t(
        "Old simulators take 17.2 GB. Build output takes 8.1 GB.",
        "旧模拟器占 17.2 GB, 构建产物占 8.1 GB",
      ),
      paths: [
        "~/Library/Developer/CoreSimulator/Devices",
        "~/Library/Developer/Xcode/DerivedData",
      ],
    },
    {
      id: "photos",
      label: t("Photos", "照片"),
      size: 58.6,
      color:
        "oklch(from var(--chart-4) calc(l - 0.02) calc(c + 0.02) calc(h + 10))",
      icon: <Image {...ic} />,
      detail: t(
        "12,480 photos and 310 videos, all kept on this Mac.",
        "12,480 张照片和 310 段视频, 都存在本机",
      ),
      paths: [
        "~/Pictures/Photos Library.photoslibrary/originals",
        "~/Pictures/Photos Library.photoslibrary/resources",
      ],
    },
    {
      id: "movies",
      label: t("Movies", "影片"),
      size: 44.1,
      color: "oklch(from var(--chart-4) calc(l - 0.02) c calc(h - 38))",
      icon: <Clapperboard {...ic} />,
      detail: t(
        "Screen recordings take 24.6 GB, most from this autumn.",
        "录屏占 24.6 GB, 大多是这个秋天录的",
      ),
      paths: ["~/Movies/Exports", "~/Movies/Screen Recordings"],
    },
    {
      id: "docs",
      label: t("Documents", "文稿"),
      size: 41.7,
      color: "var(--chart-2)",
      icon: <FileText {...ic} />,
      detail: t(
        "Your largest file is Northwind lookbook.psd at 3.8 GB.",
        "最大的文件是 Northwind lookbook.psd, 3.8 GB",
      ),
      paths: ["~/Documents/Taxes", "~/Documents/Northwind"],
    },
    {
      id: "music",
      label: t("Music", "音乐"),
      size: 12.1,
      color: "oklch(from var(--chart-3) calc(l + 0.06) c calc(h + 18))",
      icon: <Music {...ic} />,
      detail: t(
        "Mostly albums downloaded for offline listening.",
        "大多是离线下载的专辑",
      ),
      paths: ["~/Music/Music/Media"],
    },
    {
      id: "system",
      label: t("System data", "系统数据"),
      size: 34.2,
      color: "var(--muted-foreground)",
      icon: <Settings {...ic} />,
      detail: t(
        "macOS keeps this for updates and local snapshots.",
        "macOS 留给更新和本地快照",
      ),
      paths: ["/Library/Logs", "/private/var/vm"],
    },
    {
      id: "caches",
      label: t("Caches", "缓存"),
      size: 46.8,
      color:
        "oklch(from var(--warning) calc(l - 0.06) calc(c + 0.03) calc(h - 28))",
      icon: <Layers {...ic} />,
      detail: t(
        "Apps rebuild these when they need them again.",
        "应用需要时会重新生成",
      ),
      paths: ["~/Library/Caches/com.apple.Safari", "~/Library/Caches/pnpm"],
    },
    {
      id: "trash",
      label: t("Trash", "废纸篓"),
      size: 31.4,
      color: "var(--destructive)",
      icon: <Trash2 {...ic} />,
      detail: t(
        "Everything here was deleted on purpose.",
        "这里都是你删掉的东西",
      ),
      paths: ["~/.Trash"],
    },
  ];
}

export function demoCleanups(zh: boolean): StorageCleanup[] {
  const t = (en: string, cn: string) => (zh ? cn : en);
  return [
    {
      category: "caches",
      keep: 1.2,
      action: t("Clear caches", "清理缓存"),
      progress: t("Clearing caches", "正在清理缓存"),
      message: t(
        "Caches are using 46.8 GB. Apps rebuild them when they need them.",
        "缓存占用 46.8 GB, 应用需要时会重新生成",
      ),
      paths: [
        "~/Library/Caches/Halftone/previews",
        "~/Library/Caches/Northwind Mail",
        "~/Library/Caches/pnpm",
      ],
    },
    {
      category: "trash",
      action: t("Empty Trash", "倒废纸篓"),
      progress: t("Emptying the Trash", "正在倒废纸篓"),
      message: t(
        "The Trash is holding 31.4 GB of things you've already deleted.",
        "废纸篓里还有 31.4 GB 已删除的东西",
      ),
      paths: [
        "~/.Trash/Screen recording 2026-08-14.mov",
        "~/.Trash/atlas-backup.zip",
      ],
    },
  ];
}
