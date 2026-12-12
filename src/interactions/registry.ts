import type { InteractionEntry } from "./types";
import { meta as holdButton } from "./hold-button/meta";
import { meta as speedCounter } from "./speed-counter/meta";
import { meta as statefulButton } from "./stateful-button/meta";
import { meta as logoCopyButton } from "./logo-copy-button/meta";
import { meta as effortSlider } from "./effort-slider/meta";
import { meta as storageScan } from "./storage-scan/meta";

/** L2 交互清单. 文档站从这里生成网格和调参页; 演示按需加载. */
export const INTERACTIONS: readonly InteractionEntry[] = [
  { meta: speedCounter, load: () => import("./speed-counter/demo") },
  { meta: holdButton, load: () => import("./hold-button/demo") },
  { meta: statefulButton, load: () => import("./stateful-button/demo") },
  { meta: logoCopyButton, load: () => import("./logo-copy-button/demo") },
  { meta: effortSlider, load: () => import("./effort-slider/demo") },
  { meta: storageScan, load: () => import("./storage-scan/demo") },
];
